import { examples } from './fixtures/examples'
import { test, expect, type Page } from '@playwright/test'
import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'
async function check(page: Page, i: number) {
  await page.locator('textarea').fill(examples[i][1])
  await page.getByRole('button', { name: 'Проверить', exact: true }).click()
}
test('C01 · автономная маска, повтор и исправление', async ({ page, context }) => {
  await page.goto('/')
  const icon = new URL('/guard.svg', page.url()).href
  const sent: string[] = []
  page.on('request', (req) => {
    if (req.url().startsWith('http') && !(req.url() === icon && req.method() === 'GET')) sent.push(req.url())
  })
  await context.setOffline(true)
  await check(page, 2)
  await expect(page.getByText('Стоп. Не публикуйте лог')).toBeVisible()
  await page.getByText('Создать копию с маской').click()
  await expect(page.getByText('Ключ скрыт в копии')).toBeVisible()
  const field = page.locator('textarea')
  expect(await field.inputValue()).not.toContain('DEMO_NOT')
  await expect(page.getByRole('heading', { name: 'Стоп. Сумма указана дважды' })).toBeVisible()
  await field.fill('zcash:t1VmmGiyjVNeCjxDZzg7vZmd99WyzVby9yC?amount=0.02')
  await page.getByRole('button', { name: 'Проверить копию' }).click()
  await expect(page.getByText('Проверки пройдены')).toBeVisible()
  await page.getByText('Создать QR локально').click()
  await expect(page.getByAltText('QR проверенной платёжной ссылки')).toBeVisible()
  await context.setOffline(false)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  expect(sent).toEqual([])
})
test('C15 · тайм-аут не скрывает утечку', async ({ page }) => {
  await page.route('**/api/network**', (route) =>
    route.fulfill({ json: { source: 'zec.rocks', latency: 3000, code: 'RPC_TIMEOUT' } }),
  )
  await page.goto('/')
  await check(page, 0)
  await expect(page.getByText('Стоп. Не публикуйте лог')).toBeVisible()
  await page.getByText('Проверить сеть').click()
  await page.getByText('Разрешить проверку сервера').click()
  await expect(page.getByText('Сервер не ответил вовремя')).toBeVisible()
  await page.getByText('К результату').click()
  await expect(page.getByText('Стоп. Не публикуйте лог')).toBeVisible()
})
test('C16a · только согласованные коды', async ({ page }) => {
  let body: Record<string, unknown> | undefined
  await page.route('**/api/ai-report', (route) => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { network: 'test' } })
    body = route.request().postDataJSON()
    return route.fulfill({ json: { state: 'UNAVAILABLE' } })
  })
  await page.goto('/')
  await check(page, 0)
  await page.getByText('Разбор от Overpay AI').click()
  expect(body).toBeUndefined()
  await page.getByRole('checkbox').check()
  await page.getByText('Показать счёт · Testnet').click()
  await expect(page.getByText(/Покупка отключена/)).toBeVisible()
  expect(body).toEqual({
    action: 'create',
    version: 'v1',
    network: 'test',
    consent: true,
    flags: [{ code: 'SECRET_PATTERN', priority: 'P0' }],
  })
})
test('Сборка для открытия с диска', async ({ page }) => {
  await page.goto(pathToFileURL(resolve('DevGuard.html')).href)
  await check(page, 1)
  await expect(page.getByRole('heading', { name: 'Стоп. Сумма указана дважды' })).toBeVisible()
})
