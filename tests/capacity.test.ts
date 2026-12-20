import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createRequire } from 'node:module'
import jsQR from 'jsqr'
import { expect, it, vi, afterEach } from 'vitest'
import { renderToString } from 'react-dom/server'
import { createElement } from 'react'
import App from '../src/App'
import { audit, verdict, MAX } from '../src/engine/decide'
import { amount, checkAddress } from '../src/engine/compatEngine'
import { scanSecrets, entropy } from '../src/engine/privacyScanner'
import { decodeAddress } from '../src/engine/address'
import { examples, link } from './fixtures/examples'
import { paymentURI, qr } from '../src/engine/zip321Builder'
import { compare, txStatus } from '../lib/networkReadiness'
import { fields, uint } from '../lib/grpc'
import { zecdInvoices } from '../lib/zecdInvoices'
import { evaluate } from '../lib/payment'
import { priority, type Network } from '../shared/contracts'
import { requestFor } from '../lib/overpay'
import { receipt, sign, type Receipt } from '../lib/receipt'
import network from '../api/network'
import endpoint from '../api/ai-report'
import z from './fixtures/zip321-vectors.json' with { type: 'json' }
import v from './fixtures/zip320-vectors.json'
import leaks from './fixtures/leak-samples.json'
const codes = (s: string, n: Network = 'main') => audit(s, n).issues.map((x) => x.code)
const status = (s: string, n: Network = 'main') => verdict(audit(s, n).issues)
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})
it('renders example choices with an empty editor and no fixture values', () => {
  const html = renderToString(createElement(App))
  for (const [name] of examples) expect(html).not.toContain(name)
  expect(html).toContain('Synthetic examples')
  expect(html).not.toContain('SYNTHETIC_INV_014')
  expect(html).not.toContain('DEMO_NOT_A_REAL_VIEWING_KEY')
  expect(html).toContain('Verify the checkout QR')
})
it('C01 · redaction and recheck', () => {
  for (const value of [...leaks, v.synthetic.wif]) {
    const { copy, masked } = scanSecrets(value)
    expect(masked, value).toBeGreaterThan(0)
    expect(copy).toContain('[REDACTED_ZEC_KEY]')
    expect(scanSecrets(copy).masked).toBe(0)
  }
  const first = audit(examples[2][1], 'main')
  expect(first.issues[0].code).toBe('SECRET_PATTERN')
  expect(codes(first.copy)).toEqual(['INVALID_URI', ...Array(4).fill('LOG_METADATA')])
  expect(first.copy).not.toContain('DEMO_NOT')
})
it('C02 · entropy, size, and empty input', () => {
  expect(entropy('AAAA')).toBe(0)
  expect(entropy('ABAB')).toBe(1)
  expect(status('INFO event=QwR124zTtt')).toBe('PASS')
  expect(status('INFO' + 'x'.repeat(0) + ' ' + 'x'.repeat(MAX - 5))).toBe('PASS')
  expect(() => audit('renders the first screen offline without demo data'.repeat(MAX / 2 + 1), 'main')).toThrow()
  expect(() => audit('', 'main')).toThrow()
})
it('C03 · address co-disclosure in one record', () => {
  expect(codes(JSON.stringify([v.t1, z.unified]))).toContain('ADDRESS_COEXPOSURE')
  expect(codes('INFO ' + v.t1 + '\nINFO ' + z.unified)).toEqual(['LOG_METADATA'])
})
it('C04 · metadata', () => {
  expect(codes('INFO https://example.invalid/?memo=YQ txid=' + 'a'.repeat(64))).toEqual(['LOG_METADATA'])
  expect(status('INFO cleaned')).toBe('PASS')
})
it('C01/C03/C08 · support copy preserves checkout and RPC context', () => {
  const input = readFileSync('tests/fixtures/seed-checkout-support.txt', 'utf8')
  const result = audit(input, 'test')
  expect(result.masked).toBe(2)
  expect(result.copy.split('\n').slice(1, 3)).toEqual([
    '{"event":"wallet_restore_fixture","mnemonic":"[REDACTED_ZEC_KEY]"}',
    'DEBUG wallet_export [REDACTED_ZEC_KEY]',
  ])
  const recheck = audit(result.copy, 'test')
  expect(recheck.masked).toBe(0)
  expect(recheck.issues).toContainEqual({ code: 'INVALID_URI', line: 5, detail: 'Duplicate amount' })
  expect(recheck.issues).toContainEqual({
    code: 'LOG_METADATA', line: 4, detail: 'Review the client network and RPC timestamp recorded together',
  })
  expect(audit('INFO GetBlockRange client_ip=192.0.2.42\nINFO time=2026-12-19T10:15:00Z', 'test').issues)
    .not.toContainEqual(expect.objectContaining({ detail: 'Review the client network and RPC timestamp recorded together' }))
  expect(scanSecrets('INFO uviewer_started=true').masked).toBe(0)
})
it('C09/C12 · decoded receiver types and transparent funding warning', () => {
  expect(decodeAddress(v.synthetic.textest)).toEqual({
    net: 'test', kind: 'TEX', receivers: ['Transparent P2PKH'],
  })
  expect(decodeAddress(z.unified)).toMatchObject({ kind: 'Unified', receivers: expect.arrayContaining(['Orchard']) })
  const log = readFileSync('tests/fixtures/tex-checkout-support.txt', 'utf8')
  expect(audit(log, 'test').issues).toContainEqual({ code: 'TRANSPARENT_INPUTS_REQUIRED', line: 2 })
})
it('C05 · integer zatoshis', () => {
  for (const [s, n] of [
    ['050', 5000000000n],
    ['0.0005', 50000n],
    ['21000000', 2100000000000000n],
  ] as const) {
    expect(amount(s)).toBe(n)
    expect(status('zcash:' + v.t1 + '?amount=' + s)).toBe('PASS')
  }
  expect(status('zcash:' + v.t1)).toBe('PASS')
})
it('C06 · amount validation without rounding', () => {
  for (const a of ['.5', '50.', '-2', '0.123456789', '21000000.00000001', '1&req-asset=b', '1&amount=1'])
    expect(codes('zcash:' + v.t1 + '?amount=' + a)).toContain('INVALID_URI')
  expect(status(link)).toBe('BLOCK')
})
it('C07 · memo', () => {
  const m = (n: number) => Buffer.alloc(n).toString('base64url')
  expect(status('zcash:' + z.unified + '?memo=' + m(512))).toBe('PASS')
  for (const x of [m(513), '==', '?', 'AB'])
    expect(codes('zcash:' + z.unified + '?memo=' + x)).toContain('INVALID_MEMO')
  expect(status('zcash:' + v.t1 + '?memo=YQ')).toBe('BLOCK')
})
it('C08 · URI extensions', () => {
  expect(status('zcash:' + v.t1 + '?req-new=1')).toBe('BLOCK')
  expect(status('zcash:' + v.t1 + '?new=1')).toBe('PASS')
  expect(status('zcash:' + v.t1 + '?address.1=' + v.t1)).toBe('PASS')
  expect(codes('zcash:' + z.test + '?address.1=' + v.t1, 'test')).toContain('WRONG_NETWORK')
  expect(codes('zcash:' + z.test + '?amount.1=1', 'test')).toEqual(['INVALID_URI'])
  expect(codes('zcash:?address.1=' + z.test + '&amount=1', 'test')).toEqual(['INVALID_URI'])
  expect(codes('zcash:?amount.1=1&address.1=' + z.test, 'test')).toEqual([])
})
it('C09 · TEX on both networks', () => {
  expect(codes(v.tex)).toEqual(['TRANSPARENT_INPUTS_REQUIRED'])
  expect(status(v.synthetic.textest, 'test')).toBe('WARN')
})
it('C10 · checksum and network', () => {
  expect(codes(v.tex.slice(0, -1) + 'a')).toEqual(['INVALID_BECH32M'])
  expect(status(v.tex.slice(0, -8))).toBe('BLOCK')
  expect(codes(v.tex, 'test')).toEqual(['WRONG_NETWORK'])
})
it('C11 · address formats', () => {
  for (const a of [v.t1, v.synthetic.t3, z.unified]) expect(status(a)).toBe('PASS')
  expect(status(z.unified + 'a')).toBe('BLOCK')
  expect(status('unrecognized')).toBe('UNKNOWN')
})
it('C12 · Sapling before and after NU8', () => {
  for (const [s, n, h] of [
    [z.sapling, 'test', 4726000],
    [v.synthetic.zs, 'main', 3685000],
  ] as const) {
    expect(checkAddress(s, n, h - 1)).toEqual([])
    expect(checkAddress(s, n, h)[0].code).toBe('NU8_SAPLING_DEPRECATED')
  }
})
const ref = { height: 3685100, at: 100000, chain: 'main', branch: '42e13092', hash: 'a'.repeat(64) }
const pair = [ref, { ...ref, height: ref.height + 2 }]
it('C13 · network profile comparison and conflicts', () => {
  for (const step of [10, 11])
    expect(compare('main', { ...ref, height: ref.height - step }, pair, ref.at)).toBe(
      step === 10 ? undefined : 'LAGGING',
    )
  const prev = { ...ref, height: 3684999, branch: '77190ad9' }
  expect(compare('main', prev, [prev, prev], ref.at)).toBeUndefined()
  for (const [field, val, reason] of [
    ['chain', 'test', 'WRONG_NETWORK'],
    ['branch', 'aaaaaaaa', 'BRANCH_MISMATCH'],
    ['hash', 'b'.repeat(64), 'HASH_MISMATCH'],
  ])
    expect(compare('main', { ...ref, [field]: val }, pair, ref.at)).toBe(reason)
})
it('C14 · insufficient observations', () => {
  expect(compare('main', ref, pair, ref.at + 60000)).toBeUndefined()
  for (const value of [{ height: 0 }, { branch: '' }, { at: ref.at - 61000 }])
    expect(compare('main', { ...ref, ...value }, pair, ref.at)).toBe('INSUFFICIENT_DATA')
  for (const refs of [
    [],
    [ref, { ...ref, height: ref.height + 3 }],
    [ref, { ...ref, hash: 'b'.repeat(64) }],
  ])
    expect(compare('main', ref, refs, ref.at)).toBe('INSUFFICIENT_DATA')
})
const origin = 'https://devguard.example'
const post = (payload: unknown, cookie = '', site = origin) =>
  new Request(origin + '/api/ai-report', {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: site, cookie },
    body: JSON.stringify(payload),
  })
