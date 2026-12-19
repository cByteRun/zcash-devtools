import { examples } from './fixtures/examples'
import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
async function check(page: Page, i: number) {
  await page.locator('textarea').fill(examples[i][1])
  await page.getByRole('button', { name: 'Check', exact: true }).click()
}
test('C01 · offline redaction, rerun, and correction', async ({ page, context }) => {
  await page.goto('/')
  const icon = new URL('/guard.svg', page.url()).href
  const sent: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('http') && !(req.url() === icon && req.method() === 'GET')) sent.push(req.url())
  })
  await context.setOffline(true)
  await check(page, 2)
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
  await page.getByText('Create redacted copy').click()
  await expect(page.getByText('Key redacted in the copy')).toBeVisible()
  const field = page.locator('textarea')
  expect(await field.inputValue()).not.toContain('DEMO_NOT')
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
  await field.fill('zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=0.02')
  await page.getByRole('button', { name: 'Check copy' }).click()
  await expect(page.getByText('Checks passed')).toBeVisible()
  await page.getByText('Create QR code locally').click()
  await expect(page.getByAltText('QR code for the validated payment URI')).toBeVisible()
  await context.setOffline(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(sent).toEqual([])
})
test('C15 · network timeout preserves the leak finding', async ({ page }) => {
  await page.route('**/api/network**', (route) =>
    route.fulfill({ json: { source: 'zec.rocks', latency: 3000, code: 'RPC_TIMEOUT' } }),
  )
  await page.goto('/')
  await check(page, 0)
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
  await page.getByText('Check network').click()
  await page.getByText('Allow server check').click()
  await expect(page.getByText('Server timed out')).toBeVisible()
  await page.getByText('Back to results').click()
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
})
test('C16a · only consented codes', async ({ page }) => {
  let body: Record<string, unknown> | undefined
  await page.route('**/api/ai-report', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    body = route.request().postDataJSON()
    return route.fulfill({ json: { state: 'UNAVAILABLE' } })
  })
  await page.goto('/')
  await check(page, 0)
  await page.getByText('Overpay AI analysis').click()
  expect(body).toBeUndefined()
  await page.getByRole('checkbox').check()
  await page.getByText('Show invoice · Testnet').click()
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
  await check(page, 1)
  await expect(page.getByRole('heading', { name: 'Stop. Duplicate amount' })).toBeVisible()
})

test('C08 · orphan indexed amount blocks the URI and QR', async ({ page }) => {
  await page.goto('/')
  await page.locator('textarea').fill('zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount.1=1')
  await page.getByRole('button', { name: 'Check', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Stop. Recipient address missing' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Create QR code locally' })).toHaveCount(0)
})

test('M00 · maximum input browser p95', async ({ page }) => {
  test.setTimeout(120_000)
  await page.goto('/')
  const input = page.locator('textarea')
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
  await check(page, 0)
  await page.getByText('Overpay AI analysis').click()
  await page.getByRole('button', { name: 'Check existing order' }).click()
  await expect(page.getByRole('heading', { name: 'Review required' })).toBeVisible()
  await expect(page.getByText('$0.00026', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Check the same order' }).click()
  await expect.poll(() => actions).toEqual(['read', 'read'])
  await page.getByText('Back to results').click()
  await expect(page.getByText('Stop. Keep this log private')).toBeVisible()
})
