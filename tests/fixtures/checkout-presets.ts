import addresses from './zip321-vectors.json' with { type: 'json' }

// Public Testnet address example. Never attached to a live order by Guard.
const unified = 'utest1ycg5ncs8djy6q7vtkgdmp72k7fsg9eu6xhlfgxxy078fxz0f9kmwr24ptgkyke0wzy2ajwda5k86p354pq0dnrrqatrtycjv5akz7hzlmrl0kjfdepkypc4232uzw75syda4hhr4hxxquehumczacfq9qzc8x4m4dff99s7mr6uqs9humt8gg3teqkkrmkcjeq8ztjsnfjr8umawlzg'
export const orderA = `zcash:${unified}?amount=0.15&memo=${btoa('ORDER-1041').replace(/=+$/, '')}`
export const orderB = `zcash:${unified}?amount=0.22&memo=${btoa('ORDER-1042').replace(/=+$/, '')}`
const transparent = `zcash:${addresses.test}?amount=0.22`
const memo = (length: number) => btoa('X'.repeat(length)).replace(/=+$/, '')
const dense = `zcash:${unified}?amount=0.22&memo=${memo(512)}`

export const checkoutPresets = {
  stale: { label: 'Stale QR after order change', payload: orderA, reference: orderB, scale: 5 },
  correct: { label: 'Correct checkout QR', payload: orderB, reference: orderB, scale: 5 },
  transparent: { label: 'Memo on transparent address', payload: transparent + '&memo=T1JERVItMTA0Mg', reference: transparent, scale: 5 },
  oversized: { label: 'Memo over 512 bytes', payload: `zcash:${unified}?amount=0.22&memo=${memo(513)}`, reference: orderB, scale: 5 },
  padded: { label: 'Padded Base64 memo', payload: orderA + '==', reference: orderB, scale: 5 },
  recipient: { label: 'Recipient and network mismatch', payload: orderB.replace(unified, addresses.unified), reference: orderB, scale: 5 },
  dense: { label: 'Dense Unified Address QR', payload: dense, reference: dense, scale: 2 },
}

export const checkoutIncident = JSON.stringify([
  { ts: '2026-12-20T04:12:01.104Z', service: 'checkout-api', level: 'DEBUG',
    msg: 'Watch-only sync', ufvk: 'uviewtest1DEMO_NOT_A_REAL_VIEWING_KEY', client_ip: '192.0.2.14' },
  { ts: '2026-12-20T04:12:03.412Z', service: 'qr-renderer', level: 'INFO',
    msg: 'QR rendered from cached order', rendered_qr_uri: checkoutPresets.padded.payload },
  { ts: '2026-12-20T04:12:05.890Z', service: 'checkout-api', level: 'WARN',
    msg: 'Cart changed; expected URI recalculated', expected_uri: orderB },
], null, 2)
