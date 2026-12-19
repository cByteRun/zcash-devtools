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
