import { setTimeout as delay } from 'node:timers/promises'
import { parseArgs } from 'node:util'
import api from '../api/network.ts'

const { values } = parseArgs({ options: {
  network: { type: 'string', default: 'test' },
  rounds: { type: 'string', default: '6' },
  'interval-ms': { type: 'string', default: '5000' },
  location: { type: 'string', default: 'unspecified' },
} })
const { network, location } = values
const rounds = Number(values.rounds)
const intervalMs = Number(values['interval-ms'])
if (!['test', 'main'].includes(network) || !Number.isInteger(rounds) || rounds < 1 || rounds > 24 ||
    !Number.isInteger(intervalMs) || intervalMs < 1000 || intervalMs > 60000) {
  throw Error('Use --network test|main, --rounds 1–24 and --interval-ms 1000–60000')
}

const targets = ['zecrocks', 'fastz']
const rows = []
const startedUtc = new Date().toISOString()
const referenceVariable = network === 'test' ? 'TEST_REFERENCES' : 'MAIN_REFERENCES'
const configuredReferences = (process.env[referenceVariable] ?? '').split(',').filter((host) => host.trim()).length
for (let round = 1; round <= rounds; round++) {
  for (const serverId of targets) {
    const atUtc = new Date().toISOString()
    const url = new URL('http://localhost/api/network')
    url.search = new URLSearchParams({ network, serverId })
    const response = await api.fetch(new Request(url))
    rows.push({ round, atUtc, serverId, httpStatus: response.status, ...await response.json() })
  }
  if (round < rounds) await delay(intervalMs)
}

const summary = targets.map((serverId) => {
  const observations = rows.filter((row) => row.serverId === serverId)
  const statuses = {}
  for (const row of observations) {
    const status = row.code ?? (row.httpStatus === 200 && Number.isFinite(row.rpcMs) ? 'PASS' : 'UNCLASSIFIED')
    statuses[status] = (statuses[status] ?? 0) + 1
  }
  const durations = observations.flatMap((row) => Number.isFinite(row.rpcMs) ? [row.rpcMs] : []).sort((a, b) => a - b)
  const percentile = (p) => durations[Math.ceil(durations.length * p) - 1] ?? null
  return { serverId, statuses, rpcSamples: durations.length, rpcP50Ms: percentile(0.5), rpcP95Ms: percentile(0.95) }
})
console.log(JSON.stringify({
  startedUtc, node: process.version, network, location, rounds, intervalMs, configuredReferences,
  timingScope: 'local Node process to lightwalletd; rpcMs includes GetLightdInfo and GetLatestBlock',
  summary, rows,
}, null, 2))
