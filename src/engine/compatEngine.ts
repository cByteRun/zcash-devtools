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
function parseURI(input: string, inspectInvalidMemo = false): Map<string, string> | Finding[] {
  const bad = (detail: string): Finding[] => [{ code: 'INVALID_URI', detail }]
  if (!/^zcash:/i.test(input) || /[\s#]/.test(input)) return bad('Check the URI scheme and separators')
  const p = input.indexOf('?'),
    address = input.slice(6, p < 0 ? undefined : p)
  if (/^undefined$/i.test(address)) return bad('Recipient address missing')
  if (address && !/^[a-zA-Z0-9]+$/.test(address)) return bad('Invalid address')
  const pairs = p < 0 ? [] : input.slice(p + 1).split('&')
  const fields = new Map<string, string>()
  if (address) fields.set('address', address)
  for (const pair of pairs) {
    if (!pair) continue
    const m = /^([a-zA-Z][a-zA-Z0-9+-]*)(\.[1-9]\d{0,3})?(?:=([^&]*))?$/.exec(pair)
    if (!m) return bad('Invalid parameter or index')
    const [, key, index = '', value = ''] = m
    if (
      ['address', 'amount', 'memo', 'label', 'message', 'req-asset'].includes(key) &&
      m[3] === undefined
    )
      return bad('Missing value')
    if (key === 'address' && !/^[a-zA-Z0-9]+$/.test(value)) return bad('Invalid address')
    if (key === 'address' && /^undefined$/i.test(value)) return bad('Recipient address missing')
    if (
      !['address', 'amount', 'memo', 'req-asset'].includes(key) &&
      /[^a-zA-Z0-9_.~!$'()*+,;:@%-]/.test(value)
    )
      return bad('Use percent encoding')
    if (key === 'req-asset' && !/^[a-zA-Z0-9_-]*$/.test(value)) return bad('Invalid asset format')
    if (key.startsWith('req-') && key !== 'req-asset') return bad('Unknown required parameter')
    if (fields.has(key + index))
      return bad(key === 'amount' ? 'Duplicate amount' : 'Duplicate parameter')
    try {
      decodeURIComponent(value)
    } catch {
      return bad('Invalid parameter encoding')
    }
    if (key === 'amount' && amount(value) === null) return bad('Check the amount and use up to eight decimal places')
    if (key === 'memo' && !inspectInvalidMemo && !validMemo(value)) return [{ code: 'INVALID_MEMO' }]
    fields.set(key + index, value)
  }
  for (const key of fields.keys()) {
    const index = key.includes('.') ? key.slice(key.indexOf('.')) : ''
    if (!fields.has('address' + index)) return bad('Recipient address missing')
    if (fields.has('amount' + index) && fields.has('req-asset' + index))
      return bad('Conflicting amount and asset')
    if (!inspectInvalidMemo && key === 'address' + index && fields.has('memo' + index)) {
      const recipient = decodeAddress(fields.get(key)!)
      if (typeof recipient === 'object' && ['Transparent', 'TEX'].includes(recipient.kind))
        return [{ code: 'INVALID_MEMO' }]
    }
  }
  if (![...fields.keys()].some(key => /^address(?:\.|$)/.test(key))) return bad('Recipient address missing')
  if ([...fields.keys()].some(key => /^req-asset(?:\.|$)/.test(key))) return [{ code: 'UNSUPPORTED_SCOPE' }]
  return fields
}

export function checkURI(input: string, net: Network): Finding[] {
  const fields = parseURI(input)
  if (!Array.isArray(fields)) {
    return [...fields.entries()].flatMap(([key, value]) =>
      /^address(?:\.|$)/.test(key) ? checkAddress(value, net) : [],
    )
  }
  if (fields[0]?.code === 'INVALID_MEMO') {
    const recipient = input.slice(6).split('?')[0] || new URLSearchParams(input.split('?')[1]).get('address')
    if (recipient && /^tex(?:test)?1/i.test(recipient)) fields.push(...checkAddress(recipient, net))
  }
  return fields
}

// Diagnostic parsing can retain an invalid memo for comparison without admitting it to preflight.
export function paymentFields(input: string, inspectInvalidMemo = false) {
  const fields = parseURI(input, inspectInvalidMemo)
  if (Array.isArray(fields) || !fields.has('address') || [...fields.keys()].some(key => key.startsWith('address.'))) return null
  const recipient = fields.get('address')!
  const address = decodeAddress(recipient)
  if (typeof address === 'string') return null
  const value = fields.get('amount')
  const encodedMemo = fields.get('memo')
  const validEncoding = encodedMemo !== undefined && validMemo(encodedMemo)
  const memo = validEncoding ? atob(encodedMemo.replaceAll('-', '+').replaceAll('_', '/')) : null
  const memoProblem = encodedMemo === undefined ? null
    : !/^[A-Za-z0-9_-]*$/.test(encodedMemo) ? 'Memo must use unpadded Base64URL'
    : encodedMemo.length > 683 ? 'Memo exceeds 512 bytes'
    : !validEncoding ? 'Memo has invalid Base64URL encoding'
    : address.kind === 'Transparent' || address.kind === 'TEX' ? 'Transparent recipients cannot receive a memo'
    : null
  const text = (key: string) => fields.has(key) ? decodeURIComponent(fields.get(key)!) : null
  return {
    recipient: address.kind === 'Transparent' ? recipient : recipient.toLowerCase(),
    network: address.net,
    amount: value === undefined ? null : amount(value),
    memo,
    memoProblem,
    label: text('label'),
    message: text('message'),
  }
}

export function paymentDifferences(expected: NonNullable<ReturnType<typeof paymentFields>>, observed: typeof expected) {
  const fields = ['recipient', 'network', 'amount', 'memo', 'label', 'message'] as const
  return fields.filter(field => expected[field] !== observed[field] || (field === 'memo' && observed.memoProblem))
}
