import { audit, MAX, verdict } from './decide.ts'
import { paymentFields } from './compatEngine.ts'
import { priority, type Network } from '../../shared/contracts.ts'

// Public CI results have no source, masked text, line contents or user-supplied labels.
export function inspectPayment(text: string, network: Network = 'main') {
  if (network !== 'main' && network !== 'test') throw Error('network')
  const { issues } = audit(text, network)
  return {
    version: 1,
    network,
    status: verdict(issues),
    findings: issues.map(({ code, line }) => ({
      code,
      priority: priority(code),
      ...(line ? { line } : {}),
    })),
  }
}

export const singlePaymentURI = (text: string) => /^zcash:[^\s]+$/i.test(text)

// Call after the actual link passed preflight on this network.
export function comparePaymentOrder(actual: string, reference: string, network: Network) {
  const expectedURI = reference.trim()
  const uri = actual.trim()
  if (
    new TextEncoder().encode(reference).length > MAX || !singlePaymentURI(expectedURI) ||
    !singlePaymentURI(uri) || inspectPayment(expectedURI, network).status !== 'PASS'
  ) return null

  const expected = paymentFields(expectedURI)
  const observed = paymentFields(uri)
  if (!expected || !observed) return null
  const fields = ['recipient', 'amount', 'memo'] as const
  return fields.filter((field) => expected[field] !== observed[field])
}

import { decodeAddress } from './address.ts'
type Capability = 'ZIP321' | 'TEX' | 'Unified' | 'Transparent' | 'Sapling' | 'memo'
export type WalletProfile = Partial<Record<Capability, boolean>>
// Capability declarations belong to the integrator. This does not run or identify a wallet.
export function compareWallets(
  uri: string,
  network: Network,
  left: WalletProfile,
  right: WalletProfile,
) {
  const result = inspectPayment(uri, network)
  if (!/^zcash:/i.test(uri) || result.status === 'BLOCK' || result.status === 'UNKNOWN')
    return { result }
  const [destination, query] = uri.slice(6).split('?')
  const params = new URLSearchParams(query)
  const addr = decodeAddress(destination || params.get('address') || '')
  if (typeof addr === 'string') return { result }
  const needs: Capability[] = ['ZIP321', addr.kind]
  if (params.has('memo')) needs.push('memo')
  return {
    result,
    requirements: needs.map((feature) => ({
      feature,
      left: left[feature] ?? null,
      right: right[feature] ?? null,
    })),
  }
}
