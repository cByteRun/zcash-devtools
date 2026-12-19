// No credentials, user diagnostics or TAZ transfers are accepted by this runner.
import { createHash } from 'node:crypto'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { setTimeout as wait } from 'node:timers/promises'
import { audit } from '../src/engine/decide.ts'
import type { Network } from '../shared/contracts.ts'
const digest = (x: string) => createHash('sha256').update(x).digest('hex')
const [mode, folder, fixtures] = process.argv.slice(2)
const now = () => new Date().toISOString()
function save(path: string, obj: unknown) {
  const data = JSON.stringify(obj, null, 2) + '\n'
  writeFileSync(path, data, { flag: 'wx' })
  writeFileSync(path + '.sha256', digest(data) + '\n', { flag: 'wx' })
}
if (mode === 'freeze') {
  const sha = process.env.BUILD_SHA ?? ''
  if (!/^[0-9a-f]{40}$/.test(sha) || !process.env.FORWARD_ORIGIN || !process.env.FORWARD_START)
    throw Error('Set BUILD_SHA, FORWARD_ORIGIN, FORWARD_START')
  const origin = new URL(process.env.FORWARD_ORIGIN)
  const time = Date.parse(process.env.FORWARD_START)
  if (origin.protocol !== 'https:' || !Number.isFinite(time) || time <= Date.now())
    throw Error('Expected HTTPS and future UTC start')
  const dir = 'evidence/' + sha + '-' + Date.now()
  mkdirSync(dir, { recursive: true })
  save(join(dir, 'plan.json'), {
    sha,
    origin: origin.origin,
    created: now(),
    start: new Date(time).toISOString(),
    profile: digest(readFileSync('config/networks.json', 'utf8')),
    protocol: digest(readFileSync('lib/proto/service.proto', 'utf8')),
    rules: 'v1',
    series: ['FT01a', 'FT01b', 'FT01c'],
    ft02: 'manual only',
    samples: 12,
    intervalMs: 300000,
  })
  console.log(dir)
} else if (mode === 'collect' && folder && fixtures) {
  const path = join(folder, 'plan.json'),
    raw = readFileSync(path, 'utf8')
  if (digest(raw) !== readFileSync(path + '.sha256', 'utf8').trim()) throw Error('Changed plan')
  const plan = JSON.parse(raw)
  const start = Date.parse(plan.start)
  if (
    process.env.BUILD_SHA !== plan.sha ||
    process.env.FORWARD_ORIGIN !== plan.origin ||
    Date.now() > start + 60000 ||
    plan.profile !== digest(readFileSync('config/networks.json', 'utf8')) ||
    plan.protocol !== digest(readFileSync('lib/proto/service.proto', 'utf8'))
  )
    throw Error('Check build, origin, profile and start')
  const corpus = JSON.parse(readFileSync(fixtures, 'utf8')) as {
    net: Network
    text: string
    expected: string[]
  }[]
  if (corpus.length !== 30) throw Error('Need 20 synthetic logs and 10 address or URI cases')
  await wait(Math.max(0, start - Date.now()))
  const local = corpus.map(({ net, text, expected }, i) => {
    const actual = audit(text, net).issues.map((x) => x.code)
    return {
      index: i,
      series: i < 20 ? 'FT01a' : 'FT01b',
      match: JSON.stringify(actual) === JSON.stringify(expected),
      actual,
    }
  })
  save(join(folder, 'local.json'), { time: now(), plan: digest(raw), local })
  for (let i = 0; i < 12; i++) {
    await wait(Math.max(0, start + i * 300000 - Date.now()))
    const reads = await Promise.all(
      ['main', 'test'].map(async (network) => {
        try {
          const res = await fetch(
            plan.origin + '/api/network?network=' + network + '&serverId=zecrocks',
            { signal: AbortSignal.timeout(16000), redirect: 'error', cache: 'no-store' },
          )
          const v = await res.json()
          if (!res.ok || !Number.isSafeInteger(v.height)) throw Error()
          return {
            network,
            height: v.height,
            lag: v.lag,
            latency: v.latency,
            branch: v.branch,
            code: v.code ?? 'PASS',
          }
        } catch {
          return { network, code: 'UNKNOWN' }
        }
      }),
    )
    save(join(folder, 'window-' + i + '.json'), {
      time: now(),
      plan: digest(raw),
      series: 'FT01c',
      reads,
    })
  }
} else
  console.log(
    'Use freeze or collect <frozen-directory> <independently-labelled-corpus.json>. See .specs/forward-tests.md',
  )
