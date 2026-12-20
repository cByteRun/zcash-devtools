import { readFileSync } from 'node:fs'
import { get } from 'node:https'
import { strict as assert } from 'node:assert'

const signal = AbortSignal.timeout(6000)
const app = 'http://127.0.0.1:5174'
assert.equal((await fetch(app, { signal })).status, 200)
const report = await fetch(app + '/api/ai-report', { signal })
assert.equal((await report.json()).network, process.env.OVERPAY_API_KEY ? 'test' : null)

await new Promise((resolve, reject) => {
  const ca = readFileSync('/state/gateway.crt')
  get('https://127.0.0.1:28443/invoices', { ca, signal }, response => {
    response.resume()
    resolve(response.statusCode)
  }).on('error', reject)
}).then(status => assert.equal(status, 401))

const password = readFileSync('/state/rpc-password', 'utf8').trim()
const response = await fetch('http://127.0.0.1:28442', {
  method: 'POST', signal,
  headers: {
    Authorization: 'Basic ' + Buffer.from('zec:' + password).toString('base64'),
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({ jsonrpc: '1.0', id: 'health', method: 'getblockchaininfo', params: [] }),
})
const { result } = await response.json()
assert.equal(result.chain, 'test')
assert.equal(result.initialblockdownload, false)
assert.ok(result.blocks > 0 && result.blocks === result.headers)
console.log('App and HTTPS gateway ready. Testnet receiver synced at block', result.blocks)
