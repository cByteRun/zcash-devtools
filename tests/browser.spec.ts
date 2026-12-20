import jsQR from 'jsqr'
import QRCode from 'qrcode'
import { examples } from './fixtures/examples'
import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
import { readFileSync, writeFileSync } from 'node:fs'
import { checkoutPresets, orderA, orderB } from './fixtures/checkout-presets'
import { spawnSync } from 'node:child_process'
import zip321 from './fixtures/zip321-vectors.json' with { type: 'json' }
async function check(page: Page, i: number) {
  await page.getByRole('textbox', { name: 'Log, address, or payment URI' }).fill(examples[i][1])
  await page.getByRole('button', { name: 'Check', exact: true }).click()
}

test('C01/C03/C08/C12/C15/C16 · sourced checkout incident from log to release checks', async ({ page }) => {
  const outgoing: { method: string; url: string; body: unknown }[] = []
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    outgoing.push({ method: request.method(), url: request.url(), body: request.postDataJSON() })
    await route.fulfill({ json: path === '/api/network'
      ? { source: 'testnet.fastz.cash:443', latency: 3000, code: 'RPC_TIMEOUT' }
      : request.method() === 'GET' ? { network: 'test' } : { state: 'UNAVAILABLE' } })
  })

  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Seed and checkout error' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(editor).toHaveValue(/mnemonic":"\[REDACTED_ZEC_KEY\]"/)
  await expect(editor).not.toHaveValue(/abandon|demoviewingkey/)
  await expect(page.getByRole('button', { name: 'Fix amount on line 5' })).toBeVisible()
  await expect(page.getByText('Review the client network and RPC timestamp recorded together')).toBeVisible()
  await page.getByRole('button', { name: 'Check payment link separately' }).click()
  await editor.fill('zcash:' + zip321.test + '?amount=0.0005')
  await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Payment link passed format checks' })).toBeVisible()

  await page.getByText('Wallet import coverage').click()
  await expect(page.getByRole('row').filter({ hasText: 'Zingo PC' })).toContainText('3.1.1 (210)')
  await expect(page.getByRole('row').filter({ hasText: 'Zkool' })).toContainText('6.40.1 (416)')
  await expect(page.getByRole('row').filter({ hasText: 'Zashi' })).toHaveCount(0)

  await page.getByRole('button', { name: 'Indexed payment and memo' }).click()
  await expect(page.getByRole('heading', { name: 'Review. Sapling restriction after NU8' })).toBeVisible()
  await page.getByText('Wallet import coverage').click()
  await expect(page.getByText('No recorded wallet imports for this request.')).toBeVisible()
  await expect(page.getByRole('table').filter({ hasText: 'Import evidence' })).toHaveCount(0)
  await expect(page.getByText('Not tested', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'TEX withdrawal' }).click()
  await expect(page.getByRole('heading', { name: /TEX requires transparent inputs/ })).toBeVisible()
  await page.getByText('Recipient and receiver types').click()
  await expect(page.getByText('Transparent P2PKH', { exact: true })).toBeVisible()
  await expect(page.getByRole('group').filter({ hasText: 'Recipient and receiver types' }).locator('code')).toHaveText(/^textest1/)
  await page.getByRole('button', { name: 'Unexpected walletd height' }).click()
  await expect(page.getByRole('heading', { name: /Review client network/ })).toBeVisible()
  expect(outgoing).toEqual([])
  await page.getByRole('button', { name: /Check network/ }).click()
  await page.getByRole('button', { name: 'Allow server check' }).click()
  await expect(page.getByText('Server timed out')).toBeVisible()
  expect(outgoing[0]).toMatchObject({ method: 'GET', body: null })
  expect(new URL(outgoing[0].url).searchParams.get('network')).toBe('test')
  await page.getByText('Back to results').click()
  await page.getByRole('button', { name: 'Seed and checkout error' }).click()
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  expect(outgoing.filter(({ method }) => method === 'POST')).toHaveLength(0)
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Get an optional AI report · 0.0005 TAZ' }).click()
  await expect(page.getByText(/Purchases are disabled/)).toBeVisible()
  expect(outgoing.find(({ method }) => method === 'POST')?.body).toMatchObject({
    action: 'create', network: 'test', consent: true,
    flags: expect.arrayContaining([{ code: 'SECRET_PATTERN', priority: 'P0' }]),
  })
  expect(JSON.stringify(outgoing)).not.toMatch(/abandon|demoviewingkey|192\.0\.2\.42|tmEZhb/)
})

test('C08 · build a public-label checkout link and render its reviewed QR', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByLabel('Address network').selectOption('test')
  await page.getByText('Build a payment link').click()
  await page.getByLabel('Recipient', { exact: true }).fill(zip321.test)
  await page.getByLabel('Amount', { exact: true }).fill('0.0005')
  await page.getByLabel('Label', { exact: true }).fill('Test checkout')
  await page.getByRole('button', { name: 'Build and check link' }).click()
  await expect(page.getByRole('heading', { name: 'Payment link passed format checks' })).toBeVisible()
  await expect(page.getByRole('textbox', { name: 'Log, address, or payment URI' }))
    .toHaveValue('zcash:' + zip321.test + '?amount=0.0005&label=Test%20checkout')
  await page.getByRole('button', { name: 'Create QR code locally' }).click()
  await expect(page.getByRole('img', { name: 'QR code for the validated payment URI' })).toBeVisible()
})
async function expectVisibleEditorLine(page: Page, line: number) {
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(editor).toBeFocused()
  await expect(editor).toBeInViewport({ ratio: 0.95 })
  const expected = (await editor.inputValue()).split('\n')[line - 1]
  const position = await editor.evaluate((node: HTMLTextAreaElement, targetLine) => {
    const style = getComputedStyle(node)
    const probe = node.cloneNode() as HTMLTextAreaElement
    probe.removeAttribute('id')
    probe.value = node.value.split('\n').slice(0, targetLine - 1).join('\n') + (targetLine > 1 ? '\nX' : 'X')
    Object.assign(probe.style, {
      position: 'fixed', visibility: 'hidden', boxSizing: 'border-box',
      width: node.clientWidth + 'px', height: '0', minHeight: '0',
      padding: style.padding, font: style.font, border: '0', overflow: 'hidden',
    })
    node.after(probe)
    const lineHeight = parseFloat(style.lineHeight)
    const top = probe.scrollHeight - parseFloat(style.paddingBottom) - lineHeight - node.scrollTop
    probe.remove()
    return {
      selection: node.value.slice(node.selectionStart, node.selectionEnd),
      visible: top >= -1 && top + lineHeight <= node.clientHeight + 1,
    }
  }, line)
  expect(position.selection.trimStart()).toBe(expected.trimStart())
  expect(position.visible).toBe(true)
}