it('C15 · RPC priority, status, and boundaries', async () => {
  expect(verdict([{ code: 'RPC_TIMEOUT' }, { code: 'SECRET_PATTERN' }])).toBe('BLOCK')
  expect(verdict([{ code: 'RPC_ERROR' }])).toBe('UNKNOWN')
  for (const s of [
    'network=test&serverId=https://evil.invalid',
    'network=main&serverId=zecrocks&address=hello',
  ])
    expect((await network.fetch(new Request(origin + '?' + s))).status).toBeGreaterThanOrEqual(400)
  expect([0n, (1n << 64n) - 1n, 8n, 12n].map((h) => txStatus(h, 10))).toEqual([
    'MEMPOOL',
    'OFF_CHAIN',
    'MINED',
    'UNKNOWN',
  ])
  for (const h of [0n, 4726000n, 2n ** 64n - 1n])
    expect(fields(Buffer.concat([Buffer.of(8), uint(h)])).nums.get(1)).toBe(h)
  expect(() => fields(Buffer.of(10, 30))).toThrow()
})
const flags = [{ code: 'SECRET_PATTERN', priority: priority('SECRET_PATTERN') }] as const
const creation = { action: 'create', network: 'test', version: 'v1', consent: true, flags }
const start = Date.now() - 500
const t: Receipt = {
  invoice: 'invoice-12345',
  network: 'test',
  address: z.test,
  flags: [...flags],
  issued: start,
  expires: start + 600000,
  v: 1,
  model: 'test-model',
  budget: 25,
}
const output = { amount: 50000, active: true, exclusive: true, includedAt: start, block: 100, tip: 102 }
const paid = {
  id: t.invoice,
  address: t.address,
  expires: t.expires,
  amount: 50000,
  network: 'test',
  outputs: [output],
}
function config() {
  for (const [k, v] of Object.entries({
    APP_ORIGIN: origin,
    ENABLE_TESTNET_REPORTS: 'true',
    ENABLE_MAINNET_REPORTS: 'false',
    PAYMENT_API_URL: 'https://payments.invalid',
    PAYMENT_API_KEY: 'example',
    OVERPAY_API_KEY: 'example',
    OVERPAY_MODEL: t.model,
    OVERPAY_BUDGET_USD: '0.25',
    PAYMENT_CONFIRMATIONS: '3',
    RECEIPT_SIGNING_KEY: 'demo-signing-secret'.repeat(3),
  }))
    vi.stubEnv(k, v)
}
it('C16a · strict contract, Origin, and prompt version', async () => {
  config()
  const spy = vi.fn()
  vi.stubGlobal('fetch', spy)
  for (const val of [
    { ...creation, raw: leaks[0] },
    { ...creation, flags: [{ code: leaks[0], priority: 'P0' }] },
    { ...creation, paid: true },
    { ...creation, flags: [{ code: 'SECRET_PATTERN', priority: 'P2' }] },
  ])
    expect((await endpoint.fetch(post(val))).status).toBe(400)
  expect((await endpoint.fetch(post(creation, '', 'https://other.example'))).status).toBe(400)
  expect(spy).not.toHaveBeenCalled()
  const legacy = requestFor(t)
  const english = requestFor({ ...t, v: 2 })
  expect(legacy.body).not.toContain(t.address)
  expect(legacy.body).toContain('In Russian,')
  expect(english.body).toBe(legacy.body.replace('In Russian,', 'In English,'))
  expect(english.key).toBe(legacy.key)
})
it('C16b · Testnet QR and amount', async () => {
  expect(paymentURI(z.test)).toBe('zcash:' + z.test + '?amount=0.0005')
  expect(await qr(z.test)).toMatch(/^data:image\/png/)
  expect(() => paymentURI(v.t1)).toThrow()
})
it('C16c · confirmations and underpayment', () => {
  expect(evaluate(t, paid, 3)).toBe('PAID')
  expect(evaluate(t, paid, 4)).toBe('PENDING')
  expect(evaluate(t, { ...paid, network: 'main' }, 3)).toBe('REVIEW')
  expect(evaluate(t, { ...paid, outputs: [{ ...output, amount: 1 }] }, 3)).toBe('PENDING')
  expect(evaluate(t, { ...paid, outputs: [] }, 3, t.expires + 1)).toBe('EXPIRED')
  expect(evaluate(t, { ...paid, outputs: [{ ...output, exclusive: false }] }, 3)).toBe('REVIEW')
})
it('C16d · concurrent requests reuse one order key', async () => {
  config()
  const cookie = sign(t)
  expect(() => receipt(cookie.replace('dg=', 'dg=x'))).toThrow()
  const keys = new Set()
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.startsWith('https://payments.invalid')) return Response.json(paid)
    keys.add(new Headers(init.headers).get('Idempotency-Key'))
    return Response.json({ data: { id: 'order-A' }, payment: { status: 'paid' } })
  })
  for (const n of [1, 5, 20])
    await Promise.all(
      Array.from({ length: n }, async () => {
        const r = await endpoint.fetch(post({ action: 'check' }, cookie))
        expect((await r.json()).state).toBe('GENERATING')
      }),
    )
  expect(keys.size).toBe(1)
  expect(evaluate({ ...t, invoice: 'other' }, paid, 3)).toBe('REVIEW')
})
it('C16e · retry, review, and session lifetime', async () => {
  config()
  for (const status of [409, 422]) {
    vi.stubGlobal('fetch', async (url: string) =>
      url.startsWith('https://payments.invalid') ? Response.json(paid) : new Response('', { status }),
    )
    const result = await (await endpoint.fetch(post({ action: 'check' }, sign(t)))).json()
    expect(result).toMatchObject(status === 409
      ? { state: 'RETRYABLE', reason: 'report_retry' }
      : { state: 'REVIEW', reason: 'report_review' })
  }
  const unavailable = vi.fn(async () => new Response('', { status: 503 }))
  vi.stubGlobal('fetch', unavailable)
  for (const [ticket, reason] of [
    [t, 'payment_retry'],
    [{ ...t, order: 'order-A' }, 'report_retry'],
  ] as const) {
    const response = await endpoint.fetch(post({ action: 'read' }, sign(ticket)))
    expect(await response.json()).toMatchObject({ state: 'RETRYABLE', reason })
  }
  expect(unavailable).toHaveBeenCalledTimes(2)
  expect(() => receipt(sign({ ...t, issued: start - 43200000 }))).toThrow()
})

