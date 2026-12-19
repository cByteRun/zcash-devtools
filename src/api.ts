import type { Network, NetResult, Order, Flag } from '../shared/contracts.ts'
async function call<T>(path: string, data?: object): Promise<T> {
  if (location.protocol === 'file:') return { state: 'UNAVAILABLE' } as T
  const res = await fetch('/api/' + path, {
    method: data ? 'POST' : 'GET',
    cache: 'no-store',
    redirect: 'error',
    credentials: 'same-origin',
    referrerPolicy: 'no-referrer',
    signal: AbortSignal.timeout(18000),
    ...(data ? { body: JSON.stringify(data), headers: { 'Content-Type': 'application/json' } } : {}),
  })
  if (!res.ok) {
    if (path === 'ai-report' && data && res.status === 403) {
      const body = await res.json()
      if (body?.state === 'REVIEW') return body
    }
    throw Error('request')
  }
  return res.json()
}
export const network = (net: Network, txid?: string) =>
  txid
    ? call<NetResult>('network', { network: net, serverId: 'zecrocks', txid, consent: true })
    : call<NetResult>('network?network=' + net + '&serverId=zecrocks')
export const alternateHealth = (net: Network) =>
  call<NetResult>('network?network=' + net + '&serverId=fastz')
export const availability = () => call<{ network: Network | null }>('ai-report')
export const report = (
  action: 'create' | 'read' | 'check' | 'close',
  flags?: Flag[],
  network?: Network,
) =>
  call<Order>(
    'ai-report',
    action === 'create' ? { action, version: 'v1', network, consent: true, flags } : { action },
  )
