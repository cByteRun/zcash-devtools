import jsQR from 'jsqr'
import { checkURI, paymentDifferences, paymentFields } from './compatEngine.ts'
import { MAX } from './decide.ts'
import { inspectPayment, singlePaymentURI } from './sdk.ts'

export const maxQrBytes = 8 * 1024 * 1024
export const maxQrPixels = 4096 * 4096

export function checkoutOrder(reference: string) {
  const uri = reference.trim()
  if (new TextEncoder().encode(reference).length > MAX || !singlePaymentURI(uri) || inspectPayment(uri, 'test').status !== 'PASS') return null
  const order = paymentFields(uri)
  return order?.amount != null && order.amount > 0n && order.memo !== '' ? order : null
}

export function compareCheckoutPayload(uri: string, reference: string) {
  const expected = checkoutOrder(reference)
  const isUri = uri.length <= MAX && singlePaymentURI(uri)
  const observed = isUri ? paymentFields(uri, true) : null
  const findings: string[] = isUri ? checkURI(uri, 'test').map(finding => finding.code) : []
  if (observed?.memo === '' && !observed.memoProblem) {
    observed.memoProblem = 'Checkout memo is empty'
    findings.push('EMPTY_CHECKOUT_MEMO')
  }
  const mismatches = expected && observed ? paymentDifferences(expected, observed) : []
  const details = { expected, observed, mismatches, findings }
  if (!observed || observed.amount == null || observed.amount <= 0n || findings.length ||
      inspectPayment(uri, 'test').status !== 'PASS') {
    return { ...details, status: 'BLOCK', reason: 'INVALID_PAYMENT' } as const
  }
  if (!expected) return { ...details, status: 'UNKNOWN', reason: 'INVALID_ORDER' } as const
  if (mismatches.length) return { ...details, status: 'BLOCK', reason: 'ORDER_DIFFERS' } as const
  return { ...details, status: 'PASS', reason: 'ORDER_MATCHES' } as const
}

function scanQuality(decoded: NonNullable<ReturnType<typeof jsQR>>, pixels: Uint8ClampedArray, width: number, height: number) {
  const q = decoded.location
  const distance = (a: typeof q.topLeftCorner, b: typeof a) => Math.hypot(a.x - b.x, a.y - b.y)
  const modules = 4 * decoded.version + 17
  const modulePixels = Math.min(
    distance(q.topLeftCorner, q.topRightCorner), distance(q.topRightCorner, q.bottomRightCorner),
    distance(q.bottomRightCorner, q.bottomLeftCorner), distance(q.bottomLeftCorner, q.topLeftCorner),
  ) / modules

  // Sample the center and light ring of each finder, along its edge of the symbol.
  const luminance = (x: number, y: number) => {
    if (x < 0 || x >= width || y < 0 || y >= height) return NaN
    const i = 4 * (Math.floor(y) * width + Math.floor(x))
    return 0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2]
  }
  const samples = [
    [q.topLeftFinderPattern, q.topRightFinderPattern],
    [q.topRightFinderPattern, q.topLeftFinderPattern],
    [q.bottomLeftFinderPattern, q.topLeftFinderPattern],
  ].map(([center, neighbor]) => {
    const step = 2 / (modules - 7)
    const ring = luminance(center.x + (neighbor.x - center.x) * step, center.y + (neighbor.y - center.y) * step)
    const core = luminance(center.x, center.y)
    const light = Math.max(ring, core)
    return light ? Math.abs(ring - core) / light : 0
  })
  const contrast = samples.every(Number.isFinite) ? samples.sort((a, b) => a - b)[1] : null
  return { version: decoded.version, modulePixels, contrast, risk: modulePixels < 3 || (contrast !== null && contrast < 0.6) }
}

export function inspectCheckoutQr(pixels: Uint8ClampedArray, width: number, height: number, reference: string) {
  const area = width * height
  if (!Number.isInteger(width) || !Number.isInteger(height) || width <= 0 || height <= 0 ||
      area > maxQrPixels || pixels.length !== area * 4) {
    return { status: 'UNKNOWN', reason: 'UNREADABLE_QR' } as const
  }
  const decoded = jsQR(pixels, width, height)
  if (!decoded?.data) return { status: 'UNKNOWN', reason: 'UNREADABLE_QR' } as const
  return {
    ...compareCheckoutPayload(decoded.data, reference),
    scan: scanQuality(decoded, pixels, width, height),
  }
}

// Accept one explicit expected order and at most one renderer record from structured logs.
export function checkoutFromLog(log: string) {
  if (log.length > MAX) return null
  let records: unknown[]
  try {
    const parsed: unknown = JSON.parse(log)
    records = Array.isArray(parsed) ? parsed : [parsed]
  } catch {
    try {
      records = log.trim().split('\n').map(line => line.trim()).filter(Boolean).map(line => JSON.parse(line))
    } catch {
      return null
    }
  }
  const values = (field: string) => records.flatMap(record =>
    record && typeof record === 'object' && Object.hasOwn(record, field)
      ? [(record as Record<string, unknown>)[field]] : [])
  const expected = values('expected_uri')
  const rendered = [...values('rendered_qr_uri'), ...values('payment_uri')]
  if (expected.length > 1) return null
  const reference = typeof expected[0] === 'string' && checkoutOrder(expected[0]) ? expected[0] : ''
  const comparison = rendered.length === 1 && typeof rendered[0] === 'string' && singlePaymentURI(rendered[0])
    ? compareCheckoutPayload(rendered[0], reference) : null
  return reference || comparison ? { reference, comparison } : null
}