it('C16e · a verified invoice can recover from report review with the same order key', async () => {
  config()
  const attempts: Array<{ key: string | null; body: string }> = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url.startsWith('https://payments.invalid')) return Response.json(paid)
    attempts.push({
      key: new Headers(init.headers).get('Idempotency-Key'),
      body: String(init.body),
    })
    return attempts.length === 1
      ? new Response('', { status: 422 })
      : Response.json({ data: { id: 'order-A' } })
  })
  const first = await endpoint.fetch(post({ action: 'check' }, sign(t)))
  expect(await first.json()).toMatchObject({ state: 'REVIEW', reason: 'report_review' })
  const recovered = await endpoint.fetch(post({ action: 'check' }, first.headers.get('set-cookie')!))
  expect(await recovered.json()).toMatchObject({ state: 'GENERATING' })
  expect(receipt(recovered.headers.get('set-cookie'))?.order).toBe('order-A')
  expect(attempts).toHaveLength(2)
  expect(attempts[0].key).toBeTruthy()
  expect(attempts[1]).toEqual(attempts[0])
})
it('C16f · receipt and priorities', async () => {
  config()
  for (const priority of ['P0', 'P2']) {
    const description = JSON.stringify([
      { ...flags[0], priority, impact: 'Risk', fix: 'Redact', test: 'Rerun' },
    ])
    vi.stubGlobal('fetch', async () =>
      Response.json({ data: { id: 'order-A', fulfillment_status: 'delivered',
        delivered_content: { usage: { cost: 0.02 }, description } } }),
    )
    const data = await (
      await endpoint.fetch(post({ action: 'read' }, sign({ ...t, order: 'order-A' })))
    ).json()
    expect(data.state).toBe(priority === 'P0' ? 'COMPLETE' : 'REVIEW')
    if (priority === 'P0') expect(data.cost).toBe('0.02')
  }
})

