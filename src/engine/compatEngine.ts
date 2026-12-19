import type { Finding, Network } from '../../shared/contracts.ts'
import profiles from '../../config/networks.json' with { type: 'json' }
import { decodeAddress } from './address.ts'
export function amount(value: string) {
  if (!/^\d+(?:\.\d{1,8})?$/.test(value)) return null
  const [whole, fraction = ''] = value.split('.')
  if (whole.replace(/^0+/, '').length > 8) return null
  const units = BigInt(whole) * 100000000n + BigInt(fraction.padEnd(8, '0'))
  return units <= 2100000000000000n ? units : null
}
export function checkAddress(raw: string, net: Network, height = profiles[net].nu8): Finding[] {
  const addr = decodeAddress(raw)
  if (addr === 'unsupported') return [{ code: 'UNSUPPORTED_SCOPE' }]
  if (addr === 'invalid') return [{ code: /^tex/i.test(raw) ? 'INVALID_BECH32M' : 'INVALID_ADDRESS' }]
  if (addr.net !== net) return [{ code: 'WRONG_NETWORK' }]
  if (addr.kind === 'TEX') return [{ code: 'TRANSPARENT_INPUTS_REQUIRED' }]
  if (addr.kind === 'Sapling' && height >= profiles[net].nu8) return [{ code: 'NU8_SAPLING_DEPRECATED' }]
  return []
}
export function validMemo(memo: string) {
  if (!/^[A-Za-z0-9_-]{0,683}$/.test(memo)) return false
  try {
    const b = memo.replaceAll('-', '+').replaceAll('_', '/'),
      bytes = atob(b)
    return bytes.length <= 512 && btoa(bytes).replace(/=+$/, '') === b
  } catch {
    return false
  }
}
export function checkURI(input: string, net: Network): Finding[] {
  const bad = (detail: string): Finding[] => [{ code: 'INVALID_URI', detail }]
  if (!/^zcash:/i.test(input) || /[\s#]/.test(input)) return bad('Проверьте схему и разделители ссылки')
  const p = input.indexOf('?'),
    address = input.slice(6, p < 0 ? undefined : p)
  if (address && !/^[a-zA-Z0-9]+$/.test(address)) return bad('Недопустимый адрес')
  const pairs = p < 0 ? [] : input.slice(p + 1).split('&')
  const fields = new Map<string, string>()
  if (address) fields.set('address', address)
  let multi = false
  for (const pair of pairs) {
    if (!pair) continue
    const m = /^([a-zA-Z][a-zA-Z0-9+-]*)(\.[1-9]\d{0,3})?(?:=([^&]*))?$/.exec(pair)
    if (!m) return bad('Неверный параметр или индекс')
    const [, key, index = '', value = ''] = m
    if (
      ['address', 'amount', 'memo', 'label', 'message', 'req-asset'].includes(key) &&
      m[3] === undefined
    )
      return bad('Не задано значение')
    if (key === 'address' && !/^[a-zA-Z0-9]+$/.test(value)) return bad('Недопустимый адрес')
    if (
      !['address', 'amount', 'memo', 'req-asset'].includes(key) &&
      /[^a-zA-Z0-9_.~!$'()*+,;:@%-]/.test(value)
    )
      return bad('Используйте процентное кодирование')
    if (key === 'req-asset' && !/^[a-zA-Z0-9_-]*$/.test(value)) return bad('Неверный формат актива')
    if (key.startsWith('req-') && key !== 'req-asset') return bad('Неизвестный обязательный параметр')
    if (fields.has(key + index))
      return bad(key === 'amount' ? 'Сумма указана дважды' : 'Параметр повторяется')
    try {
      decodeURIComponent(value)
    } catch {
      return bad('Повреждена кодировка параметра')
    }
    if (key === 'amount' && amount(value) === null) return bad('Проверьте сумму и точность до 8 знаков')
    if (key === 'memo' && !validMemo(value)) return [{ code: 'INVALID_MEMO' }]
    fields.set(key + index, value)
    if (index) multi = true
  }
  for (const key of fields.keys()) {
    const index = key.includes('.') ? key.slice(key.indexOf('.')) : ''
    if (fields.has('amount' + index) && fields.has('req-asset' + index))
      return bad('Конфликт суммы и актива')
  }
  if (multi || fields.has('req-asset')) return [{ code: 'UNSUPPORTED_SCOPE' }]
  const to = fields.get('address')
  if (!to) return bad('Нет адреса получателя')
  const decoded = decodeAddress(to)
  if (typeof decoded === 'object' && fields.has('memo') && ['Transparent', 'TEX'].includes(decoded.kind))
    return [{ code: 'INVALID_MEMO' }]
  return checkAddress(to, net)
}
