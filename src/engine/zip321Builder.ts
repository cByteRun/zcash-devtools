import QRCode from 'qrcode'
import { audit } from './decide.ts'
import type { Network } from '../../shared/contracts.ts'
import { PRICE } from '../../shared/contracts.ts'
import { checkURI, amount } from './compatEngine.ts'
export function paymentURI(address: string, net: Network = 'test') {
  const price = '0.0005',
    uri = 'zcash:' + address + '?amount=' + price
  if (!/^[a-z0-9]+$/i.test(address) || checkURI(uri, net).length || amount(price) !== BigInt(PRICE))
    throw Error('invoice')
  return uri
}
export function qr(address: string, net: Network = 'test') {
  return QRCode.toDataURL(paymentURI(address, net), { errorCorrectionLevel: 'M', width: 280, margin: 4 })
}

// Encode the exact checked bytes. Never repair destinations or amounts.
export async function localQr(text: string, net: Network) {
  if (text.length > 2300 || text !== text.trim()) throw Error('length')
  const r = audit(text, net)
  if (r.kind !== 'ZIP-321' || r.issues.length) throw Error('invalid')
  return QRCode.toDataURL(text, { errorCorrectionLevel: 'M', scale: 5, margin: 4 })
}