it('C16e · a fully refunded upstream failure allows bounded idempotent fallbacks on the paid invoice', async () => {
  config()
  const refunded = {
    fulfillment_status: 'rejected', rejection: { reason_code: 'upstream_unavailable' },
    refund_status: 'refunded', captured_cents: 0, settled_amount_cents: 0,
    authorized_cents: t.budget, refunded_cents: t.budget,
  }
  const attempts: string[] = []
  let source = refunded
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url === 'https://overpay.com/api/v1/orders') {
      attempts.push(new Headers(init.headers).get('Idempotency-Key')!)
      const { buyer_note } = JSON.parse(String(init.body))
      const last = attempts.length > 2
      expect(JSON.parse(buyer_note).model).toBe(last ? '~google/gemini-flash-latest' : 'openai/gpt-5-mini')
      return Response.json({ data: { id: last ? 'final-order' : 'fallback-order' } })
    }
    const order = url.split('/').at(-1)
    return Response.json({ data: { id: order, ...source } })
  })
  const original = sign({ ...t, order: 'original-order' })
  const read = await endpoint.fetch(post({ action: 'read' }, original))
  expect(await read.json()).toMatchObject({ state: 'REVIEW', reason: 'report_recovery', cost: '0.00' })
  expect(attempts).toHaveLength(0)

  source = { ...refunded, refunded_cents: t.budget - 1 }
  const partial = await endpoint.fetch(post({ action: 'check' }, original))
  expect(await partial.json()).toMatchObject({ state: 'REVIEW', reason: 'report_review' })
  expect(attempts).toHaveLength(0)

  source = refunded
  const responses = await Promise.all(Array.from({ length: 2 }, () =>
    endpoint.fetch(post({ action: 'check' }, original)),
  ))
  expect(attempts).toHaveLength(2)
  expect(new Set(attempts).size).toBe(1)
  for (const response of responses) {
    expect(await response.json()).toMatchObject({ state: 'GENERATING' })
    const cookie = response.headers.get('set-cookie')
    expect(receipt(cookie)).toMatchObject({ invoice: t.invoice, order: 'fallback-order', recovery: true })
    const failedFallback = await endpoint.fetch(post({ action: 'read' }, cookie!))
    expect(await failedFallback.json()).toMatchObject({ state: 'REVIEW', reason: 'report_recovery', cost: '0.00' })
  }
  const fallback = responses[0].headers.get('set-cookie')!
  const final = await endpoint.fetch(post({ action: 'check' }, fallback))
  expect(await final.json()).toMatchObject({ state: 'GENERATING' })
  const finalCookie = final.headers.get('set-cookie')!
  expect(receipt(finalCookie)).toMatchObject({ invoice: t.invoice, order: 'final-order', recovery: 2 })
  const exhausted = await endpoint.fetch(post({ action: 'check' }, finalCookie))
  expect(await exhausted.json()).toMatchObject({ state: 'REVIEW', reason: 'report_unavailable', cost: '0.00' })
  expect(attempts).toHaveLength(3)
  expect(new Set(attempts).size).toBe(2)
})
import { economics } from '../lib/economics'
it('C16f · exact inference cost and no Testnet revenue', () => {
  expect(economics(['0.015', '0.005'], { zecUnits: 50000n, rateUsd: '200' })).toEqual({
    cost: '0.02',
    revenue: '0.10',
    balance: '0.08',
    percent: 80,
  })
  expect(economics(['0.01'])).toEqual({ cost: '0.01' })
  expect(economics([undefined])).toEqual({})
})
import * as grpc from '../lib/grpc'
it('C15 · gRPC failure, fallback height, and fallback txid exclusion', async () => {
  config()
  vi.stubEnv('TEST_HEIGHT_URL', 'https://height.invalid')
  vi.spyOn(grpc, 'rpc').mockRejectedValue(Error('timeout'))
  const fallback = vi.fn(async () => Response.json({ height: 4726100, network: 'test' }))
  vi.stubGlobal('fetch', fallback)
  const result = await network.fetch(new Request(origin + '?network=test&serverId=zecrocks'))
  expect(await result.json()).toMatchObject({
    code: 'RPC_TIMEOUT',
    source: 'testnet.zec.rocks',
    fallbackSource: 'height.invalid',
    fallbackHeight: 4726100,
  })
  const payload = { network: 'test', serverId: 'zecrocks', txid: '00'.repeat(32), consent: true }
  expect((await network.fetch(post({ ...payload, consent: false }))).status).toBe(400)
  expect(await (await network.fetch(post(payload))).json()).toMatchObject({ tx: 'UNKNOWN' })
  expect(fallback).toHaveBeenCalledTimes(1)
})
it('C15 · retries a moving tip and reports missing references alongside the observed height', async () => {
  vi.stubEnv('TEST_REFERENCES', '')
  let blockReads = 0
  const rpc = vi.spyOn(grpc, 'rpc').mockImplementation(async (_, method) => {
    if (method === 'GetLightdInfo') return fields(Buffer.concat([
      Buffer.of(34, 4), Buffer.from('test'),
      Buffer.of(50, 8), Buffer.from('42e13092'),
      Buffer.of(56, 42),
    ]))
    if (method === 'GetLatestBlock') return fields(Buffer.of(8, ++blockReads === 1 ? 41 : 42))
    throw Error('Unexpected RPC')
  })
  const response = await network.fetch(new Request(origin + '?network=test&serverId=zecrocks'))
  expect(await response.json()).toMatchObject({
    source: 'testnet.zec.rocks', height: 42, branch: '42e13092',
    code: 'INSUFFICIENT_DATA', evidence: 'REFERENCES_NOT_CONFIGURED',
  })
  expect(rpc).toHaveBeenCalledTimes(4)
})
it('C15 · txid lookup sends one request in wire byte order', async () => {
  config()
  const rpc = vi.spyOn(grpc, 'rpc').mockImplementation(async (_, method) => {
    if (method === 'GetLightdInfo')
      return fields(Buffer.concat([Buffer.of(34, 4), Buffer.from('test'), Buffer.of(56, 42)]))
    if (method === 'GetLatestBlock') return fields(Buffer.of(8, 42))
    return fields(Buffer.of(10, 1, 8, 16, 40))
  })
  const txid = '01' + '00'.repeat(31)
  const response = await network.fetch(
    post({ network: 'test', serverId: 'zecrocks', txid, consent: true }),
  )
  const data = await response.json()
  expect(data.tx).toBe('MINED')
  expect(data.height).toBe(40)
  expect(JSON.stringify(data)).not.toContain(txid)
  const calls = rpc.mock.calls.filter(([, m]) => m === 'GetTransaction')
  expect(calls).toHaveLength(1)
  expect(calls[0][0]).toBe('testnet.zec.rocks')
  expect(calls[0][2]).toEqual(Buffer.concat([Buffer.of(26, 32), Buffer.alloc(31), Buffer.of(1)]))
})
it('C16 · invoice, confirmation, provider order, and repeat read', async () => {
  config()
  let charges = 0
  const responses = vi.fn(async (url: string, init: RequestInit) => {
    if (url.startsWith('https://payments.invalid'))
      return Response.json({ ...paid, outputs: [{ ...output, includedAt: Date.now() }] })
    if (init.method === 'POST') {
      charges++
      expect(init.body).not.toContain('invoice-12345')
      return Response.json({ order_id: 'test-id' })
    }
    return Response.json({
      id: 'test-id',
      delivered_content: JSON.stringify({
        usage: { cost: '0.013' },
        description: JSON.stringify([
          { ...flags[0], impact: 'Exposure risk', fix: 'Redact key', test: 'Check copy' },
        ]),
      }),
    })
  })
  vi.stubGlobal('fetch', responses)
  const invalid = await endpoint.fetch(post(creation, 'dg=invalid'))
  expect(invalid.status).toBe(403)
  expect(await invalid.json()).toEqual({ state: 'REVIEW', reason: 'session_invalid' })
  expect(invalid.headers.get('set-cookie')).toBeNull()
  expect(responses).not.toHaveBeenCalled()
  const inv = await endpoint.fetch(post(creation))
  expect((await inv.json()).state).toBe('PENDING')
  expect(charges).toBe(0)
  const invoiceCookie = inv.headers.get('set-cookie')!
  const active = await endpoint.fetch(post({
    ...creation, flags: [{ code: 'INVALID_URI', priority: priority('INVALID_URI') }],
  }, invoiceCookie))
  expect(await active.json()).toMatchObject({ state: 'REVIEW', reason: 'active' })
  expect(responses).toHaveBeenCalledTimes(1)
  const paidRead = await endpoint.fetch(post({ action: 'read' }, invoiceCookie))
  expect(await paidRead.json()).toMatchObject({ state: 'PAID' })
  expect(charges).toBe(0)
  const paidRes = await endpoint.fetch(post({ action: 'check' }, invoiceCookie))
  expect((await paidRes.json()).state).toBe('GENERATING')
  for (let i = 0; i < 2; i++) {
    const result = await endpoint.fetch(post({ action: 'read' }, paidRes.headers.get('set-cookie')!))
    expect(await result.json()).toMatchObject({ state: 'COMPLETE', cost: '0.013' })
  }
  const unfinished = await endpoint.fetch(post({ action: 'close' }, inv.headers.get('set-cookie')!))
  expect(unfinished.headers.get('set-cookie')).toBeNull()
  const closed = await endpoint.fetch(post({ action: 'close' }, paidRes.headers.get('set-cookie')!))
  expect(closed.headers.get('set-cookie')).toContain('Max-Age=0')
  expect(charges).toBe(1)
  const issued = receipt(invoiceCookie)!.issued
  vi.spyOn(Date, 'now').mockReturnValue(issued + 86400000)
  const reopened = await endpoint.fetch(post({ action: 'read' }, paidRes.headers.get('set-cookie')!))
  expect(await reopened.json()).toMatchObject({ state: 'COMPLETE', cost: '0.013' })
  expect(reopened.headers.get('set-cookie')).toContain('Max-Age=2505600')
  const expiredInvoice = await endpoint.fetch(post({ action: 'read' }, invoiceCookie))
  expect(expiredInvoice.status).toBe(403)
  vi.mocked(Date.now).mockReturnValue(issued + 30 * 86400000)
  const expiredReport = await endpoint.fetch(post({ action: 'read' }, paidRes.headers.get('set-cookie')!))
  expect(expiredReport.status).toBe(403)
  expect(charges).toBe(1)
})
it('C01 compound and escaped seed fields never expose the tail in the preview', () => {
  for (const text of [
    '{"seed": ["one", "TAIL"]}',
    JSON.stringify(JSON.stringify({ private_key: 'TAIL' })),
    '{"mnemonic": { "words":"TAIL" }}',
  ]) {
    const { copy, masked } = scanSecrets(text)
    expect(masked).toBeGreaterThan(0)
    expect(copy).not.toContain('TAIL')
    expect(scanSecrets(copy).masked).toBe(0)
  }
})
it('C01 · escaped nested JSON preserves the exact recipient, amount and benign memo', () => {
  const uri = 'zcash:' + z.unified + '?amount=0.02&memo=SGk&label=Example%20wallet'
  const source = JSON.stringify({ wallet: { viewing_key: 'FIXTURE_"SECRET"\\TAIL' }, uri }, null, 2)
  const expected = JSON.stringify({ wallet: { viewing_key: '[REDACTED_ZEC_KEY]' }, uri }, null, 2)
  expect(scanSecrets(source).copy).toBe(expected)
  expect(scanSecrets(expected).masked).toBe(0)
  expect(audit(expected, 'main').issues.map(({ code }) => code)).toEqual(['LOG_METADATA'])
})

it('C07 · a secret-bearing memo masks its value and preserves the other fields', () => {
  const memo = btoa('viewing_key=FIXTURE_MEMO_SECRET').replace(/=+$/, '')
  const uri = 'zcash:' + z.unified + '?amount=0.02&memo='
  const label = '&label=Example%20wallet'
  const result = audit(uri + memo + label, 'main')
  expect(result.issues.map(({ code }) => code)).toContain('SECRET_PATTERN')
  expect(result.copy).toBe(uri + '[REDACTED_ZEC_KEY]' + label)
  expect(audit(result.copy, 'main').issues.map(({ code }) => code)).toEqual(['INVALID_MEMO'])
})

