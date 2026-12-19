import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { PRICE } from '../shared/contracts.ts'
import { decodeAddress } from '../src/engine/address.ts'

const address = z.string().regex(/^tm[1-9A-HJ-NP-Za-km-z]{33}$/)
const hash = z.string().regex(/^[a-f0-9]{64}$/)
const positive = z.number().int().positive()
const chain = z.object({
  chain: z.literal('test'), blocks: positive, headers: positive,
  bestblockhash: hash, initialblockdownload: z.literal(false),
})
const history = z.object({
  lastblock: hash,
  transactions: z.array(z.object({
    category: z.string(), address: z.string().optional(),
    confirmations: z.number().int(),
  }).passthrough()),
})
const mined = z.object({
  amount: z.number().nonnegative(), blockheight: positive, blocktime: positive,
  blockhash: hash, txid: hash, vout: z.number().int().nonnegative(),
})

function digest(value: string) {
  return createHash('sha256').update(value).digest()
}

function invoiceId(payload: Buffer, key: string) {
  const signature = createHmac('sha256', key).update('zecd-test-invoice-v1:').update(payload).digest()
  return Buffer.concat([payload, signature]).toString('base64url')
}

// Deploy behind HTTPS in the external provider environment, near the private zecd RPC.
export async function zecdInvoices(request: Request): Promise<Response> {
  const { PAYMENT_API_KEY, ZECD_INVOICE_SIGNING_KEY, ZECD_RPC_URL, ZECD_RPC_USER, ZECD_RPC_PASSWORD } = process.env
  const respond = (body: object, status = 200) =>
    Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } })
  if (!PAYMENT_API_KEY || PAYMENT_API_KEY.length < 32 || !ZECD_INVOICE_SIGNING_KEY ||
      ZECD_INVOICE_SIGNING_KEY.length < 32 || ZECD_INVOICE_SIGNING_KEY === PAYMENT_API_KEY ||
      !ZECD_RPC_URL || !ZECD_RPC_USER || !ZECD_RPC_PASSWORD) {
    return respond({ error: 'unavailable' }, 503)
  }
  if (!timingSafeEqual(digest(request.headers.get('Authorization') ?? ''), digest('Bearer ' + PAYMENT_API_KEY))) {
    return respond({ error: 'unauthorized' }, 401)
  }
  const path = new URL(request.url).pathname
  const create = request.method === 'POST' && path === '/invoices'
  const id = request.method === 'GET' ? /^\/invoices\/([A-Za-z0-9_-]{95})$/.exec(path)?.[1] : undefined
  if (!create && !id) return respond({ error: 'not_found' }, 404)

  let payload: Buffer
  if (id) {
    const bytes = Buffer.from(id, 'base64url')
    payload = bytes.subarray(0, 39)
    if (!timingSafeEqual(digest(id), digest(invoiceId(payload, ZECD_INVOICE_SIGNING_KEY)))) {
      return respond({ error: 'not_found' }, 404)
    }
  } else {
    const body: unknown = await request.json().catch(() => null)
    if (!z.strictObject({ network: z.literal('test'), amount: z.literal(PRICE) }).safeParse(body).success) {
      return respond({ error: 'invalid_invoice' }, 400)
    }
    payload = Buffer.alloc(39)
  }

  const signal = AbortSignal.timeout(5000)
  async function rpc(method: string, params: unknown[] = []) {
    const response = await fetch(ZECD_RPC_URL!, {
      method: 'POST', redirect: 'error', cache: 'no-store', signal,
      headers: {
        Authorization: 'Basic ' + Buffer.from(ZECD_RPC_USER + ':' + ZECD_RPC_PASSWORD).toString('base64'),
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ jsonrpc: '1.0', id: 'invoice', method, params }),
    })
    if (!response.ok) throw Error('rpc')
    return z.object({ id: z.literal('invoice'), error: z.null(), result: z.unknown() }).parse(await response.json()).result
  }

  try {
    const before = chain.parse(await rpc('getblockchaininfo'))
    if (before.blocks !== before.headers) throw Error('sync')
    if (create) {
      const fresh = address.parse(await rpc('getnewaddress', ['', 'transparent']))
      const decoded = decodeAddress(fresh)
      if (typeof decoded === 'string' || decoded.net !== 'test' || decoded.kind !== 'Transparent') throw Error('address')
      payload.write(fresh, 0, 35, 'ascii')
      payload.writeUInt32BE(Math.floor(Date.now() / 1000) + 1800, 35)
    }
    const invoice = {
      id: invoiceId(payload, ZECD_INVOICE_SIGNING_KEY), network: 'test',
      address: address.parse(payload.toString('ascii', 0, 35)), amount: PRICE,
      expires: payload.readUInt32BE(35) * 1000,
    }
    if (create) return respond(invoice, 201)

    const snapshot = history.parse(await rpc('listsinceblock'))
    if (snapshot.lastblock !== before.bestblockhash) throw Error('snapshot')
    const received = snapshot.transactions.filter((entry) =>
      entry.category === 'receive' && entry.address === invoice.address && entry.confirmations > 0,
    )
    const outputs = await Promise.all(received.map(async (entry) => {
      const output = mined.parse(entry)
      const amount = Math.round(output.amount * 100_000_000)
      if (!Number.isSafeInteger(amount) || amount / 100_000_000 !== output.amount ||
          before.blocks - output.blockheight + 1 !== entry.confirmations ||
          await rpc('getblockhash', [output.blockheight]) !== output.blockhash) throw Error('output')
      // The persistent wallet allocates each receiver exactly once for this gateway.
      return { amount, includedAt: output.blocktime * 1000, block: output.blockheight,
        tip: before.blocks, active: true, exclusive: true }
    }))
    const after = chain.parse(await rpc('getblockchaininfo'))
    if (after.bestblockhash !== before.bestblockhash || after.blocks !== after.headers) throw Error('snapshot')
    return respond({ ...invoice, outputs })
  } catch {
    return respond({ error: 'unavailable' }, 503)
  }
}
