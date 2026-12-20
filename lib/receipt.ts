import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import { flagsSchema } from './reportGuard.ts'
export const SESSION = 43200
const REPORT_SESSION = 30 * 86400
export const id = z.string().regex(/^[A-Za-z0-9_-]{1,100}$/)
const schema = z.strictObject({
  invoice: id,
  network: z.enum(['main', 'test']),
  address: z.string().max(300),
  flags: flagsSchema,
  issued: z.number().int(),
  expires: z.number().int(),
  model: z.string().max(100),
  budget: z.number().int(),
  order: id.optional(),
  recovery: z.union([z.literal(true), z.literal(2)]).optional(),
  v: z.union([z.literal(1), z.literal(2)]),
})
export type Receipt = z.infer<typeof schema>
function mac(data: string) {
  const key = process.env.RECEIPT_SIGNING_KEY
  if (!key || key.length < 32) throw Error('config')
  return createHmac('sha256', key).update(data).digest()
}
function sessionEnd(ticket: Receipt) {
  return ticket.issued + (ticket.order ? REPORT_SESSION : SESSION) * 1000
}
export function sign(ticket: Receipt) {
  const data = Buffer.from(JSON.stringify(schema.parse(ticket))).toString('base64url')
  const ttl = Math.max(0, Math.floor((sessionEnd(ticket) - Date.now()) / 1000))
  return (
    'dg=' +
    data +
    '.' +
    mac(data).toString('base64url') +
    '; Path=/api/ai-report; HttpOnly; Secure; SameSite=Strict; Max-Age=' +
    ttl
  )
}
export function receipt(cookie: string | null) {
  const value = cookie
    ?.split(/;\s*/)
    .find((x) => x.startsWith('dg='))
    ?.slice(3)
  if (!value) return
  const [data, signature, extra] = value.split('.')
  if (!data || !signature || extra !== undefined || data.length > 3500) throw Error('cookie')
  const sig = Buffer.from(signature, 'base64url')
  if (sig.length !== 32 || !timingSafeEqual(sig, mac(data))) throw Error('cookie')
  const ticket = schema.parse(JSON.parse(Buffer.from(data, 'base64url').toString()))
  if (ticket.issued > Date.now() || sessionEnd(ticket) <= Date.now()) throw Error('expired')
  return ticket
}
