import { decodeAddress } from './address.ts'
import { validMemo } from './compatEngine.ts'
import type { Finding } from '../../shared/contracts.ts'

type Lookup = { client: string; time: number; line: number; method: 'GetTransaction' | 'GetTreeState' }

function lookup(row: string, line: number): Lookup | undefined {
  const method = /\b(GetTransaction|GetTreeState)\b/.exec(row)?.[1]
  if (method !== 'GetTransaction' && method !== 'GetTreeState') return
  if (method === 'GetTransaction' && !/\b(?:txid|hash|GetTransaction)["']?\s*[:=(]\s*["']?[a-f0-9]{64}\b/i.test(row)) return
  if (method === 'GetTreeState' && !/\b(?:block[_-]?)?(?:height|GetTreeState)["']?\s*[:=(]\s*["']?\d+\b/i.test(row)) return
  const client = /\b(?:client[_-]?ip|ip|remote[_-]?addr|x-forwarded-for|x-real-ip)["']?\s*[:=]\s*["']?\[?([\da-f:.]+)/i.exec(row)?.[1]
  const stamp = /\b\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?(?:Z|[+-]\d\d:\d\d)\b/.exec(row)?.[0]
  if (!client || !stamp || !Number.isFinite(Date.parse(stamp))) return
  const day = stamp.slice(0, 10)
  if (new Date(day).toISOString().slice(0, 10) !== day) return
  try {
    const host = client.includes(':') ? '[' + client + ']' : client
    const canonical = new URL('http://' + host).hostname
    if (!client.includes(':') && canonical !== client) return
    return { method, line, time: Date.parse(stamp), client: canonical }
  } catch {
    return
  }
}

function correlation(events: Lookup[]) {
  const previous = new Map<string, Lookup>()
  for (const event of events.sort((a, b) => a.time - b.time)) {
    const prior = previous.get(event.client)
    previous.set(event.client, event)
    if (!prior || prior.method === event.method || event.time - prior.time >= 5000) continue
    return { from: prior.line, to: event.line, ms: event.time - prior.time, first: prior.method }
  }
}

const personal = /[\w.+-]{1,64}@[\w.-]{1,128}\.\w{2,}|\b(?:customer[_-]?name|name|phone|order[_-]?id|email)["']?\s*[:=#]\s*["']?[^\s",}]+|\+\d[\d -]{7,18}\d/i
function exposedMemo(row: string) {
  for (const m of row.matchAll(/\bmemo(?:\.\d+)?["']?\s*[:=]\s*(?:"([^"]*)"|'([^']*)'|([^&\s,}]+))/gi)) {
    const value = m[1] ?? m[2] ?? m[3]
    if (personal.test(value)) return true
    if (validMemo(value) && personal.test(atob(value.replaceAll('-', '+').replaceAll('_', '/')))) return true
  }
  return false
}

export function analyzeIncident(text: string, masked: number, evidence: string[], issues: Finding[]) {
  const events: Lookup[] = []
  let memo = 0, pool = 0, outage = 0
  const rows = text.split('\n')
  for (const [i, row] of rows.entries()) {
    const event = lookup(row, i + 1)
    if (event) events.push(event)
    if (!memo && exposedMemo(row)) memo = i + 1
    if (!outage && /\b(?:lightwalletd|walletd|zebrad?|rpc|GetTreeState|GetLatestBlock|504 Gateway)\b/i.test(row) &&
        /timeout|timed out|deadline exceeded|out of sync|desync|lagging/i.test(row)) outage = i + 1
    if (!pool && /\b(?:from|source)[_-]?pool["']?\s*[:=]\s*["']?(?:orchard|sapling)\b/i.test(row)) {
      const destination = /(?:zcash:|\b(?:to|destination)["']?\s*[:=]\s*["']?)([a-z0-9]+)/i.exec(row)?.[1]
      const address = destination && decodeAddress(destination)
      if (typeof address === 'object' && ['TEX', 'Transparent'].includes(address.kind)) pool = i + 1
    }
  }
  const link = correlation(events)
  if (memo) issues.push({ code: 'LOG_METADATA', line: memo, detail: 'Review personal data in the memo' })
  if (pool) issues.push({ code: 'LOG_METADATA', line: pool, detail: 'Review the planned shielded to transparent transfer' })
  if (link) issues.push({ code: 'LOG_METADATA', line: link.from, detail: 'Review linked transaction and tree lookups' })
  const score = Math.min(100, (masked ? 100 : 0) + (pool ? 45 : 0) + (memo ? 30 : 0) + (link ? 25 : 0))
  return { score, pool, memo, link, outage, evidence }
}