test('C01 · offline redaction, rerun, and correction', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const icon = new URL('/guard.svg', page.url()).href
  const sent: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('http') && !(req.url() === icon && req.method() === 'GET')) sent.push(req.url())
  })
  await context.setOffline(true)
  await check(page, 2)
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
  const mask = page.getByRole('button', { name: 'Create redacted copy' })
  await expect(mask).toBeInViewport({ ratio: 1 })
  await page.locator('summary').filter({ hasText: 'Review the transaction ID before sharing' }).click()
  await expect(page.getByRole('button', { name: 'Review line 4 in input' })).toHaveCount(0)
  await mask.click()
  await expect(page.getByText('Secret redacted in the copy')).toBeVisible()
  const fix = page.getByRole('button', { name: 'Fix amount on line 3' })
  await expect(fix).toBeInViewport({ ratio: 1 })
  const field = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const redactedLog = await field.inputValue()
  expect(redactedLog).not.toContain('DEMO_NOT')
  for (const [label, line] of [
    ['Review the transaction ID before sharing', 4],
    ['Review client network and block-range fields before sharing', 5],
    ['Review payment timing and amount fields before sharing', 6],
  ] as const) {
    await page.locator('summary').filter({ hasText: label }).click()
    await page.getByRole('button', { name: `Review line ${line} in input` }).click()
    await expectVisibleEditorLine(page, line)
  }
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await fix.click()
  await expectVisibleEditorLine(page, 3)
  await page.locator('summary').filter({ hasText: 'Duplicate amount' }).click()
  await expect(page.getByText('Zingo PC 3.1.1 (210)')).toBeVisible()
  await expect(page.getByText('Zkool 6.40.1 (416)')).toBeVisible()
  await expect(page.getByText('Wallet import observations. The form check ended before signing or broadcast.')).toBeVisible()
  await expect(page.getByText(/W1 with one amount: Matched the recipient and amount/)).toHaveCount(2)
  await page.getByRole('button', { name: 'Check payment link separately' }).click()
  await field.fill('zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=0.02')
  await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Payment link passed' })).toBeVisible()
  const cli = spawnSync(process.execPath, ['scripts/privacy-ci.mjs', '--strict', '--require-uri'], {
    input: await field.inputValue(),
    encoding: 'utf8',
  })
  expect(cli.error).toBeUndefined()
  expect(cli.status).toBe(0)
  expect(JSON.parse(cli.stdout)).toMatchObject({ status: 'PASS', findings: [] })

  await page.getByText('Create QR code locally').click()
  await expect(page.getByAltText('QR code for the validated payment URI')).toBeVisible()
  await expect(page.getByText('Secret redacted in the copy')).toHaveCount(0)
  await page.getByRole('button', { name: 'Back to redacted log' }).click()
  await expect(field).toHaveValue(redactedLog)
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await context.setOffline(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(sent).toEqual([])
})
test('C15 · network timeout preserves the leak finding', async ({ page }) => {
  await page.route('**/api/network**', (route) =>
    route.fulfill({ json: { source: 'zec.rocks', latency: 3000, code: 'RPC_TIMEOUT' } }),
  )
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
  await page.getByText('Check network').click()
  await page.getByText('Allow server check').click()
  await expect(page.getByText('Server timed out')).toBeVisible()
  await page.getByText('Back to results').click()
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
})

