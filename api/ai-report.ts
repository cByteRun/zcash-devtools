import { json, input } from '../lib/http.ts'
import { operation } from '../lib/reportGuard.ts'
import { paymentNetwork, configured, createInvoice, paymentStatus, PaymentProviderUnavailable } from '../lib/payment.ts'
import { receipt, sign, type Receipt } from '../lib/receipt.ts'
import { OverpayOrderRejected, place, readReport } from '../lib/overpay.ts'
import type { Order } from '../shared/contracts.ts'
export default {
  async fetch(req: Request) {
    const network = paymentNetwork()
    if (req.method === 'GET' && !new URL(req.url).search)
      return json({ network: configured() ? network : null })
    if (req.method !== 'POST' || new URL(req.url).search) return json({ error: 'unsupported' }, 405)
    let data, ticket
    let paymentVerified = false
    try {
      data = operation.parse(await input(req))
    } catch {
      return json({ error: 'invalid_request' }, 400)
    }
    if (!network || !configured()) return json({ state: 'UNAVAILABLE' })
    try {
      ticket = receipt(req.headers.get('cookie'))
      if (ticket && ticket.network !== network) return json({ state: 'REVIEW', reason: 'session_network' })
      if (data.action === 'create' && data.network !== network)
        return json({ state: 'UNAVAILABLE' }, 409)
    } catch {
      return json({ state: 'REVIEW', reason: 'session_invalid' }, 403)
    }
    const send = (t: Receipt, result: Order) =>
      json({ ...result, network, flags: t.flags, address: t.address, expires: t.expires }, 200, {
        'set-cookie': sign(t),
      })
    try {
      if (!ticket) {
        if (data.action !== 'create') return json({ state: 'EMPTY' })
        const issued = Date.now(),
          inv = await createInvoice(network)
        return send(
          {
            invoice: inv.id,
            network,
            address: inv.address,
            expires: inv.expires,
            issued,
            flags: data.flags,
            v: 2,
            model: process.env.OVERPAY_MODEL!,
            budget: Math.round(Number(process.env.OVERPAY_BUDGET_USD) * 100),
          },
          { state: 'PENDING' },
        )
      }
      // Never clear an open invoice or a paid but undelivered report.
      if (data.action === 'close') {
        const current = ticket.order ? await readReport(ticket) : await paymentStatus(ticket)
        if (current.state !== 'COMPLETE' && current.state !== 'EXPIRED') return json({ state: 'REVIEW' })
        return json({ state: 'EMPTY' }, 200, {
          'set-cookie': 'dg=; Path=/api/ai-report; HttpOnly; Secure; SameSite=Strict; Max-Age=0',
        })
      }
      if (data.action === 'create' && JSON.stringify(ticket.flags) !== JSON.stringify(data.flags))
        return json({ state: 'REVIEW', reason: 'active' })
      if (ticket.order) {
        const result = await readReport(ticket)
        if (result.reason === 'report_recovery') {
          if (data.action !== 'check') return send(ticket, result)
          const recovery = ticket.recovery || ticket.model === 'openai/gpt-5-mini' ? 2 : true
          const order = await place(ticket, recovery)
          return order
            ? send({ ...ticket, order, recovery }, { state: 'GENERATING' })
            : send(ticket, result)
        }
        if (result.reason === 'report_unavailable') return send(ticket, result)
        if (result.state === 'RETRYABLE') return send(ticket, { ...result, reason: 'report_retry' })
        if (result.state === 'REVIEW') return send(ticket, { ...result, reason: 'report_review' })
        return send(ticket, result)
      }
      const status = await paymentStatus(ticket)
      if (status.state !== 'PAID' || data.action !== 'check') return send(ticket, status)
      paymentVerified = true
      const order = await place(ticket)
      return send({ ...ticket, order }, order
        ? { state: 'GENERATING' }
        : { state: 'RETRYABLE', reason: 'report_retry' })
    } catch (e) {
      if (!ticket) return json({ state: 'UNAVAILABLE' })
      if (e instanceof OverpayOrderRejected) {
        console.warn('Overpay order rejected with HTTP status', e.status)
      }
      if (e instanceof PaymentProviderUnavailable ||
          (e instanceof Error && ['TimeoutError', 'TypeError'].includes(e.name))) {
        return json({
          state: 'RETRYABLE',
          reason: ticket.order || paymentVerified ? 'report_retry' : 'payment_retry',
        })
      }
      return send(ticket, {
        state: 'REVIEW',
        reason: ticket.order || paymentVerified ? 'report_review' : 'payment_review',
      })
    }
  },
}
