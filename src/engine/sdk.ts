import { audit, verdict } from './decide.ts'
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