test('C08/C15 · investigate checkout terms and a submitted transaction separately', async ({ page }) => {
  const actual = 'zcash:' + zip321.test + '?amount=0.01'
  const expected = 'zcash:' + zip321.test + '?amount=0.0005'
  const txid = 'b'.repeat(64)
  const requests: Array<{ method: string; query: string; body: unknown }> = []
  await page.route('**/api/network**', async (route) => {
    const request = route.request()
    requests.push({ method: request.method(), query: new URL(request.url()).search, body: request.postDataJSON() })
    await route.fulfill({ json: { tx: 'MINED', source: 'testnet.zec.rocks', height: 4700000, latency: 10 } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(editor).toHaveValue('')
  await page.getByRole('button', { name: 'Checkout bug' }).click()
  await expect(page.getByRole('combobox', { name: 'Address network' })).toHaveValue('test')
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  const redacted = await editor.inputValue()
  expect(redacted).not.toContain('DEMO_NOT')
  expect(redacted).toContain('VK: "[REDACTED_ZEC_KEY]"')
  await expect(page.getByText('Review order references and payment labels before sharing')).toBeVisible()
  await page.getByRole('button', { name: 'Check payment link separately' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await editor.fill(actual)
  await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Payment link passed' })).toBeVisible()
  const reference = page.getByRole('textbox', { name: 'Expected order payment URI' })
  await expect(reference).toHaveValue(expected)
  await page.getByRole('button', { name: 'Compare order' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Order differs' })).toBeVisible()
  await expect(page.getByText(/Different fields: amount/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create QR code locally' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Copy checked payment link' })).toHaveCount(0)
  expect(requests).toEqual([])

  await page.getByText('Payment already submitted?', { exact: true }).click()
  await page.getByRole('button', { name: 'Check a submitted transaction' }).click()
  const tx = page.getByRole('textbox', { name: 'Transaction ID' })
  await expect(tx).toHaveValue('')
  await tx.fill(txid)
  await expect(page.getByRole('button', { name: 'Get status' })).toBeDisabled()
  expect(requests).toEqual([])
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Get status' }).click()
  await expect(page.getByRole('heading', { name: 'Included in a block' })).toBeVisible()
  await expect(page.getByText(/Reported by testnet\.zec\.rocks/)).toBeVisible()
  await expect(tx).toHaveValue('')
  expect(requests).toEqual([{ method: 'POST', query: '', body: { network: 'test', serverId: 'zecrocks', txid, consent: true } }])
  await page.getByRole('button', { name: 'Back to results' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Order differs' })).toBeVisible()

  await page.getByRole('button', { name: 'Review payment link' }).click()
  await expectVisibleEditorLine(page, 1)
  await editor.fill(expected)
  await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
  await expect(reference).toHaveValue(expected)
  await expect(page.getByRole('heading', { name: 'Stop. Order differs' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Compare order' }).click()
  await expect(page.getByRole('heading', { name: 'Order matches' })).toBeVisible()
  await page.getByRole('button', { name: 'Create QR code locally' }).click()
  await expect(page.getByAltText('QR code for the validated payment URI')).toBeVisible()
  await reference.fill('not a shareable link')
  await expect(page.getByAltText('QR code for the validated payment URI')).toHaveCount(0)
  await page.getByRole('button', { name: 'Compare order' }).click()
  await expect(page.getByRole('heading', { name: 'Expected link could not be checked' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to redacted log' }).click()
  await expect(editor).toHaveValue(redacted)
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  expect(requests).toHaveLength(1)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
})
test('C16a · only consented codes', async ({ page }) => {
  let body: Record<string, unknown> | undefined
  await page.route('**/api/ai-report', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    body = route.request().postDataJSON()
    return route.fulfill({ json: { state: 'UNAVAILABLE' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  expect(body).toBeUndefined()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Get an optional AI report · 0.0005 TAZ' }).click()
  await expect(page.getByText(/Purchases are disabled/)).toBeVisible()
  expect(body).toEqual({
    action: 'create',
    version: 'v1',
    network: 'test',
    consent: true,
    flags: [{ code: 'SECRET_PATTERN', priority: 'P0' }],
  })
})
test('Standalone file build', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('DevGuard.html')).href)
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Walletd timeout' }).click()
  await expect(page.getByRole('heading', { name: 'Review gateway request IDs before sharing' })).toBeVisible()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await page.getByRole('button', { name: 'Wrong order amount' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Order differs' })).toBeVisible()
  await expect(page.getByText(/Different fields: amount/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create QR code locally' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Checkout bug' })).toBeVisible()
})

test('C08 · orphan indexed amount blocks the URI and QR', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('textbox', { name: 'Log, address, or payment URI' }).fill('zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount.1=1')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Recipient address missing' })).toBeVisible()
  await page.getByRole('button', { name: 'Review input' }).click()
  await expectVisibleEditorLine(page, 1)
  await page.locator('summary').filter({ hasText: 'Recipient address missing' }).click()
  await expect(page.getByRole('button', { name: 'Run Testnet example' })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Create QR code locally' })).toHaveCount(0)
})

test('C08 · run the public W5 example locally and verify strict CLI output', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith('http') && new URL(request.url()).pathname !== '/guard.svg')
      requests.push(request.url())
  })

  const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const privateUri = 'zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=0.271828&amount=0.314159&label=W5_PRIVATE'
  await input.fill('INFO ticket=PRIVATE_W5_TICKET uri=' + privateUri)
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  const runExample = page.getByRole('button', { name: 'Run Testnet example' })
  const results = page.getByRole('status', { name: 'Testnet example results' })
  await expect(runExample).toBeHidden()
  await page.locator('summary').filter({ hasText: 'Duplicate amount' }).click()
  await expect(results).toHaveCount(0)
  await runExample.click()
  await expect(results.getByRole('listitem')).toHaveText([
    'Two amounts → BLOCK · INVALID_URI',
    'One amount → PASS',
  ])
  await expect(input).toHaveValue('INFO ticket=PRIVATE_W5_TICKET uri=' + privateUri)
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await expect(page.getByText('pnpm run test:checkout', { exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Copy CI regression check' })).toHaveCount(0)

  const testUri = 'zcash:' + zip321.test + '?amount=0.0005'
  for (const [output, exit, code] of [
    [testUri + '\n', 0, undefined],
    [testUri + '&amount=0.01', 1, 'INVALID_URI'],
    ['', 2, 'EXPECTED_URI'],
    ['INFO generated', 2, 'EXPECTED_URI'],
    [testUri + '\n' + testUri, 2, 'EXPECTED_URI'],
    [privateUri.replace('&amount=0.314159', ''), 1, 'WRONG_NETWORK'],
  ] as const) {
    const check = spawnSync(process.execPath, ['scripts/privacy-ci.mjs', '--strict', '--testnet', '--require-uri'], {
      input: output,
      encoding: 'utf8',
    })
    expect(check.status, check.stderr).toBe(exit)
    expect(check.stdout).not.toContain(output.trim() || 'PRIVATE_W5_TICKET')
    const result = JSON.parse(check.stdout)
    expect(result.error ?? result.findings?.[0]?.code).toBe(code)
  }

  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

  await input.fill(privateUri.replace('&amount=0.314159', ''))
  await expect(runExample).toHaveCount(0)
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Payment link passed' })).toBeVisible()
  await expect(runExample).toHaveCount(0)
  expect(requests).toEqual([])
})

test('M00 · maximum input browser p95', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const button = page.getByRole('button', { name: 'Check', exact: true })
  const result = page.getByRole('heading', { name: 'Checks passed', exact: true })
  const prefix = 'INFO payload='
  const duration: number[] = []
  for (let i = 0; i < 100; i++) {
    await input.fill(prefix + String(i).padStart(2, '0') + 'x'.repeat(262144 - prefix.length - 2))
    await expect(result).toHaveCount(0)
    const start = performance.now()
    await button.click()
    await expect(result).toBeVisible()
    duration.push(performance.now() - start)
  }
  duration.sort((a, b) => a - b)
  const p95 = duration[94]
  console.log(`Browser p95 ${test.info().project.name}: ${p95.toFixed(1)} ms (100 runs at 256 KiB)`)
  expect(p95).toBeLessThanOrEqual(3000)
})

test('C16f · review shows the known charge and preserves local findings', async ({ page }) => {
  const actions: string[] = []
  await page.route('**/api/ai-report', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    actions.push(route.request().postDataJSON().action)
    return route.fulfill({ json: { network: 'test', state: 'REVIEW', cost: '0.00026' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await page.getByRole('button', { name: 'Check existing report' }).click()
  await expect(page.getByRole('heading', { name: 'Review required' })).toBeVisible()
  await expect(page.getByText('$0.00026', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Check report status' }).click()
  await expect.poll(() => actions).toEqual(['read', 'check'])
  await page.getByText('Back to results').click()
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
})

test('C16e · check resumes the reviewed invoice without offering another payment', async ({ page }) => {
  let recovered = false
  await page.route('**/api/ai-report', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    const { action } = route.request().postDataJSON()
    if (action === 'check') {
      recovered = true
      return route.fulfill({ json: { state: 'GENERATING', network: 'test' } })
    }
    expect(action).toBe('read')
    return route.fulfill({ json: recovered ? {
      state: 'COMPLETE', network: 'test', cost: '0.001',
      advice: [{ code: 'SECRET_PATTERN', priority: 'P0', impact: 'Secret exposure',
        fix: 'Redact the key', test: 'Recheck the log' }],
    } : { state: 'REVIEW', reason: 'report_recovery', network: 'test' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await page.getByRole('button', { name: 'Check existing report' }).click()
  await expect(page.getByText(/try another model without paying again/)).toBeVisible()
  await expect(page.getByRole('img', { name: 'Payment QR code for the AI report' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Try backup model' }).click()
  await expect(page.getByRole('heading', { name: 'Generating report' })).toBeVisible()
  await page.getByRole('button', { name: 'Check report status' }).click()
  await expect(page.getByRole('heading', { name: 'Overpay AI report' })).toBeVisible()
  await expect(page.getByText('$0.001', { exact: true })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await page.getByRole('button', { name: 'Check existing report' }).click()
  await expect(page.getByRole('heading', { name: 'Overpay AI report' })).toBeVisible()
})

test('C16e · failed invoice response can recover the same session by reading', async ({ page }) => {
  const actions: string[] = []
  await page.route('**/api/ai-report', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    const { action } = route.request().postDataJSON()
    actions.push(action)
    if (action === 'create') return route.abort()
    return route.fulfill({ json: { state: 'REVIEW', network: 'test', cost: '0.00026' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await page.getByRole('checkbox').check()
  await page.getByRole('button', { name: 'Get an optional AI report · 0.0005 TAZ' }).click()
  await expect(page.getByRole('heading', { name: 'Could not check the report service' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Get an optional AI report · 0.0005 TAZ' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Check report payment' }).click()
  await expect(page.getByRole('heading', { name: 'Review required' })).toBeVisible()
  await expect(page.getByText('$0.00026', { exact: true })).toBeVisible()
  expect(actions).toEqual(['create', 'read'])
})

test('C16e · same order refresh shows pending status and retries a failed check', async ({ page }) => {
  const actions: string[] = []
  let checks = 0
  await page.route('**/api/ai-report', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    const { action } = route.request().postDataJSON()
    actions.push(action)
    if (action === 'check' && ++checks === 2) return route.abort()
    if (checks >= 4) return route.fulfill({ json: { state: 'GENERATING', network: 'test' } })
    return route.fulfill({ json: {
      state: 'PENDING', network: 'test', address: zip321.test, expires: Date.now() + 120000,
      ...(checks === 3 ? { reason: 'confirming' } : {}),
    } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Critical Leak', exact: true }).click()
  const localFix = page.locator('details').filter({ has: page.locator('summary').filter({ hasText: 'Get a fix' }) })
  await localFix.locator('summary').click()
  await expect(localFix.getByRole('heading', { name: 'Fix request logging in Express' })).toBeVisible()
  await expect(localFix.getByRole('button', { name: /AI report/ })).toHaveCount(0)
  expect(actions).toEqual([])

  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  const quote = page.getByRole('button', { name: 'Get an optional AI report · 0.0005 TAZ' })
  const qr = page.getByRole('img', { name: 'Payment QR code for the AI report' })
  await expect(quote).toBeDisabled()
  await expect(page.getByText('AI report price · Testnet')).toBeVisible()
  await expect(qr).toHaveCount(0)
  await page.getByRole('checkbox').check()
  await quote.click()
  await expect(page.getByRole('heading', { name: 'Waiting for payment' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Pay for the AI report' })).toBeVisible()
  await expect(qr).toBeVisible()

  const sameOrder = page.getByRole('button', { name: 'Check report payment' })
  await sameOrder.click()
  await expect(page.getByText(/Last checked at/)).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Waiting for payment' })).toBeVisible()
  await sameOrder.click()
  await expect(page.getByRole('heading', { name: 'Could not check the report service' })).toBeVisible()
  await sameOrder.click()
  await expect(page.getByRole('heading', { name: 'Awaiting confirmation' })).toBeVisible()
  await sameOrder.click()
  await expect(page.getByRole('heading', { name: 'Generating report' })).toBeVisible()
  await expect(qr).toHaveCount(0)
  await expect(sameOrder).toHaveCount(0)
  await page.getByRole('button', { name: 'Check report status' }).click()
  await expect.poll(() => actions).toEqual(['create', 'check', 'check', 'check', 'check', 'read'])
})

test('C16e · provider delay keeps the report button stable during background refresh', async ({ page }) => {
  let release: () => void = () => {}
  const heldResponse = new Promise<void>(resolve => { release = resolve })
  const checks: string[] = []
  await page.clock.install()
  await page.route('**/api/ai-report', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    checks.push(route.request().postDataJSON().action)
    if (checks.length === 2) await heldResponse
    return route.fulfill({ json: checks.length < 3
      ? { state: 'RETRYABLE', reason: 'report_retry' }
      : { state: 'GENERATING', network: 'test' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await check(page, 0)
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await page.getByRole('button', { name: 'Check existing report' }).click()
  await expect(page.getByRole('heading', { name: 'Overpay response delayed' })).toBeVisible()
  const status = page.getByRole('button', { name: 'Check report status' })
  const bounds = await status.boundingBox()
  await page.clock.fastForward(20000)
  await expect.poll(() => checks).toEqual(['read', 'check'])
  try {
    await expect(status).toBeEnabled()
    expect(await status.boundingBox()).toEqual(bounds)
    await status.click()
    expect(checks).toEqual(['read', 'check'])
    await expect(status).toBeDisabled()
  } finally {
    release()
  }
  await expect(status).toBeEnabled()
  await page.clock.fastForward(20000)
  await expect(page.getByRole('heading', { name: 'Generating report' })).toBeVisible()
  expect(checks).toEqual(['read', 'check', 'check'])
})

test('FT01a/b · online local recheck and independent QR decode', async ({ page, context }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const outgoing: string[] = []
  context.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol !== 'https:' && url.protocol !== 'http:') return
    if (url.href === new URL('/guard.svg', page.url()).href && request.method() === 'GET') return
    outgoing.push(request.method())
  })

  const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const recipient = 't1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC'
  const uri = 'zcash:' + recipient + '?label=Alice%20Example&amount=00.02000000'
  const diagnostics = await input.inputValue()
  expect(diagnostics).toBe('')
  await check(page, 2)
  await page.getByText('Create redacted copy').click()
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await input.fill(uri)
  await page.getByRole('button', { name: 'Check copy' }).click()
  await expect(page.getByText(recipient, { exact: true })).toBeVisible()
  await expect(page.getByText('00.02000000 ZEC', { exact: true })).toBeVisible()
  const qr = page.getByAltText('QR code for the validated payment URI')
  await expect(qr).toHaveCount(0)
  await page.getByRole('button', { name: 'Create QR code locally' }).click()
  await expect(qr).toBeVisible()
  const { data, width, height } = await qr.evaluate(async (element: HTMLImageElement) => {
    await element.decode()
    const canvas = document.createElement('canvas')
    canvas.width = element.naturalWidth
    canvas.height = element.naturalHeight
    const context = canvas.getContext('2d')!
    context.drawImage(element, 0, 0)
    return { data: Array.from(context.getImageData(0, 0, canvas.width, canvas.height).data), width: canvas.width, height: canvas.height }
  })
  expect(jsQR(new Uint8ClampedArray(data), width, height)?.data).toBe(uri)
  expect(outgoing).toEqual([])
})

test('C01/C03 · opens public-format synthetic examples and follows the local actions', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByText('What the examples show and where they came from').click()
  await expect(page.getByRole('link', { name: 'ZGo integration report' })).toHaveAttribute('href', /53225\/25$/)
  await page.getByRole('button', { name: 'ZGo login QR' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(editor).toHaveValue(/zcash:undefined.*memo=\[REDACTED_ZEC_KEY\]/)
  await expect(page.getByText('INVALID_URI', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByRole('button', { name: 'Invoice database error' }).click()
  await expect(page.getByRole('heading', { name: 'Review the invoice database address before sharing' })).toBeVisible()
  await page.getByRole('button', { name: 'Review line 3', exact: true }).click()
  await expectVisibleEditorLine(page, 3)
  await page.getByRole('button', { name: 'Clear' }).click()
  await page.getByRole('button', { name: 'Walletd transaction scan' }).click()
  await expect(page.getByRole('heading', { name: 'Review the transaction ID before sharing' })).toBeVisible()
})

test('C01/C03 · source stays selected through redaction and can switch from a populated editor', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const group = page.getByRole('group', { name: 'Synthetic Testnet examples' })
  const checkout = group.getByRole('button', { name: 'Mixed checkout log' })
  const walletd = group.getByRole('button', { name: 'Mixed walletd log' })
  await checkout.click()
  await expect(checkout).toHaveAttribute('aria-pressed', 'true')
  await expect(walletd).toBeVisible()
  await expect(page.getByText('Showing the first 100 lines')).toBeVisible()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  await expect(checkout).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Fix amount on line 118' }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expectVisibleEditorLine(page, 118)
  await page.locator('summary').filter({ hasText: 'Duplicate amount' }).click()
  await page.getByRole('button', { name: 'Review line 118 in input' }).click()
  await expectVisibleEditorLine(page, 118)
  await expect(editor).not.toHaveValue(/DEMO_NOISY_CHECKOUT_VIEWING_KEY/)

  await walletd.click()
  await expect(walletd).toHaveAttribute('aria-pressed', 'true')
  await expect(checkout).toHaveAttribute('aria-pressed', 'false')
  await expect(editor).toHaveValue(/payment state unresolved/)
  await expect(page.getByRole('button', { name: 'Restore original' })).toHaveCount(0)
  await expect(page.getByRole('heading', { name: 'Review client network and block-range fields before sharing' })).toBeVisible()
  await expect(page.getByText('Review the transaction ID before sharing')).toBeVisible()
  await expect(page.getByText('Review gateway request IDs before sharing')).toBeVisible()
  await page.getByRole('button', { name: 'Clear', exact: true }).click()
  await expect(walletd).toHaveAttribute('aria-pressed', 'false')
  await expect(checkout).toBeVisible()
  await expect(editor).toHaveValue('')
})

test('C03/C08 · every finding jump reveals its row in a wrapped log', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const filler = 'INFO ' + 'wrapped checkout context '.repeat(12)
  const rows = [
    'INFO walletd scan start_height=3100000 end_height=3100010',
    ...Array<string>(25).fill(filler),
    'DEBUG CommitTransaction: ' + 'a'.repeat(64),
    ...Array<string>(25).fill(filler),
    'WARN gateway upstream HTTP 504 fly-request-id=DEMO_MIXED_FLY_504',
    ...Array<string>(15).fill(filler),
    'INFO checkout uri=zcash:' + zip321.test + '?amount=0.0005&amount=0.01',
    ...Array<string>(10).fill(filler),
  ]
  await page.getByRole('combobox', { name: 'Address network' }).selectOption('test')
  await editor.fill(rows.join('\n'))
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await page.getByRole('button', { name: 'Fix amount on line 69' }).click()
  await expectVisibleEditorLine(page, 69)

  for (const [finding, line] of [
    ['Review the transaction ID before sharing', 27],
    ['Review gateway request IDs before sharing', 53],
    ['Review client network and block-range fields before sharing', 1],
    ['Duplicate amount', 69],
  ] as const) {
    await page.locator('summary').filter({ hasText: finding }).click()
    await page.getByRole('button', { name: `Review line ${line} in input` }).click()
    await expectVisibleEditorLine(page, line)
  }
  await expect(editor).toHaveValue(rows.join('\n'))
})

test('C08 · standalone amount correction skips leading blank rows', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await editor.fill('\n'.repeat(30) + 'zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=0.02&amount=0.03')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await page.getByRole('button', { name: 'Fix payment amount' }).click()
  await expectVisibleEditorLine(page, 31)
})

test('C08 · a valid checkout link can hide a stale rendered QR', async ({ page, context }, info) => {
  const referenceFile = info.outputPath('order.uri')
  writeFileSync(referenceFile, orderB)
  await page.goto('/')
  const icon = new URL('/guard.svg', page.url()).href
  const requests: string[] = []
  page.on('request', (request) => {
    if (request.url().startsWith('http') && request.url() !== icon) requests.push(request.url())
  })
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Verify checkout QR' }).click()
  await page.getByRole('button', { name: 'Stale QR after order change' }).click()
  const qr = page.getByRole('img', { name: 'QR shown by checkout' })
  const check = page.getByRole('button', { name: 'Check displayed QR' })
  const result = page.getByRole('region', { name: 'Checkout QR result' })
  await expect(result.getByText('Different fields: amount, memo')).toBeVisible()
  const amounts = result.locator('dl dd')
  await expect(amounts).toHaveText(['0.22 TAZ', '0.15 TAZ'])
  await expect(amounts.last()).toBeVisible()
  await page.getByRole('button', { name: 'Replay from Order A' }).click()
  await expect(amounts).toHaveCount(0)
  await expect(result.getByRole('heading', { name: 'Pass. QR matches the order' })).toBeVisible()
  await page.getByRole('button', { name: 'Switch to Order B' }).click()
  const expected = await page.getByRole('textbox', { name: 'Expected order payment URI' }).inputValue()
  await page.getByText('Payment link shown by checkout').click()
  await expect(page.locator('code').filter({ hasText: expected })).toBeVisible()

  function gate(image: Buffer, exit: number, reason: string) {
    const run = spawnSync(process.execPath, ['scripts/checkout-qr.mjs', referenceFile], {
      input: image,
      encoding: 'utf8',
      env: { ...process.env, FORCE_COLOR: undefined },
    })
    expect(run.error).toBeUndefined()
    expect(run.status).toBe(exit)
    expect(run.stderr).toBe('')
    expect(run.stdout).not.toContain(expected)
    expect(JSON.parse(run.stdout)).toMatchObject({ reason })
  }

  const staleImage = await qr.screenshot()
  gate(staleImage, 1, 'ORDER_DIFFERS')
  await expect(result.getByRole('heading', { name: 'Stop. QR belongs to different payment terms' })).toBeVisible()
  await expect(result.getByText('Different fields: amount, memo')).toBeVisible()

  await expect(result.getByText(/Potential underpayment of 0.07 TAZ/)).toBeVisible()
  const generate = result.getByRole('button', { name: 'Generate corrected QR' })
  await expect(generate).toBeVisible()
  await expect(result.getByRole('link', { name: 'Download corrected QR' })).toHaveCount(0)
  await generate.click()
  await expect(result.getByRole('heading', { name: 'Pass. QR matches the order' })).toBeVisible()
  await expect(result.getByRole('link', { name: 'Download corrected QR' })).toBeVisible()
  gate(await qr.screenshot(), 0, 'ORDER_MATCHES')

  // Separate merchant renderer. The release gate reads orderB from disk.
  const merchant = await context.newPage()
  await merchant.setContent('<a>Pay order</a><img alt="Merchant payment QR" />')
  const merchantQr = merchant.getByRole('img', { name: 'Merchant payment QR' })
  const merchantLink = merchant.getByText('Pay order')
  const orderRecipient = orderA.split('?')[0]
  const updatedLink = orderRecipient + '?amount=0.22&memo=' + Buffer.from('ORDER-1042').toString('base64url')
  await merchantQr.evaluate((image, src) => { image.setAttribute('src', src) }, await QRCode.toDataURL(orderA))
  await merchantLink.evaluate((link, uri) => { link.setAttribute('href', uri) }, updatedLink)
  const linkOnly = spawnSync(process.execPath, [
    'scripts/privacy-ci.mjs', '--testnet', '--strict', '--require-uri', '--expect-uri=' + referenceFile,
  ], { input: (await merchantLink.getAttribute('href'))!, encoding: 'utf8' })
  expect(linkOnly.error).toBeUndefined()
  expect(linkOnly.status).toBe(0)
  const staleMerchantImage = await merchantQr.screenshot()
  gate(staleMerchantImage, 1, 'ORDER_DIFFERS')
  // Repair the merchant renderer by taking the current link as its input.
  await merchantQr.evaluate((image, src) => { image.setAttribute('src', src) },
    await QRCode.toDataURL((await merchantLink.getAttribute('href'))!))
  const fixedMerchantImage = await merchantQr.screenshot()
  gate(fixedMerchantImage, 0, 'ORDER_MATCHES')
  await merchant.close()

  await page.getByRole('button', { name: 'Use a screenshot' }).click()
  await page.getByRole('textbox', { name: 'Expected order payment URI' }).fill(expected)
  const upload = page.getByLabel('Checkout QR screenshot (PNG or JPEG)')
  await upload.setInputFiles({ name: 'merchant-stale.png', mimeType: 'image/png', buffer: staleMerchantImage })
  await check.click()
  await expect(result.getByText('Different fields: amount, memo')).toBeVisible()

  await upload.setInputFiles({ name: 'merchant-fixed.png', mimeType: 'image/png', buffer: fixedMerchantImage })
  await check.click()
  await expect(result.getByRole('heading', { name: 'Pass. QR matches the order' })).toBeVisible()

  const unreadable = await page.getByRole('heading', { name: 'Checkout QR', exact: true }).screenshot()
  gate(unreadable, 2, 'UNREADABLE_QR')
  await upload.setInputFiles({ name: 'unreadable.png', mimeType: 'image/png', buffer: unreadable })
  await check.click()
  await expect(result.getByRole('heading', { name: 'Unknown. QR could not be read' })).toBeVisible()
  expect(requests).toEqual([])
})

test('C01/C08 · QR presets and structured log handoff work offline', async ({ page, context }) => {
  await page.goto('/')
  await context.setOffline(true)
  const outgoing: string[] = []
  page.on('request', request => {
    if (request.url().startsWith('http') && !request.url().endsWith('/guard.svg')) outgoing.push(request.url())
  })
  await page.getByRole('button', { name: 'Verify checkout QR', exact: true }).click()
  const result = page.getByRole('region', { name: 'Checkout QR result' })
  const check = page.getByRole('button', { name: 'Check displayed QR' })
  const cases = [
    ['transparent', 'Transparent recipients cannot receive a memo'],
    ['oversized', 'Memo exceeds 512 bytes'],
    ['recipient', 'Different fields: recipient, network'],
    ['dense', 'Scan risk.'],
    ['padded', 'Memo must use unpadded Base64URL'],
  ] as const
  const buttonOffset = () => check.evaluate(button =>
    button.getBoundingClientRect().top - button.closest('section')!.getBoundingClientRect().top)
  let initialOffset: number | undefined
  for (const [preset, expected] of cases) {
    await page.getByRole('button', { name: checkoutPresets[preset].label }).click()
    await expect(result.locator('p').filter({ hasText: expected })).toBeVisible()
    if (preset === 'dense') {
      await expect(result.getByRole('heading', { name: 'Pass. QR matches the order' })).toBeVisible()
      await expect(result.getByRole('button', { name: 'Generate corrected QR' })).toHaveCount(0)
    }
    await expect(page.getByRole('button', { name: checkoutPresets[preset].label })).toHaveAttribute('aria-pressed', 'true')
    const offset = await buttonOffset()
    initialOffset ??= offset
    expect(offset).toBeCloseTo(initialOffset)
  }
  const png = await page.getByRole('img', { name: 'QR shown by checkout' }).screenshot()
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Checkout QR incident', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  const logged = page.getByRole('region', { name: 'Checkout terms from log' })
  await expect(logged.getByText(/Potential underpayment of 0.07 TAZ/)).toBeVisible()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  await expect(page.getByRole('textbox', { name: 'Log, address, or payment URI' })).toHaveValue(/\[REDACTED_ZEC_KEY\]/)
  await expect(logged.getByRole('link', { name: 'Download redacted log' })).toBeVisible()
  await logged.getByRole('button', { name: 'Send expected URI to Verify checkout QR' }).click()
  await expect(page.getByRole('textbox', { name: 'Expected order payment URI' })).toHaveValue(orderB)
  const presets = page.getByRole('group', { name: 'Synthetic Testnet checkout examples' })
  await expect(presets).toBeFocused()
  await expect(presets.getByRole('button')).toHaveCount(Object.keys(checkoutPresets).length)
  await expect(presets.getByRole('button', { name: 'Stale QR after order change' })).toBeVisible()
  await page.getByLabel('Checkout QR screenshot (PNG or JPEG)').setInputFiles({ name: 'logged.png', mimeType: 'image/png', buffer: png })
  await check.click()
  await expect(result.locator('p').filter({ hasText: /Memo must use unpadded Base64URL/ })).toBeVisible()
  await expect(result.getByText(/Potential underpayment of 0.07 TAZ/)).toBeVisible()
  expect(outgoing).toEqual([])
})

test('C08 · dense checkout QR browser p95', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Verify checkout QR', exact: true }).click()
  await page.getByRole('button', { name: 'Dense Unified Address QR' }).click()
  const check = page.getByRole('button', { name: 'Check displayed QR' })
  const durations: number[] = []
  for (let i = 0; i < 20; i++) {
    await check.click()
    const metric = await page.getByText(/Local check took \d+ ms/).textContent()
    const duration = Number(metric?.match(/took (\d+) ms/)?.[1])
    expect(Number.isFinite(duration)).toBe(true)
    durations.push(duration)
  }
  const p95 = durations.sort((a, b) => a - b)[18]
  console.log(`Checkout QR p95 ${test.info().project.name}: ${p95} ms (20 dense synthetic QR checks)`)
  expect(p95).toBeLessThanOrEqual(3000)
})

test('C08/C09/C12 · record a Testnet wallet import for one request', async ({ page }) => {
  const requests: string[] = []
  page.on('request', request => {
    if (new URL(request.url()).pathname.startsWith('/api/')) requests.push(request.url())
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const request = 'zcash:textest1s2rt77ggv6q989lr49rkgzmh5slsksa90ej7wz?amount=0.0005&memo=SGk'
  await page.getByRole('combobox', { name: 'Address network' }).selectOption({ label: 'Testnet' })
  await input.fill(request)
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await page.getByText('Wallet import coverage').click()
  await expect(page.getByText('Requirements · ZIP-321 · TEX · transparent inputs (ZIP-320) · memo')).toBeVisible()
  const empty = page.getByText('No recorded wallet imports for this request.')
  await expect(empty).toBeVisible()
  const record = page.getByRole('button', { name: 'Record a wallet import' })
  const name = page.getByLabel('Wallet name')
  await record.click()
  await expect(page.getByText(/Open this request on Testnet.*Stop before signing/)).toBeVisible()
  await name.fill('Discarded wallet')
  await page.getByRole('button', { name: 'Cancel', exact: true }).click()
  await expect(empty).toBeVisible()
  await record.click()
  await expect(name).toHaveValue('')
  await name.fill('Synthetic wallet')
  await page.getByLabel('Wallet version').fill('1.2.3')
  await page.getByLabel('Platform', { exact: true }).fill('Linux')
  await page.getByLabel('Import method').selectOption('QR scan')
  await page.getByLabel('Observed result').selectOption('Fields differ')
  await page.getByRole('button', { name: 'Save for this check' }).click()
  await expect(page.getByRole('row', { name: /Synthetic wallet/ })).toContainText(
    'Your test · 1.2.3 · Linux · QR scan · Fields differ',
  )
  await expect(name).toBeHidden()
  await expect(input).toHaveValue(request)
  expect(requests).toEqual([])
})

test('C01/C03/C07/C15 · download, inspect risks and compare independently verified servers', async ({ page }) => {
  const requests: string[] = []
  await page.route('**/api/**', async route => {
    const request = route.request()
    requests.push(request.method() + ' ' + new URL(request.url()).search)
    const alternate = request.url().includes('fastz')
    await route.fulfill({ json: alternate
      ? { source: 'testnet.fastz.cash', latency: 175, rpcMs: 120, height: 4726100, branch: '42e13092', lag: 0 }
      : { source: 'testnet.zec.rocks', latency: 40, rpcMs: 20, height: 4726100, branch: '42e13092', code: 'INSUFFICIENT_DATA', evidence: 'REFERENCES_NOT_CONFIGURED' } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Critical Leak' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  await expect(page.getByText('Privacy Leak Score · 100/100')).toBeHidden()
  const protectedPreview = page.getByLabel('Protected preview')
  const originalPreview = await protectedPreview.innerText()
  await page.locator('summary').filter({ hasText: 'Get a fix' }).click()
  await expect(page.getByRole('heading', { name: 'Fix request logging in Express' })).toBeVisible()
  await expect(page.getByText(/logger.info.*statusCode/)).toBeVisible()
  await expect(protectedPreview).toHaveText(originalPreview, { useInnerText: true })
  expect(requests).toEqual([])
  await page.locator('summary').filter({ hasText: 'Export a support log' }).click()
  await page.getByText('Preview sanitized log').click()
  const download = page.waitForEvent('download')
  await page.getByText('Download sanitized log').click()
  const stream = await (await download).createReadStream()
  let content = ''
  for await (const chunk of stream) content += chunk.toString()
  expect(content).toContain('[REDACTED_UFVK_1]')
  expect(content).not.toMatch(/buyer|synthetic|checkout/)
  await page.getByText('Compatibility Fail', { exact: true }).first().click()
  await page.getByText('Why this was flagged', { exact: true }).click()
  await expect(page.getByText('Privacy Leak Score · 45/100')).toBeVisible()
  await page.locator('summary').filter({ hasText: 'Get a fix' }).click()
  await expect(page.getByText(/params.set/)).toBeVisible()
  await page.getByText('Wallet import coverage').click()
  await page.getByRole('button', { name: 'Record a wallet import' }).click()
  await page.getByLabel('Wallet name').fill('Unstoppable')
  await page.getByLabel('Wallet version').fill('test-build')
  await page.getByLabel('Platform', { exact: true }).fill('test-platform')
  await page.getByLabel('Observed result').selectOption('Import rejected')
  await page.getByRole('button', { name: 'Save for this check' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Unstoppable' })).toContainText('Your test · test-build · test-platform · Payment link · Import rejected')
  await page.getByRole('button', { name: 'Metadata Correlation' }).click()
  await page.getByText('Why this was flagged', { exact: true }).click()
  await expect(page.getByText(/Same client.*2500 ms/)).toBeVisible()
  await page.getByText('Compare servers for line 4').click()
  expect(requests).toEqual([])
  await page.getByText('Compare public servers').click()
  await expect(page.getByText('Fastest verified response · testnet.fastz.cash · height 4726100 · 120 ms')).toBeVisible()
  const primary = page.getByRole('row').filter({ hasText: 'testnet.zec.rocks:443' })
  await expect(primary).toContainText('4726100')
  await expect(primary).toContainText('42e13092')
  await expect(primary).toContainText('Two distinct reference servers must be configured.')
  await expect(primary).not.toContainText(/UNKNOWN|—/)
  expect(requests.sort()).toEqual(['GET ?network=test&serverId=fastz', 'GET ?network=test&serverId=zecrocks'])
})

test('switching log examples keeps the picker in place and preserves focus', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const group = page.getByRole('group', { name: 'Synthetic Testnet examples' })
  const critical = group.getByRole('button', { name: 'Critical Leak', exact: true })
  const metadata = group.getByRole('button', { name: 'Metadata Correlation', exact: true })
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
  await group.evaluate(element => element.scrollIntoView({ block: 'start' }))
  const picker = group.locator('div').first()
  expect(await picker.evaluate(element => element.scrollWidth)).toBe(await picker.evaluate(element => element.clientWidth))
  const before = await group.evaluate(element => element.getBoundingClientRect().top)
  await critical.click()
  await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
  await expect(page.getByText('Privacy Leak Score · 100/100')).toBeHidden()
  await expect(critical).toBeFocused()
  await metadata.click()
  await expect(page.getByText('Privacy Leak Score · 25/100')).toBeHidden()
  await expect(page.getByText('Why this was flagged', { exact: true })).toBeVisible()
  await expect(metadata).toBeFocused()
  const after = await group.evaluate(element => element.getBoundingClientRect().top)
  expect(Math.abs(after - before)).toBeLessThanOrEqual(2)
  await page.getByRole('button', { name: 'Check next log' }).click()
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(editor).toBeFocused()
  await expect(editor).toHaveValue('')
  await editor.fill('INFO next log ready')
  await editor.press('Control+Enter')
  await expect(page.getByRole('heading', { name: 'Checks passed' })).toBeVisible()
})

test('C01 · structured secrets are masked locally and the payment defect survives', async ({ page, context }) => {
  await page.goto('/', { waitUntil: 'networkidle' })
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const requests: string[] = []
  context.on('request', (request) => {
    if (/^https?:/.test(request.url()) && new URL(request.url()).pathname !== '/guard.svg') {
      requests.push(request.method())
    }
  })
  const editor = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  const uri = 'zcash:' + zip321.test + '?amount=0.0005&amount=0.01'
  const record = {
    words: [...Array<string>(11).fill('abandon'), 'about'],
    headersDistinct: { authorization: ['Bearer TEST_ONLY_TOKEN'] },
    status: 401,
  }
  const har = '{"headers":[{"name":"Authorization","value":"Bearer SYNTHETIC_HAR_ONLY"}]}'
  const escaped = '{"Authorization":"Bearer SYNTHETIC\\/JSON_ONLY"}'
  const redacted = '[REDACTED_ZEC_KEY]'
  const check = page.getByRole('button', { name: /^Check(?: again| copy)?$/ })
  const redact = page.getByRole('button', { name: 'Create redacted copy' })
  const blocked = page.getByRole('heading', { name: 'Stop. Keep this log private' })
  for (const [input, credential] of [
    [har, 'SYNTHETIC_HAR_ONLY'],
    [escaped, 'SYNTHETIC\\/JSON_ONLY'],
  ]) {
    await editor.fill(input)
    await check.click()
    await expect(blocked).toBeVisible()
    await redact.click()
    await expect(editor).toHaveValue(input.replace(credential, redacted))
    await expect(page.getByRole('heading', { name: 'Checks passed' })).toBeVisible()
    await check.click()
    await expect(page.getByRole('heading', { name: 'Checks passed' })).toBeVisible()
  }
  await editor.fill([JSON.stringify(record), har, escaped, uri].join('\n'))
  await check.click()
  await expect(blocked).toBeVisible()
  await redact.click()
  await expect(editor).toHaveValue(JSON.stringify({
    ...record,
    words: [redacted],
    headersDistinct: { authorization: ['Bearer ' + redacted] },
  }) + '\n' + har.replace('SYNTHETIC_HAR_ONLY', redacted) + '\n' +
    escaped.replace('SYNTHETIC\\/JSON_ONLY', redacted) + '\n' + uri)
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  expect(requests).toEqual([])
})

test('C08 · mobile checkout exposes the first action and focuses the completed verdict', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'Runs at mobile viewport widths')
  for (const width of [320, 375, 430, 768]) {
    await page.setViewportSize({ width, height: 815 })
    await page.goto('/')
    await expect(page.getByRole('button', { name: 'Verify checkout QR', pressed: true })).toBeVisible()
    const sample = page.getByRole('button', { name: 'Stale QR after order change' })
    await expect(sample).toBeInViewport({ ratio: 1 })
    if (width <= 540) expect((await sample.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    await sample.click()
    const blocked = page.getByRole('heading', { name: 'Stop. QR belongs to different payment terms' })
    await expect(blocked).toBeFocused()
    await expect(blocked).toBeInViewport({ ratio: 1 })
    const result = page.getByRole('region', { name: 'Checkout QR result' })
    const repair = result.getByRole('button', { name: 'Generate corrected QR' })
    await expect(repair).toBeInViewport({ ratio: 1 })
    await result.getByText('Compare payment fields').click()
    await expect(result.getByText('Different fields: amount, memo')).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await result.getByText('Compare payment fields').click()
    await repair.focus()
    await repair.press('Enter')
    const passed = page.getByRole('heading', { name: 'Pass. QR matches the order' })
    await expect(passed).toBeFocused()
    await expect(passed).toBeInViewport({ ratio: 1 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)

    const modes = page.getByRole('navigation', { name: 'Preflight checks' })
    for (const button of await modes.getByRole('button').all()) {
      expect((await button.boundingBox())?.height).toBeGreaterThanOrEqual(44)
    }
    await modes.getByRole('button', { name: 'Payment and log' }).click()
    await expect(modes.getByRole('button', { name: 'Payment and log', pressed: true })).toBeVisible()
    await page.getByRole('button', { name: 'Checkout bug' }).click()
    await expect(page.getByRole('heading', { name: 'Stop. Keep this log private' })).toBeVisible()
    await page.getByRole('button', { name: 'Create redacted copy' }).click()
    await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.getByRole('button', { name: 'Check payment link separately' }).click()
    const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
    const corrected = 'zcash:' + zip321.test + '?amount=0.0005'
    await expect(input).toHaveValue(corrected + '&amount=0.01')
    await input.fill(corrected)
    await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
    await expect(page.getByRole('heading', { name: /Payment link passed/ })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
  }
})

test('C01/C08 · download a public reproducer and run its regression without a facilitator', async ({ page, context }) => {
  await page.goto('/')
  await context.setOffline(true)
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  await page.getByRole('button', { name: 'Checkout bug' }).click()
  await page.getByRole('button', { name: 'Create redacted copy' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await page.locator('summary').filter({ hasText: 'Export a support log' }).click()
  const getDownload = async (name: string) => {
    const pending = page.waitForEvent('download')
    await page.getByRole('button', { name, exact: true }).click()
    const path = await (await pending).path()
    expect(path).toBeTruthy()
    return readFileSync(path!, 'utf8')
  }
  const sample = await getDownload('Download synthetic reproducer')
  const fixed = 'zcash:' + zip321.test + '?amount=0.0005'
  const broken = fixed + '&amount=0.01'
  expect(sample).toBe('WARN checkout rejected a duplicate amount\n' + broken + '\n')
  const script = await getDownload('Download regression script')
  const run = spawnSync('bash', ['-s'], { input: script, encoding: 'utf8' })
  expect(run.status, run.stderr).toBe(0)
  expect(run.stdout).toContain('Duplicate amount: BLOCK (exit 1) / INVALID_URI')
  expect(run.stdout).toContain('Wrong order amount: BLOCK (exit 1)')
  expect(run.stdout).toContain('Single amount: PASS (exit 0)')
  await page.getByRole('button', { name: 'Check payment link separately' }).click()
  const input = page.getByRole('textbox', { name: 'Log, address, or payment URI' })
  await expect(input).toHaveValue(broken)
  await input.press('Control+End')
  for (const _ of '&amount=0.01') await input.press('Backspace')
  await expect(input).toHaveValue(fixed)
  await page.getByRole('button', { name: 'Check payment link', exact: true }).click()
  await expect(page.getByRole('heading', { name: /Payment link passed/ })).toBeVisible()
})

test('EN / RU / KZ preserve checkout and log state without horizontal overflow', async ({ page }) => {
  const requests: string[] = []
  await page.route('**/api/**', async (route) => {
    requests.push(route.request().method())
    await route.fulfill({ json: { network: 'test' } })
  })
  await page.goto('/')
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('button', { name: 'Stale QR after order change' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. QR belongs to different payment terms' })).toBeVisible()
  const reference = await page.getByRole('textbox', { name: 'Expected order payment URI' }).inputValue()
  const language = page.getByRole('group', { name: /Language|Язык|Тіл/ })
  const activeLanguage = language.getByRole('button', { pressed: true })
  await expect(activeLanguage).toHaveAccessibleName('English')
  const languageButtons = await language.getByRole('button').evaluateAll((buttons) =>
    buttons.map((button) => button.getBoundingClientRect().top))
  expect(languageButtons).toHaveLength(3)
  expect(new Set(languageButtons).size).toBe(1)
  for (const [locale, name, button, verdict, editor] of [
    ['ru', 'Русский', 'Платёж и журнал', 'Стоп. Условия оплаты в QR-коде отличаются', 'Платёжный URI ожидаемого заказа'],
    ['kk', 'Қазақша', 'Төлем және журнал', 'Тоқтаңыз. QR-кодтағы төлем шарттары өзгеше', 'Күтілетін тапсырыстың төлем URI мекенжайы'],
  ]) {
    await language.getByRole('button', { name, exact: true }).click()
    await expect(activeLanguage).toHaveAccessibleName(name)
    await expect(activeLanguage).toHaveCSS('background-color', 'rgb(255, 202, 66)')
    await expect(page.locator('html')).toHaveAttribute('lang', locale)
    await expect(page.getByRole('heading', { name: verdict })).toBeVisible()
    await expect(page.getByRole('textbox', { name: editor })).toHaveValue(reference)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width)
    await expect(page.getByRole('button', { name: button, exact: true })).toBeVisible()
  }
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('lang', 'kk')
  await page.getByRole('button', { name: 'Төлем және журнал', exact: true }).click()
  await page.getByRole('button', { name: 'Төлемді рәсімдеу қатесі' }).click()
  await expect(page.getByRole('heading', { name: 'Тоқтаңыз. Бұл журналды жарияламаңыз' })).toBeVisible()
  await page.getByRole('button', { name: 'Деректері жасырылған көшірме жасау' }).click()
  await expect(page.getByRole('heading', { name: 'Тоқтаңыз. Сома екі рет көрсетілген' })).toBeVisible()
  await language.getByRole('button', { name: 'English' }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  expect(requests).toEqual([])

  await language.getByRole('button', { name: 'Русский' }).click()
  await page.getByRole('button', { name: /Проверить сеть/ }).click()
  await expect(page.getByRole('heading', { name: 'Проверить сервер Zcash' })).toBeVisible()
  expect(requests).toEqual([])
  await page.getByRole('button', { name: 'Мой отчёт Overpay' }).click()
  await expect(page.getByRole('heading', { name: 'Дополнительный ИИ-отчёт' })).toBeVisible()
  await expect(page.getByRole('checkbox', { name: /Я согласен на отправку/ })).toBeVisible()
  expect(requests).toEqual(['GET'])
})

test('locale changes keep the header, tabs, and first form controls in place', async ({ page }, info) => {
  const widths = info.project.name === 'mobile' ? [320, 375, 560, 768] : [1024, 1280, 1440]
  const language = page.getByRole('group', { name: /Language|Язык|Тіл/ })
  const tabs = page.getByRole('navigation')
  const checkoutLabels = /Expected order payment URI|Платёжный URI ожидаемого заказа|Күтілетін тапсырыстың төлем URI мекенжайы/
  const logLabels = /Log, address, or payment URI|Журнал, адрес или платёжный URI|Журнал, мекенжай немесе төлем URI мекенжайы/
  const getLayout = async (checkout: boolean) => {
    const anchors = [
      page.getByRole('banner'), language, page.getByRole('heading', { level: 1 }),
      tabs.getByRole('button').first(), tabs.getByRole('button').last(),
      page.getByRole('heading', { level: 2 }).first(),
      page.getByRole('textbox', { name: checkout ? checkoutLabels : logLabels }),
    ]
    return Promise.all(anchors.map((anchor) => anchor.boundingBox()))
  }
  await page.goto('/')
  for (const width of widths) {
    await page.setViewportSize({ width, height: info.project.name === 'mobile' ? 815 : 945 })
    for (const checkout of [true, false]) {
      const tab = checkout ? tabs.getByRole('button').first() : tabs.getByRole('button').last()
      await tab.click()
      const english = language.getByRole('button', { name: 'English', exact: true })
      await english.click()
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      const baseline = await getLayout(checkout)
      expect(baseline.every((box) => box !== null)).toBe(true)
      for (const name of ['Русский', 'Қазақша', 'English']) {
        const button = language.getByRole('button', { name, exact: true })
        await button.focus()
        const scrollBefore = await page.evaluate(() => window.scrollY)
        await page.keyboard.press('Enter')
        await expect(button).toHaveAttribute('aria-pressed', 'true')
        await expect(button).toBeFocused()
        expect(await page.evaluate(() => window.scrollY)).toBe(scrollBefore)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        expect(await getLayout(checkout), `${width}px · ${checkout ? 'checkout' : 'log'} · ${name}`).toEqual(baseline)
      }
    }
  }
})

test('localized example disclosure keeps one readable label and aligned source rows', async ({ page }, info) => {
  const widths = info.project.name === 'mobile' ? [320, 375, 560] : [1024, 1440]
  const locales = [
    ['English', 'What the examples show and where they came from', 'Checkout bug', 'Stop. Keep this log private', 'Clear'],
    ['Русский', 'Что показывают примеры и откуда они взяты', 'Ошибка оформления платежа', 'Стоп. Не публикуйте этот журнал', 'Очистить'],
    ['Қазақша', 'Мысалдар нені көрсетеді және қайдан алынған', 'Төлемді рәсімдеу қатесі', 'Тоқтаңыз. Бұл журналды жарияламаңыз', 'Тазарту'],
  ] as const
  await page.goto('/')
  const language = page.getByRole('group', { name: /Language|Язык|Тіл/ })
  await page.getByRole('navigation').getByRole('button', { name: 'Payment and log' }).click()
  const picker = page.getByRole('group', { name: /Synthetic Testnet examples|Синтетические примеры Testnet|Testnet синтетикалық мысалдары/ })
  const disclosure = picker.locator('details')
  const summary = disclosure.locator('summary')
  const rows = disclosure.getByRole('listitem')
  const descriptionGeometry = () => rows.evaluateAll(items => items.map(item => {
    const { x, y, width, height } = item.getBoundingClientRect()
    return { x, y: y - item.closest('details')!.getBoundingClientRect().y, width, height }
  }))
  const assertTextFits = async () => {
    const clipped = await disclosure.evaluate(details => {
      const bounds = details.getBoundingClientRect()
      const walker = document.createTreeWalker(details, NodeFilter.SHOW_TEXT)
      while (walker.nextNode()) {
        const node = walker.currentNode
        if (!node.textContent?.trim() || getComputedStyle(node.parentElement!).visibility === 'hidden') continue
        const range = document.createRange()
        range.selectNodeContents(node)
        for (const rect of range.getClientRects()) {
          if (rect.width && (rect.left < bounds.left - 1 || rect.right > bounds.right + 1))
            return node.textContent.trim()
        }
      }
      return null
    })
    expect(clipped).toBeNull()
  }

  for (const width of widths) {
    await page.setViewportSize({ width, height: info.project.name === 'mobile' ? 815 : 945 })
    await language.getByRole('button', { name: 'English', exact: true }).click()
    await summary.click()
    await expect(disclosure).toHaveAttribute('open', '')
    const baseline = await descriptionGeometry()
    expect(baseline.length).toBeGreaterThan(1)
    await expect(rows.first()).toHaveCSS('list-style-position', 'outside')
    await expect(rows.first().locator(':scope > span')).toHaveCSS('vertical-align', 'top')

    for (const [name, label, example] of [locales[1], locales[2], locales[0]]) {
      await language.getByRole('button', { name, exact: true }).click()
      await expect(summary).toHaveAccessibleName(label)
      await expect(disclosure).toHaveAttribute('open', '')
      await expect(disclosure.getByRole('link')).toHaveCount(baseline.length)
      await expect(rows.filter({ hasText: example })).toBeVisible()
      await assertTextFits()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
      expect(await descriptionGeometry(), `${width}px · ${name}`).toEqual(baseline)
      await summary.click()
      await expect(disclosure).not.toHaveAttribute('open', '')
      await summary.click()
      await expect(disclosure).toHaveAttribute('open', '')
    }
    await summary.click()
  }

  for (const [name, , example, verdict, clear] of locales) {
    await language.getByRole('button', { name, exact: true }).click()
    const choice = picker.getByRole('button', { name: example, exact: true })
    await choice.click()
    await expect(choice).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('heading', { name: verdict })).toBeVisible()
    await page.getByRole('button', { name: clear, exact: true }).click()
    await expect(choice).toHaveAttribute('aria-pressed', 'false')
  }
})

test('C16 · Critical Leak shows the recorded Testnet report with purchases disabled', async ({ page }) => {
  const posts: string[] = []
  await page.route('**/api/ai-report', route => {
    if (route.request().method() === 'POST') posts.push(route.request().method())
    return route.fulfill({ json: { network: null } })
  })
  await page.goto('/')
  await page.getByRole('button', { name: 'Payment and log', exact: true }).click()
  const critical = page.getByRole('button', { name: 'Critical Leak', exact: true })
  await expect(critical).toHaveAccessibleDescription('Critical Leak includes a recorded Overpay AI response.')
  await critical.click()
  await page.getByRole('button', { name: 'Get an optional AI report', exact: true }).click()
  await expect(page.getByText('Overpay models can be busy. Your report may take longer to generate.')).toBeVisible()
  await expect(page.getByLabel('Open saved report JSON')).toHaveCount(0)
  await page.getByText('View example AI report', { exact: true }).click()
  await expect(page.getByText(/Recorded Overpay response.*Testnet/)).toBeVisible()
  await expect(page.getByText(/P0 · A committed secret/)).toBeVisible()
  await expect(page.getByText('$0.000222', { exact: true })).toBeVisible()
  expect(posts).toEqual([])
})
