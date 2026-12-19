import jsQR from 'jsqr'
import { comparePaymentOrder, inspectPayment, singlePaymentURI } from './sdk.ts'

export const maxQrBytes = 8 * 1024 * 1024
export const maxQrPixels = 4096 * 4096

export function inspectCheckoutQr(
  pixels: Uint8ClampedArray, width: number, height: number, reference: string,
) {
  const uri = jsQR(pixels, width, height)?.data ?? ''
  if (!uri) return { status: 'UNKNOWN', reason: 'UNREADABLE_QR' } as const
  if (!singlePaymentURI(uri) || inspectPayment(uri, 'test').status !== 'PASS')
    return { status: 'BLOCK', reason: 'INVALID_PAYMENT' } as const

  const mismatches = comparePaymentOrder(uri, reference, 'test')
  if (!mismatches) return { status: 'UNKNOWN', reason: 'INVALID_ORDER' } as const
  if (mismatches.length) return { status: 'BLOCK', reason: 'ORDER_DIFFERS', mismatches } as const
  return { status: 'PASS', reason: 'ORDER_MATCHES' } as const
}
