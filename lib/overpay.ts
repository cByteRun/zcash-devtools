import { economics } from './economics.ts'
import { createHash } from 'node:crypto'
import { id, type Receipt } from './receipt.ts'
import { adviceSchema, flagsSchema } from './reportGuard.ts'
import type { Order } from '../shared/contracts.ts'
import { scanSecrets } from '../src/engine/privacyScanner.ts'
const base = 'https://overpay.com/api/v1/orders'
export function requestFor(t: Receipt) {
  const flags = flagsSchema.parse(t.flags).map(({ code, priority }) => ({ code, priority }))
  // Keep the original request body for receipts issued before localization.
  const language = t.v === 1 ? 'Russian' : 'English'
  const prompt =
    'Zcash developer preflight. Return only a JSON array of objects {code,priority,impact,fix,test}, one per finding in the same order. Keep codes and priority unchanged. In ' + language + ', explain possible impact, one safe fix and one regression test, one short plain sentence each. No links, commands, secrets, generated addresses, payment instructions or guarantees. Findings: ' +
    JSON.stringify(flags)
  const key = createHash('sha256')
    .update('devguard-v1/' + t.network + '/' + t.invoice)
    .digest('hex')
  return {
    key,
    body: JSON.stringify({
      listing_id: '7d695e95-6c9c-5a26-a685-57fec7f8bfad',
      buyer_note: JSON.stringify({ model: t.model, prompt }),
      pay: 'merchant_credits',
      authorization_cents: t.budget,
    }),
  }
}
async function call(path: string, post?: ReturnType<typeof requestFor>) {
  return fetch(base + path, {
    method: post ? 'POST' : 'GET',
    headers: {
      Authorization: 'Bearer ' + process.env.OVERPAY_API_KEY,
      'Content-Type': 'application/json',
      ...(post ? { 'Idempotency-Key': post.key } : {}),
    },
    body: post?.body,
    cache: 'no-store',
    redirect: 'error',
    signal: AbortSignal.timeout(9000),
  })
}
export async function place(t: Receipt) {
  const res = await call('', requestFor(t))
  if (res.status === 409 || res.status >= 500) return
  if (!res.ok) throw Error('review')
  const data = await res.json()
  if (data.payment?.status === 'failed') throw Error('review')
  return id.parse(data.data?.id ?? data.order_id ?? data.order?.id ?? data.id)
}
export async function readReport(t: Receipt): Promise<Order> {
  if (!t.order) throw Error('review')
  const res = await call('/' + id.parse(t.order))
  if (!res.ok) return { state: res.status >= 500 ? 'RETRYABLE' : 'REVIEW' }
  const data = await res.json(),
    order = data.data ?? data.order ?? data
  if (order.id && order.id !== t.order) return { state: 'REVIEW' }
  if (['cancelled', 'failed', 'refunded', 'expired', 'rejected'].some((status) =>
    [order.status, order.fulfillment_status, order.payment_status, order.refund_status].includes(status),
  )) return { state: 'REVIEW' }
  if (!order.delivered_content) return { state: 'GENERATING' }
  let observedCost: Pick<Order, 'cost'> = {}
  try {
    const content = typeof order.delivered_content === 'string'
      ? JSON.parse(order.delivered_content)
      : order.delivered_content
    if (content.error || content.credits_refunded) throw Error()
    const cost = String(content.usage?.cost)
    observedCost = economics([/^\d+(\.\d{1,12})?$/.test(cost) ? cost : undefined])
    const advice = adviceSchema.parse(JSON.parse(content.description))
    if (
      advice.length !== t.flags.length ||
      advice.some((a, i) => a.code !== t.flags[i].code || a.priority !== t.flags[i].priority) ||
      scanSecrets(content.description).masked ||
      /[<>]|https?:\/\//i.test(content.description)
    )
      throw Error()
    return { state: 'COMPLETE', advice, ...observedCost }
  } catch {
    return { state: 'REVIEW', ...observedCost }
  }
}
