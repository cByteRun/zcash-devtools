import { configured, paymentNetwork } from '../lib/payment.ts'
import servers from '../config/servers.json' with { type: 'json' }
const e = process.env
const required = [
  'APP_ORIGIN',
  'PAYMENT_API_URL',
  'PAYMENT_API_KEY',
  'PAYMENT_CONFIRMATIONS',
  'RECEIPT_SIGNING_KEY',
  'OVERPAY_API_KEY',
  'OVERPAY_MODEL',
  'OVERPAY_BUDGET_USD',
]
const missing = required.filter((k) => !e[k]?.trim())
const issues = []
if (missing.length) issues.push('Required: ' + missing.join(', '))
if (!paymentNetwork())
  issues.push('Enable exactly one of ENABLE_TESTNET_REPORTS / ENABLE_MAINNET_REPORTS')
if (!configured()) issues.push('Checkout disabled or invalid configuration')
try {
  const u = new URL(e.APP_ORIGIN)
  if (u.origin !== e.APP_ORIGIN || !(u.protocol === 'https:' || u.hostname === 'localhost'))
    throw Error()
} catch {
  issues.push('Expected APP_ORIGIN without path, credentials or trailing slash')
}
for (const net of ['main', 'test']) {
  const key = net.toUpperCase() + '_REFERENCES'
  const hosts = (e[key] ?? '').split(',').map((h) => h.trim().toLowerCase())
  if (
    hosts.length !== 2 ||
    new Set([...hosts, servers[net]]).size !== 3 ||
    !hosts.every((h) => /^([a-z0-9-]+\.)+[a-z]{2,}$/.test(h))
  )
    console.warn(key + ' incomplete. Full RPC comparison unavailable.')
}
for (const issue of issues) console.error(issue)
if (issues.length) process.exitCode = 1
else
  console.log(
    'Configuration present for ' + paymentNetwork() + '. No remote services or payments tested.',
  )
