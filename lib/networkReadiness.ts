import alternates from '../config/alternates.json' with { type: 'json' }
import profiles from '../config/networks.json' with { type: 'json' }
import servers from '../config/servers.json' with { type: 'json' }
import type { Network, NetResult, Code } from '../shared/contracts.ts'
import { rpc, uint } from './grpc.ts'
export type Snapshot = { chain: string; height: number; branch: string; hash: string; at: number }
export function compare(
  net: Network,
  target: Snapshot,
  refs: Snapshot[],
  now = Date.now(),
): Code | undefined {
  const insufficient = 'INSUFFICIENT_DATA',
    profile = profiles[net]
  if (target.chain && target.chain !== net) return 'WRONG_NETWORK'
  if (
    refs.length !== 2 ||
    [target, ...refs].some(
      (s) =>
        s.chain !== net ||
        now - s.at > 60000 ||
        now < s.at ||
        !Number.isSafeInteger(s.height) ||
        s.height <= 0 ||
        !/^([a-f0-9]{64})$/.test(s.hash),
    )
  )
    return insufficient
  const [a, b] = refs
  if (Math.abs(a.height - b.height) > 2 || a.hash !== b.hash) return insufficient
  if (a.hash !== target.hash) return 'HASH_MISMATCH'
  const expected = (s: Snapshot) =>
    s.height >= profile.nu8 ? profile.branch : s.height >= profile.nu7 ? profile.previous : undefined
  if (
    [target, a, b].some((s) => !expected(s) || !/^[\da-f]{8}$/.test(s.branch)) ||
    refs.some((s) => s.branch !== expected(s))
  )
    return insufficient
  if (target.branch !== expected(target)) return 'BRANCH_MISMATCH'
  if (target.height > Math.max(a.height, b.height) + 2) return insufficient
  if (Math.min(a.height, b.height) - target.height > 10) return 'LAGGING'
}
async function info(host: string) {
  const read = () => Promise.all([rpc(host, 'GetLightdInfo'), rpc(host, 'GetLatestBlock')])
  let [meta, block] = await read()
  // One new block can arrive between two concurrent reads.
  if (meta.nums.get(7) !== undefined && block.nums.get(1) !== undefined &&
      meta.nums.get(7) !== block.nums.get(1)) [meta, block] = await read()
  const height = Number(meta.nums.get(7))
  if (!Number.isSafeInteger(height) || height <= 0 || height !== Number(block.nums.get(1)))
    throw Error('wire')
  return {
    chain: meta.bytes.get(4)?.toString() ?? '',
    branch: meta.bytes.get(6)?.toString().toLowerCase().replace(/^0x/, '') ?? '',
    height,
    at: Date.now(),
    hash: '',
  }
}
export function txStatus(height: bigint, tip: number): NetResult['tx'] {
  if (height === 0xffffffffffffffffn) return 'OFF_CHAIN'
  if (!height) return 'MEMPOOL'
  return height <= BigInt(tip) ? 'MINED' : 'UNKNOWN'
}
export async function checkNetwork(net: Network, txid?: string, serverId: 'zecrocks' | 'fastz' = 'zecrocks'): Promise<NetResult> {
  const source = !txid && serverId === 'fastz' ? alternates[net] : servers[net],
    start = Date.now()
  const response = (body: Partial<NetResult>): NetResult => ({
    source,
    latency: Date.now() - start,
    ...body,
  })
  try {
    const target = await info(source)
    const base = {
      rpcMs: Date.now() - start,
      height: target.height,
      branch: /^[a-f0-9]{8}$/.test(target.branch) ? target.branch : undefined,
    }
    if (target.chain !== net)
      return response({ ...base, ...(target.chain
        ? { code: 'WRONG_NETWORK' }
        : { code: 'INSUFFICIENT_DATA', evidence: 'TARGET_OBSERVATION_INCOMPLETE' }) })
    if (txid) {
      const data = await rpc(
        source,
        'GetTransaction',
        Buffer.concat([Buffer.from([26, 32]), Buffer.from(txid, 'hex').reverse()]),
      )
      const included = data.nums.get(2) ?? 0n
      const tx = data.bytes.get(1)?.length ? txStatus(included, target.height) : 'UNKNOWN'
      return response({ tx, height: tx === 'MINED' ? Number(included) : undefined })
    }
    // Only operator-configured references, never take hostnames from the caller.
    const refs = (process.env[net === 'main' ? 'MAIN_REFERENCES' : 'TEST_REFERENCES'] ?? '')
      .split(',')
      .map((x) => x.trim().toLowerCase())
    if (
      refs.length !== 2 ||
      new Set([...refs, source]).size !== 3 ||
      refs.some((h) => !/^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h))
    )
      return response({ ...base, code: 'INSUFFICIENT_DATA', evidence: 'REFERENCES_NOT_CONFIGURED' })
    try {
      const observations = [target, ...(await Promise.all(refs.map(info)))]
      const common = Math.min(...observations.map((x) => x.height))
      await Promise.all(
        [source, ...refs].map(async (h, i) => {
          const block = await rpc(h, 'GetBlock', Buffer.concat([Buffer.from([8]), uint(BigInt(common))]))
          if (block.nums.get(2) !== BigInt(common)) throw Error('wire')
          observations[i].hash = block.bytes.get(3)?.toString('hex') ?? ''
        }),
      )
      const code = compare(net, target, observations.slice(1))
      return response({
        ...base,
        code,
        evidence: code === 'INSUFFICIENT_DATA' ? 'OBSERVATIONS_INCONCLUSIVE' : undefined,
        lag:
          !code || code === 'LAGGING'
            ? Math.min(observations[1].height, observations[2].height) - target.height
            : undefined,
      })
    } catch {
      return response({ ...base, code: 'INSUFFICIENT_DATA', evidence: 'REFERENCE_CHECK_FAILED' })
    }
  } catch (e) {
    const msg = e instanceof Error ? e.message : ''
    const code = msg === 'wire' ? 'INSUFFICIENT_DATA' : msg === 'timeout' ? 'RPC_TIMEOUT' : 'RPC_ERROR'
    const fallback = process.env[net === 'main' ? 'MAIN_HEIGHT_URL' : 'TEST_HEIGHT_URL']
    if (!txid && fallback?.startsWith('https://') && code !== 'INSUFFICIENT_DATA') {
      try {
        const res = await fetch(fallback, { redirect: 'error', signal: AbortSignal.timeout(2500) })
        const data = await res.json()
        if (res.ok && data.network === net && Number.isSafeInteger(data.height) && data.height > 0)
          return response({ code, fallbackSource: new URL(fallback).hostname, fallbackHeight: data.height })
      } catch {
        /* retain the original error */
      }
    }
    return response({ code, evidence: code === 'INSUFFICIENT_DATA' ? 'TARGET_OBSERVATION_INCOMPLETE' : undefined,
      tx: txid ? 'UNKNOWN' : undefined })
  }
}
