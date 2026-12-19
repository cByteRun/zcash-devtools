import { readFileSync } from 'node:fs'
import { createServer } from 'node:https'
import { zecdInvoices } from '../lib/zecdInvoices.ts'

const required = [
  'GATEWAY_TLS_CERT',
  'GATEWAY_TLS_KEY',
  'PAYMENT_API_KEY',
  'ZECD_INVOICE_SIGNING_KEY',
  'ZECD_RPC_URL',
  'ZECD_RPC_USER',
  'ZECD_RPC_PASSWORD',
]
const missing = required.filter(key => !process.env[key]?.trim())
if (missing.length) throw Error('Missing gateway settings: ' + missing.join(', '))

const { PAYMENT_API_KEY, ZECD_INVOICE_SIGNING_KEY } = process.env
if (PAYMENT_API_KEY.length < 32 || ZECD_INVOICE_SIGNING_KEY.length < 32 ||
    PAYMENT_API_KEY === ZECD_INVOICE_SIGNING_KEY) {
  throw Error('Use two distinct gateway secrets of at least 32 characters')
}

const origin = 'https://127.0.0.1:28443'
const server = createServer({
  cert: readFileSync(process.env.GATEWAY_TLS_CERT),
  key: readFileSync(process.env.GATEWAY_TLS_KEY),
  requestTimeout: 10000,
}, async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', origin)
    if (url.origin !== origin || url.search) {
      res.writeHead(400).end()
      return
    }
    if (req.method !== 'GET' && req.method !== 'POST') {
      res.writeHead(405).end()
      return
    }
    const chunks = []
    let size = 0
    for await (const chunk of req) {
      size += chunk.length
      if (size > 4096) {
        res.writeHead(413, { Connection: 'close' }).end()
        return
      }
      chunks.push(chunk)
    }
    if (req.method === 'GET' && size) {
      res.writeHead(400).end()
      return
    }
    const response = await zecdInvoices(new Request(url, {
      method: req.method,
      headers: req.headers,
      body: size ? Buffer.concat(chunks) : undefined,
    }))
    res.writeHead(response.status, Object.fromEntries(response.headers))
    res.end(await response.text())
  } catch {
    res.writeHead(503, { 'Cache-Control': 'no-store' }).end()
  }
})
server.listen(28443, '127.0.0.1', () => console.log('Testnet invoice gateway listening at ' + origin))