it('C08 · the observed W5 duplicate remains a pre-publication block', () => {
  const uri = 'zcash:' + z.test + '?amount=0.0005&amount=0.01'
  expect(codes(uri, 'test')).toEqual(['INVALID_URI'])
  expect(status(uri, 'test')).toBe('BLOCK')
  expect(status('zcash:' + z.test + '?amount=0.0005', 'test')).toBe('PASS')
})
it('C16 Mainnet · explicit network, signed receipt and independent confirmation', async () => {
  config()
  vi.stubEnv('ENABLE_MAINNET_REPORTS', 'true')
  const discover = async () => (await endpoint.fetch(new Request(origin))).json()
  expect((await discover()).network).toBeNull()
  vi.stubEnv('ENABLE_TESTNET_REPORTS', 'false')
  expect((await discover()).network).toBe('main')
  const spy = vi.fn(async () => Response.json({ ...paid, network: 'main', address: v.t1 }))
  vi.stubGlobal('fetch', spy)
  expect((await endpoint.fetch(post(creation))).status).toBe(409)
  expect(spy).not.toHaveBeenCalled()
  const res = await endpoint.fetch(post({ ...creation, network: 'main' }))
  const ticket = receipt(res.headers.get('set-cookie'))!
  expect(ticket.network).toBe('main')
  expect(evaluate(ticket, paid, 3)).toBe('REVIEW')
  expect(
    evaluate(
      ticket,
      { ...paid, network: 'main', address: v.t1, outputs: [{ ...output, includedAt: ticket.issued }] },
      3,
    ),
  ).toBe('PAID')
  expect(requestFor(ticket).key).not.toBe(requestFor(t).key)
  expect(paymentURI(ticket.address, 'main')).toBe('zcash:' + v.t1 + '?amount=0.0005')
})

it('C16 · zecd restores Testnet invoices and rejects changed chains and IDs', async () => {
  const key = 'synthetic-gateway-token'.repeat(2)
  vi.stubEnv('PAYMENT_API_KEY', key)
  vi.stubEnv('ZECD_INVOICE_SIGNING_KEY', 'synthetic-signing-key'.repeat(2))
  vi.stubEnv('ZECD_RPC_URL', 'https://wallet.invalid')
  vi.stubEnv('ZECD_RPC_USER', 'synthetic')
  vi.stubEnv('ZECD_RPC_PASSWORD', 'synthetic')
  const hash = 'a'.repeat(64)
  const output = {
    address: z.test, category: 'receive', confirmations: 3,
    amount: 0.0005, blockheight: 98, blocktime: Math.floor(Date.now() / 1000),
    blockhash: hash, txid: 'b'.repeat(64), vout: 0,
  }
  let chain = 'test'
  let transactions: unknown[] = []
  const rpc = vi.fn(async (_url: string, init: RequestInit) => {
    const { method } = JSON.parse(String(init.body))
    const results: Record<string, unknown> = {
      getblockchaininfo: { chain, blocks: 100, headers: 100, bestblockhash: hash, initialblockdownload: false },
      getnewaddress: z.test,
      listsinceblock: { lastblock: hash, transactions },
      getblockhash: hash,
    }
    return Response.json({ id: 'invoice', error: null, result: results[method] })
  })
  vi.stubGlobal('fetch', rpc)
  const headers = { Authorization: 'Bearer ' + key }
  const call = (path: string, init?: RequestInit) =>
    zecdInvoices(new Request('https://gateway.invalid/invoices' + path, { headers, ...init }))
  const create = await call('', { method: 'POST', body: JSON.stringify({ network: 'test', amount: 50000 }) })
  expect(create.status).toBe(201)
  const invoice = await create.json()
  expect((await (await call('/' + invoice.id)).json()).outputs).toEqual([])
  transactions = [output]
  vi.resetModules()
  const { zecdInvoices: restarted } = await import('../lib/zecdInvoices')
  const paid = await restarted(new Request('https://gateway.invalid/invoices/' + invoice.id, { headers }))
  expect(await paid.json()).toEqual({
    ...invoice, outputs: [{ amount: 50000, includedAt: output.blocktime * 1000,
      block: 98, tip: 100, active: true, exclusive: true }],
  })
  const forged = (invoice.id[0] === 'A' ? 'B' : 'A') + invoice.id.slice(1)
  expect((await call('/' + forged)).status).toBe(404)
  transactions = [output, { ...output, vout: 1 }]
  expect((await (await call('/' + invoice.id)).json()).outputs).toHaveLength(2)
  chain = 'main'
  expect((await call('/' + invoice.id)).status).toBe(503)
})

it('C01–C08 · redaction preserves the payment defect and intended terms', () => {
  const uri = 'zcash:tmEZhbWHTpdKMw5it8YDspUXSMGQyFwovpU?amount=0.0005'
  const broken = uri + '&amount=1'
  const source = 'seed=synthetic fixture words\nINFO request=' + broken
  const result = audit(source, 'test')
  expect(result.issues.map(({ code }) => code)).toEqual(['SECRET_PATTERN', 'INVALID_URI', 'LOG_METADATA'])
  expect(result.copy).toBe('seed=[REDACTED_ZEC_KEY]\nINFO request=' + broken)
  const rerun = audit(result.copy, 'test')
  expect(rerun.issues.map(({ code }) => code)).toEqual(['INVALID_URI', 'LOG_METADATA'])
  expect(rerun.copy).toBe(result.copy)
  expect(audit(uri, 'test').issues).toEqual([])
  expect(audit(uri, 'main').issues).toEqual([{ code: 'WRONG_NETWORK' }])
})

it.each([
  ['no output', [], 'PENDING'],
  ['two confirmations for k=3', [{ ...output, tip: 101 }], 'PENDING'],
  ['one zatoshi short', [{ ...output, amount: 49999 }], 'PENDING'],
  ['one zatoshi extra', [{ ...output, amount: 50001 }], 'REVIEW'],
  ['duplicate output', [output, output], 'REVIEW'],
  ['reorged output', [{ ...output, active: false }], 'REVIEW'],
  ['nonexclusive output', [{ ...output, exclusive: false }], 'REVIEW'],
  ['late inclusion', [{ ...output, includedAt: start + 101 }], 'REVIEW', start + 100],
] as const)('C16c · no inference for %s', async (_, outputs, state, expires = t.expires) => {
  config()
  const provider = vi.fn(async (url: string) => {
    expect(url).toBe('https://payments.invalid/invoices/invoice-12345')
    return Response.json({ ...paid, expires, outputs })
  })
  vi.stubGlobal('fetch', provider)
  const result = await endpoint.fetch(post({ action: 'check' }, sign({ ...t, expires })))
  expect(result.status).toBe(200)
  expect(await result.json()).toMatchObject({
    state,
    ...(outputs.length > 1 ? { reason: 'multiple_outputs' } : {}),
  })
  expect(provider).toHaveBeenCalledTimes(1)
})

it('C16d–f · rejected advice retains the order and reported charge without a new purchase', async () => {
  config()
  const provider = vi.fn(async (url: string, init: RequestInit) => {
    expect(url).toBe('https://overpay.com/api/v1/orders/order-A')
    expect(init.method).toBe('GET')
    return Response.json({
      data: {
        id: 'order-A',
        fulfillment_status: 'delivered',
        delivered_content: {
          description: '[{"code":"SECRET_PATTERN","priority":"P2","impact":"Fixture","fix":"Redact","test":"Rerun"}]',
          usage: { cost: '0.00026' },
        },
      },
    })
  })
  vi.stubGlobal('fetch', provider)
  let cookie = sign({ ...t, order: 'order-A' })
  for (const action of ['read', 'check']) {
    const response = await endpoint.fetch(post({ action }, cookie))
    const result = await response.json()
    expect(result).toMatchObject({ state: 'REVIEW', reason: 'report_review', cost: '0.00026' })
    expect(result).not.toHaveProperty('advice')
    cookie = response.headers.get('set-cookie')!
    expect(receipt(cookie)?.order).toBe('order-A')
  }
  expect(provider).toHaveBeenCalledTimes(2)
})

it('C03 · support artifact identifies order and payment-label metadata without revealing its value', () => {
  for (const text of ['INFO order_ref=SYNTHETIC_ORDER', 'INFO uri=zcash:' + z.test + '?label=SYNTHETIC_ORDER']) {
    const finding = audit(text, 'test').issues[0]
    expect(finding).toEqual({
      code: 'LOG_METADATA', line: 1, detail: 'Review order references and payment labels before sharing',
    })
    expect(JSON.stringify(finding)).not.toContain('SYNTHETIC_ORDER')
  }
})

