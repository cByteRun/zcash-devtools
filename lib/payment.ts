import { z } from 'zod'
import { id, type Receipt } from './receipt.ts'
import { PRICE, type Order } from '../shared/contracts.ts'
import { decodeAddress } from '../src/engine/address.ts'
export function paymentNetwork() {
  const main = process.env.ENABLE_MAINNET_REPORTS === 'true'
  const test = process.env.ENABLE_TESTNET_REPORTS === 'true'
  if (main === test) return
  return main ? 'main' : 'test'
}
function secureBase(value: string | undefined) {
  try {
    const u = new URL(value ?? '')
    return u.protocol === 'https:' && !u.username && !u.password && !u.hash && !u.search
  } catch {
    return false
  }
}
export function configured() {
  const e = process.env
  return (
    !!paymentNetwork() &&
    (paymentNetwork() !== 'main' || secureBase(e.APP_ORIGIN)) &&
    !!e.APP_ORIGIN &&
    !!e.PAYMENT_API_KEY &&
    !!e.OVERPAY_API_KEY &&
    !!e.OVERPAY_MODEL &&
    secureBase(e.PAYMENT_API_URL) &&
    (e.RECEIPT_SIGNING_KEY?.length ?? 0) >= 32 &&
    Number.isSafeInteger(Number(e.PAYMENT_CONFIRMATIONS)) &&
    Number(e.PAYMENT_CONFIRMATIONS) > 0 &&
    /^0\.\d{1,2}$/.test(e.OVERPAY_BUDGET_USD ?? '') &&
    Number(e.OVERPAY_BUDGET_USD) > 0
  )
}
export class PaymentProviderUnavailable extends Error {}

async function provider(path: string, body?: object) {
  const url = process.env.PAYMENT_API_URL!.replace(/\/$/, '') + '/invoices' + path
  const res = await fetch(url, {
    method: body ? 'POST' : 'GET',
    body: body ? JSON.stringify(body) : undefined,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + process.env.PAYMENT_API_KEY,
    },
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  })
  if (res.status >= 500) throw new PaymentProviderUnavailable('provider')
  if (!res.ok) throw Error('provider')
  return res.json()
}
const invoice = z.object({
  id,
  network: z.enum(['main', 'test']),
  address: z.string().max(300),
  amount: z.literal(PRICE),
  expires: z.number().int(),
})
export async function createInvoice(network: 'test' | 'main') {
  const created = invoice.parse(await provider('', { amount: PRICE, network }))
  const dest = decodeAddress(created.address)
  if (
    typeof dest === 'string' ||
    dest.net !== network ||
    created.network !== network ||
    !['Transparent', 'Unified'].includes(dest.kind) ||
    created.expires <= Date.now() ||
    created.expires > Date.now() + 3600000
  )
    throw Error('invoice')
  return created
}
const integer = z.number().int().nonnegative()
const observation = invoice.extend({
  outputs: z.array(
    z.object({
      amount: integer,
      includedAt: integer,
      block: integer,
      tip: integer,
      active: z.boolean(),
      exclusive: z.boolean(),
    }),
  ),
})
function assess(ticket: Receipt, data: unknown, k: number, now: number): Pick<Order, 'state' | 'reason'> {
  const parsed = observation.safeParse(data)
  const review = { state: 'REVIEW', reason: 'payment_review' } as const
  if (!parsed.success || !Number.isSafeInteger(k) || k < 1) return review
  const v = parsed.data
  if (
    v.network !== ticket.network ||
    v.id !== ticket.invoice ||
    v.address !== ticket.address ||
    v.expires !== ticket.expires
  )
    return review
  if (v.outputs.length > 1) return { state: 'REVIEW', reason: 'multiple_outputs' }
  const event = v.outputs[0]
  if (!event) return { state: now >= v.expires ? 'EXPIRED' : 'PENDING' }
  if (
    !event.active ||
    !event.exclusive ||
    event.includedAt < ticket.issued ||
    event.includedAt > v.expires ||
    event.includedAt > now ||
    event.amount > PRICE ||
    event.block < 1 ||
    event.tip < event.block
  )
    return review
  if (event.amount < PRICE)
    return now >= v.expires ? review : { state: 'PENDING', reason: 'underpaid' }
  return event.tip - event.block + 1 >= k ? { state: 'PAID' } : { state: 'PENDING', reason: 'confirming' }
}

export function evaluate(ticket: Receipt, data: unknown, k: number, now = Date.now()): Order['state'] {
  return assess(ticket, data, k, now).state
}

export async function paymentStatus(ticket: Receipt) {
  const data = await provider('/' + ticket.invoice)
  return assess(ticket, data, Number(process.env.PAYMENT_CONFIRMATIONS), Date.now())
}