it('C08 · strict checkout gate detects valid but different order fields', () => {
  const directory = mkdtempSync(join(tmpdir(), 'guard-c08-'))
  const path = join(directory, 'order.uri')
  const base = 'zcash:' + z.unified
  const expected = base + '?amount=0.0005&memo=SGk'
  try {
    writeFileSync(path, expected)
    const check = (input: string, expectedPath = path) => {
      const run = spawnSync(process.execPath, [
        'scripts/privacy-ci.mjs', '--strict', '--require-uri', '--expect-uri=' + expectedPath,
      ], { input, encoding: 'utf8' })
      expect(run.stderr).toBe('')
      expect(run.stdout).not.toContain(z.unified)
      expect(run.stdout).not.toContain('SGk')
      return [run.status, JSON.parse(run.stdout)]
    }
    for (const [input, mismatches] of [
      [base + '?memo=SGk&amount=0.00050000', []],
      [base + '?amount=0.005&memo=SGk', ['amount']],
      [base + '?memo=SGk', ['amount']],
      [base + '?amount=0.0005&memo=T0s', ['memo']],
      [base + '?amount=0.0005', ['memo']],
    ] as const) {
      const [exit, result] = check(input)
      expect(exit).toBe(mismatches.length ? 1 : 0)
      expect(result.order.mismatches).toEqual(mismatches)
    }
    expect(check(expected, path + '.missing')).toMatchObject([2, { error: 'EXPECTED_ORDER' }])
    writeFileSync(path, 'zcash:' + v.t1)
    expect(check('zcash:' + v.synthetic.t3)).toMatchObject([1, { order: { mismatches: ['recipient'] } }])
    expect(check('zcash:' + v.t1 + '?amount=0')).toMatchObject([1, { order: { mismatches: ['amount'] } }])
    writeFileSync(path, base)
    expect(check(base + '?memo=')).toMatchObject([1, { order: { mismatches: ['memo'] } }])
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}, 30000)

it('C08 · the automated release gate checks only successful generator output', () => {
  const control = 'zcash:' + z.test + '?amount=0.0005'
  const reference = 'tests/fixtures/checkout-order.txt'
  const cases = [
    [control, 0, 0, { status: 'PASS', order: { mismatches: [] } }],
    [control + '&amount=0.01', 0, 1, { status: 'BLOCK', findings: [{ code: 'INVALID_URI' }] }],
    [control.replace('0.0005', '0.01'), 0, 1, { status: 'BLOCK', order: { mismatches: ['amount'] } }],
    ['', 0, 2, { status: 'UNKNOWN', error: 'EXPECTED_URI' }],
    [control, 1, 2, { status: 'UNKNOWN', error: 'GENERATOR_FAILED' }],
  ] as const
  for (const [output, producerExit, gateExit, expected] of cases) {
    const script = 'process.stdout.write(process.argv[1]); console.error("SYNTHETIC_DIAGNOSTIC"); process.exitCode = +process.argv[2]'
    const run = spawnSync(process.execPath, [
      'scripts/checkout-release.mjs', reference, '--', process.execPath,
      '-e', script, '--', output, String(producerExit),
    ], { encoding: 'utf8' })
    expect(run.error).toBeUndefined()
    expect(run.status).toBe(gateExit)
    expect(run.stderr).toBe('')
    expect(run.stdout).not.toContain(z.test)
    expect(run.stdout).not.toContain('SYNTHETIC_DIAGNOSTIC')
    expect(JSON.parse(run.stdout)).toMatchObject(expected)
  }
})

it('C08 · wallet QR replay preserves exact URI bytes and rejects ambiguous or stale orders', () => {
  const directory = mkdtempSync(join(tmpdir(), 'guard-wallet-qr-'))
  const { PNG } = createRequire(import.meta.url)('pngjs')
  try {
    const generated = spawnSync(process.execPath, ['scripts/wallet-qr-fixtures.mjs', directory], { encoding: 'utf8' })
    expect(generated.status, generated.stderr).toBe(0)
    const expected = JSON.parse(readFileSync(join(directory, 'manifest.json'), 'utf8'))
    expect(expected.cases.map((row: { id: string }) => row.id)).toEqual(['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7'])
    for (const { id, uri } of expected.cases) {
      const { data, width, height } = PNG.sync.read(readFileSync(join(directory, id + '.png')))
      expect(jsQR(new Uint8ClampedArray(data), width, height)?.data).toBe(uri)
    }
    for (const [id, exit, reason] of [
      ['W1', 0, 'ORDER_MATCHES'],
      ['W2', 0, 'ORDER_MATCHES'],
      ['W5', 1, 'INVALID_PAYMENT'],
      ['W7', 1, 'ORDER_DIFFERS'],
    ] as const) {
      const run = spawnSync(process.execPath, ['scripts/checkout-qr.mjs', 'tests/fixtures/checkout-order.txt'], {
        input: readFileSync(join(directory, id + '.png')), encoding: 'utf8',
      })
      expect(run.status, run.stderr).toBe(exit)
      expect(JSON.parse(run.stdout).reason).toBe(reason)
      expect(run.stdout).not.toContain(z.test)
    }
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
})

it('C01/C03 · checkout support excerpts distinguish configuration, invoice and gateway context', () => {
  const checkout = readFileSync(new URL('./fixtures/checkout-support.txt', import.meta.url), 'utf8')
  const result = audit(checkout, 'test')
  expect(result.masked).toBe(1)
  expect(result.copy).toBe(checkout.replace('DEMO_NOT_A_REAL_VIEWING_KEY', '[REDACTED_ZEC_KEY]'))
  expect(result.issues).toContainEqual({ code: 'SECRET_PATTERN', line: 3 })
  const rerun = audit(result.copy, 'test')
  expect(rerun.masked).toBe(0)
  expect(rerun.issues).toContainEqual({ code: 'INVALID_URI', line: 1, detail: 'Duplicate amount' })
  expect(rerun.issues).toContainEqual({
    code: 'LOG_METADATA', line: 1, detail: 'Review order references and payment labels before sharing',
  })
  expect(JSON.stringify(rerun.issues)).not.toContain('SYNTHETIC_INV_014')
  const sync = readFileSync(new URL('./fixtures/walletd-sync-support.txt', import.meta.url), 'utf8')
  expect(audit(sync, 'test').issues).toEqual([{
    code: 'LOG_METADATA', line: 2, detail: 'Review gateway request IDs before sharing',
  }])
  expect(scanSecrets('INFO vk=test\nINFO VK=unrelated\nVK=\n INFO healthy').masked).toBe(0)
  expect(scanSecrets('- VK=SYNTHETIC_KEY\nexport VK="SYNTHETIC_KEY"').masked).toBe(2)
})

it('C03 · contextual metadata keeps the first line per category without echoing values', () => {
  const txid = 'a'.repeat(64)
  const records = [
    'DEBUG CommitTransaction: ' + txid,
    'INFO client_ip=192.0.2.7 start_height=3000000',
    'INFO payment_amount=0.12345 paid_at=2026-12-20T10:15:00Z',
    'INFO txid=' + txid,
    'INFO ordinary duration 12345 on 2026-12-20',
  ]
  const findings = audit(records.join('\n'), 'test').issues
  expect(findings).toEqual([
    { code: 'LOG_METADATA', line: 1, detail: 'Review the transaction ID before sharing' },
    { code: 'LOG_METADATA', line: 2, detail: 'Review client network and block-range fields before sharing' },
    { code: 'LOG_METADATA', line: 3, detail: 'Review payment timing and amount fields before sharing' },
  ])
  expect(audit(records[4], 'test').issues).toEqual([])
})

it('C01 · masks the supported ZGo session forms and preserves the bad recipient', () => {
  const fixture = readFileSync(new URL('./fixtures/zgo-login-support.txt', import.meta.url), 'utf8')
  const result = audit(fixture, 'test')
  expect(result.masked).toBe(1)
  expect(result.copy).toBe('INFO zgo login QR zcash:undefined?amount=0.00000001&memo=[REDACTED_ZEC_KEY]\n')
  expect(result.issues[0]).toEqual({ code: 'SECRET_PATTERN', line: 1 })
  expect(audit(result.copy, 'test').issues).toContainEqual(expect.objectContaining({ code: 'INVALID_URI' }))
  const id = '00000000-0000-4000-8000-000000000001'
  for (const prefix of ['ZGO::', 'ZGO:%3A']) {
    const text = prefix + id + '%20Reply-To%3Aexample'
    const copy = prefix + '[REDACTED_ZEC_KEY]%20Reply-To%3Aexample'
    expect(scanSecrets(text).copy).toBe(copy)
    expect(scanSecrets(copy).masked).toBe(0)
  }
  expect(scanSecrets('INFO request_id=' + id + ' ZGO::' + id + '-extra').masked).toBe(0)
})

it('C03 · reports the first database address and walletd scan ID as distinct categories', () => {
  const database = readFileSync(new URL('./fixtures/invoice-database-support.txt', import.meta.url), 'utf8')
  const scan = readFileSync(new URL('./fixtures/walletd-scan-support.txt', import.meta.url), 'utf8')
  const findings = audit(database + scan + scan, 'test').issues
  expect(findings).toEqual([
    { code: 'LOG_METADATA', line: 3, detail: 'Review the invoice database address before sharing' },
    { code: 'LOG_METADATA', line: 4, detail: 'Review the transaction ID before sharing' },
  ])
  expect(audit(scan.replace(/[a-f0-9]{64}/, '<TRANSACTION_ID>'), 'test').issues).toEqual([])
  expect(audit(database.replace('PaymentMethodId', 'OtherColumn'), 'test').issues)
    .not.toContainEqual(expect.objectContaining({ detail: findings[0].detail }))
})

it('C01/C03 · a full mixed log retains signals lost by a fixed line window', () => {
  const checkout = readFileSync(new URL('./fixtures/mixed-checkout-support.txt', import.meta.url), 'utf8').trimEnd()
  const full = audit(checkout, 'test')
  expect(full.issues).toContainEqual({ code: 'SECRET_PATTERN', line: 7 })
  expect(full.issues).toContainEqual({ code: 'INVALID_URI', detail: 'Duplicate amount', line: 118 })
  expect(full.copy).toBe(checkout.replace('DEMO_NOISY_CHECKOUT_VIEWING_KEY', '[REDACTED_ZEC_KEY]'))

  const lines = checkout.split('\n')
  expect(codes(lines.slice(0, 100).join('\n'), 'test')).toEqual(['SECRET_PATTERN'])
  expect(codes(lines.slice(-100).join('\n'), 'test')).not.toContain('SECRET_PATTERN')
  const ticket = full.copy.split('\n')[117]
  expect(ticket).toBe(lines[117])
  expect(audit(ticket, 'test').issues).toEqual([
    { code: 'INVALID_URI', detail: 'Duplicate amount', line: 1 },
    { code: 'LOG_METADATA', line: 1 },
  ])
  expect(status(ticket.replace('&amount=0.005', ''), 'test')).toBe('WARN')
  const uri = ticket.split('uri=')[1]
  const expected = readFileSync(new URL('./fixtures/checkout-order.txt', import.meta.url), 'utf8').trim()
  expect(uri.replace('&amount=0.005', '')).toBe(expected)
  expect(status(expected, 'test')).toBe('PASS')

  const scan = readFileSync(new URL('./fixtures/mixed-walletd-support.txt', import.meta.url), 'utf8')
  const incident = audit(scan, 'test')
  expect(incident.copy).toBe(scan)
  expect(incident.issues).toEqual([
    { code: 'LOG_METADATA', line: 5, detail: 'Review client network and block-range fields before sharing' },
    { code: 'LOG_METADATA', line: 7, detail: 'Review the transaction ID before sharing' },
    { code: 'LOG_METADATA', line: 14, detail: 'Review gateway request IDs before sharing' },
  ])
})

import incidents from './fixtures/incidents.json'
import { supportLog } from '../src/components/IncidentReview'

it('C01/C03 · cap exposure, keep remaining memo risk and export a deterministic projection', () => {
  const input = audit(incidents[0].text, 'test')
  expect(input.masked).toBe(2)
  expect(input.incident?.score).toBe(100)
  expect(input.incident?.evidence).toContain('uviewtest · Bech32m pattern only')
  expect(audit(input.copy, 'test').incident?.score).toBe(30)
  expect(supportLog(input)).toContain('[REDACTED_UFVK_1]')
  expect(supportLog(input)).not.toMatch(/synthetic|buyer|invalid|checkout/)
  expect(supportLog(input)).toBe(supportLog(audit(incidents[0].text, 'test')))
  const token = 'abcdefghijklmnopqrstuvwxyz0123456789'
  expect(scanSecrets('DEBUG ufvk ' + token).masked).toBe(1)
  expect(scanSecrets('DEBUG seed ' + 'a'.repeat(64)).masked).toBe(0)
  expect(scanSecrets('INFO txid=' + '0123456789abcdef'.repeat(4)).masked).toBe(0)
  expect(scanSecrets('INFO xprv' + token + ' tprv' + token).masked).toBe(2)
})

it('C03/C04 · correlate only distinct lookup types for the same client under five seconds', () => {
  const text = incidents[1].text
  expect(audit(text, 'test').incident).toMatchObject({ score: 25, outage: 4, link: { from: 2, to: 3, ms: 2500 } })
  for (const control of [
    text.replace('04.500Z', '07.000Z'), text.replace('04.500Z', 'invalid'),
    text.replace('192.0.2.17', '192.0.2.18'), text.replace('GetTransaction', 'Other'),
  ]) expect(audit(control, 'test').incident?.score).toBe(0)
  expect(supportLog(audit(text, 'test'))).not.toMatch(/192\.0|aaaaaaaa|2748102/)
})

it('C07/C09 · retain TEX funding evidence when memo validation fails', () => {
  const result = audit(incidents[2].text, 'test')
  expect(result.issues.map(item => item.code)).toEqual(expect.arrayContaining(['INVALID_MEMO', 'TRANSPARENT_INPUTS_REQUIRED']))
  expect(result.incident?.score).toBe(45)
  expect(audit(v.synthetic.textest, 'test').incident?.score).toBe(0)
})

it('C15 · the alternate server accepts public health checks only', async () => {
  const rpc = vi.spyOn(grpc, 'rpc').mockRejectedValue(Error('timeout'))
  const health = await network.fetch(new Request(origin + '?network=test&serverId=fastz'))
  expect(await health.json()).toMatchObject({ code: 'RPC_TIMEOUT' })
  expect(rpc.mock.calls.map(([target]) => target)).toEqual(['testnet.fastz.cash', 'testnet.fastz.cash'])
  const result = await network.fetch(post({ network: 'test', serverId: 'fastz', txid: 'ab'.repeat(32), consent: true }))
  expect(result.status).toBe(400)
  expect(rpc).toHaveBeenCalledTimes(2)
})

it('C01 · unlabeled mnemonic and authorization credentials block and redact', () => {
  const mnemonic = 'abandon '.repeat(11) + 'about'
  for (const input of [
    'INFO restore ' + mnemonic,
    'INFO POST /checkout Authorization: Bearer SYNTHETIC_TEST_TOKEN_0123456789',
    '{"Proxy-Authorization":"Basic ZHVtbXk6ZHVtbXk="}',
  ]) {
    const result = audit(input, 'test')
    expect(result.issues[0].code).toBe('SECRET_PATTERN')
    expect(result.copy).not.toMatch(/abandon|SYNTHETIC_TEST_TOKEN|ZHVtbX/)
    expect(scanSecrets(result.copy).masked).toBe(0)
  }
})

it('C01 · preserves surrounding fields when masking structured mnemonic and HTTP logs', () => {
  const words = ('abandon '.repeat(11) + 'about').split(' ')
  const redacted = '[REDACTED_ZEC_KEY]'
  const cases = [
    ['{"headers":[{"name":"Authorization","value":"Bearer SYNTHETIC_ONLY_1234"}]}',
      '{"headers":[{"name":"Authorization","value":"Bearer ' + redacted + '"}]}'],
    ['{"Authorization":"Bearer SYNTHETIC\\/ONLY_1234","status":401}',
      '{"Authorization":"Bearer ' + redacted + '","status":401}'],
    ['{"value":"Basic SYNTHETIC\\u002fONLY","comment":"keep","name":"pRoXy-Authorization"}',
      '{"value":"Basic ' + redacted + '","comment":"keep","name":"pRoXy-Authorization"}'],
    ['{"name":"Authoriz\\u0061tion","value":"B\\u0065arer SYNTHETIC_ONLY"}',
      '{"name":"Authoriz\\u0061tion","value":"' + redacted + '"}'],
    ['{"name":"Authorization","_meta":{"name":"X-Trace","value":"Bearer KEEP"},"_index":1,"value":"Bearer SYNTHETIC\\u002fTAIL"}',
      '{"name":"Authorization","_meta":{"name":"X-Trace","value":"Bearer KEEP"},"_index":1,"value":"Bearer ' + redacted + '"}'],
    ['{"headers":[{"name":"Authorization","value":"Bearer SYNTHETIC_TRUNCATED"',
      '{"headers":[{"name":"Authorization","value":"Bearer ' + redacted + '"'],
    ['{"headers":[{"value":"Basic SYNTHETIC\\/ONE","name":"Proxy-Authorization"},{"name":"authorization","value":"Bearer SYNTHETIC\\u002fTWO"}]}',
      '{"headers":[{"value":"Basic ' + redacted + '","name":"Proxy-Authorization"},{"name":"authorization","value":"Bearer ' + redacted + '"}]}'],
    [JSON.stringify({ restoreWords: words, status: 'failed' }),
      JSON.stringify({ restoreWords: [redacted], status: 'failed' })],
    [JSON.stringify({ message: words.join('\n'), attempt: 2 }),
      JSON.stringify({ message: redacted, attempt: 2 })],
    [JSON.stringify({ rawHeaders: ['Authorization', 'Bearer TEST_A', 'Host', 'example.test'] }),
      JSON.stringify({ rawHeaders: ['Authorization', 'Bearer ' + redacted, 'Host', 'example.test'] })],
    [JSON.stringify({ headersDistinct: { 'proxy-authorization': ['Basic ZHVtbXk6ZHVtbXk=', 'Bearer TEST_B'] }, status: 407 }),
      JSON.stringify({ headersDistinct: { 'proxy-authorization': ['Basic ' + redacted, 'Bearer ' + redacted] }, status: 407 })],
    ['GET /orders 401 http_authorization="Bearer TEST_C"',
      'GET /orders 401 http_authorization="Bearer ' + redacted + '"'],
  ]
  for (const [input, expected] of cases) {
    expect(codes(input, 'test')).toContain('SECRET_PATTERN')
    expect(scanSecrets(input).copy).toBe(expected)
    expect(scanSecrets(expected).masked).toBe(0)
  }

  for (const control of [
    JSON.stringify({ restoreWords: Array(12).fill('abandon') }),
    JSON.stringify({ notes: ['Authorization', 'required'], status: 401 }),
    'GET /orders 401 http_authorization="-"',
    'client-authorization: Bearer public-status',
    '{"headers":[{"name":"Authorization","value":"-"},{"name":"X-Example","value":"Bearer public-status"}]}',
    '{"headers":[{"name":"Authorization"},{"value":"Bearer public-status","name":"X-Example"}]}',
    '{"name":"Authorization","_nested":{"value":"Bearer public-status"},"value":""}',
    JSON.stringify({ message: '{"name":"Authorization","_index":3,"value":"Bearer ' + redacted + '"}' }),
  ]) {
    expect(scanSecrets(control).copy).toBe(control)
  }

  for (const [input] of cases) {
    const cli = spawnSync(process.execPath, ['scripts/privacy-ci.mjs', '--testnet'], {
      input,
      encoding: 'utf8',
    })
    expect(cli.status).toBe(1)
    expect(cli.stdout).toContain('SECRET_PATTERN')
    expect(cli.stdout).not.toMatch(/SYNTHETIC|TEST_[ABC]|abandon|ZHVtbX/)
  }
})

it('C08 · compares canonical checkout terms and diagnoses invalid memo without admitting it', async () => {
  const { checkoutFromLog, compareCheckoutPayload } = await import('../src/engine/checkoutQr')
  const { checkoutIncident, checkoutPresets, orderB } = await import('./fixtures/checkout-presets')
  const [destination, query] = orderB.split('?')
  const [value, memo] = query.split('&')
  const canonical = destination.toUpperCase() + '?' + memo + '&' + value + '000000&label=Order%20B&message=a+b'
  const reference = orderB + '&message=a%2Bb&label=Order%20%42'
  expect(compareCheckoutPayload(canonical, reference)).toMatchObject({ status: 'PASS', mismatches: [] })
  expect(compareCheckoutPayload(canonical, reference + '2')).toMatchObject({ status: 'BLOCK', mismatches: ['label'] })
  expect(compareCheckoutPayload(checkoutPresets.dense.payload, checkoutPresets.dense.reference).observed?.memo).toHaveLength(512)
  expect(compareCheckoutPayload(checkoutPresets.oversized.payload, orderB)).toMatchObject({
    status: 'BLOCK', findings: ['INVALID_MEMO'],
  })
  for (const suffix of ['=', '+', '/', '%3D']) {
    expect(compareCheckoutPayload(orderB + suffix, orderB)).toMatchObject({ status: 'BLOCK', findings: ['INVALID_MEMO'] })
  }
  const checkoutLog = checkoutFromLog(audit(checkoutIncident, 'test').copy)
  expect(checkoutLog?.comparison).toMatchObject({
    status: 'BLOCK', mismatches: ['amount', 'memo'], findings: ['INVALID_MEMO'],
    expected: { amount: 22000000n }, observed: { amount: 15000000n },
  })
  expect(checkoutFromLog(JSON.stringify([{ expected_uri: orderB }, { expected_uri: orderB }]))).toBeNull()
  expect(checkoutFromLog(JSON.stringify({ payment_uri: orderB }))).toMatchObject({
    reference: '', comparison: { status: 'UNKNOWN', reason: 'INVALID_ORDER' },
  })
  expect(compareCheckoutPayload(orderB, '').status).toBe('UNKNOWN')
  expect(compareCheckoutPayload(orderB, destination).status).toBe('UNKNOWN')
  expect(compareCheckoutPayload(orderB.replace(/memo=.*/, 'memo='), orderB))
    .toMatchObject({ status: 'BLOCK', findings: ['EMPTY_CHECKOUT_MEMO'] })
})

it('C08 · low contrast is advisory when the payload matches', async () => {
  const { inspectCheckoutQr } = await import('../src/engine/checkoutQr')
  const { default: QRCode } = await import('qrcode')
  const { PNG } = createRequire(import.meta.url)('pngjs')
  const uri = 'zcash:' + z.test + '?amount=0.22'
  const png = await QRCode.toBuffer(uri, { scale: 5, color: { dark: '#606060', light: '#c0c0c0' } })
  const { width, height, data } = PNG.sync.read(png)
  const result = inspectCheckoutQr(new Uint8ClampedArray(data), width, height, uri)
  expect(result).toMatchObject({ status: 'PASS', scan: { contrast: 0.5, risk: true } })
  if ('scan' in result) expect(result.scan.modulePixels).toBeCloseTo(5)
})
