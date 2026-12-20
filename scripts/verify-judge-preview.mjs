const [address] = process.argv.slice(2)
if (!address || process.argv.length !== 3) throw Error('Provide the judge preview origin')
const url = new URL(address)
const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname)
if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
    url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
  throw Error('Use an HTTPS origin or an HTTP loopback origin')
}

const options = { redirect: 'manual', credentials: 'omit' }
const report = new URL('/api/ai-report', url)
const [page, availability, denied] = await Promise.all([
  fetch(url, { ...options, signal: AbortSignal.timeout(10000) }),
  fetch(report, { ...options, signal: AbortSignal.timeout(10000) }),
  fetch(report, {
    ...options,
    signal: AbortSignal.timeout(10000),
    method: 'POST',
    headers: { Origin: url.origin, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      action: 'create', version: 'v1', network: 'test', consent: false,
      flags: [{ code: 'SECRET_PATTERN', priority: 'P0' }],
    }),
  }),
])
const pageAvailable = page.status === 200 && (await page.text()).includes('ZecShield Guard')
const network = (await availability.json().catch(() => null))?.network ?? null
const rejectedWithoutConsent = denied.status === 400 && !denied.headers.has('set-cookie') &&
  (await denied.json().catch(() => null))?.error === 'invalid_request'
console.log(JSON.stringify({
  observedUtc: new Date().toISOString(),
  origin: url.origin,
  scope: loopback ? 'loopback' : 'anonymous HTTPS',
  pageStatus: page.status,
  pageAvailable,
  availabilityStatus: availability.status,
  network,
  rejectedWithoutConsent,
  consentedInvoiceRequestSent: false,
}, null, 2))
if (!pageAvailable || availability.status !== 200 || network !== 'test' || !rejectedWithoutConsent) process.exitCode = 1
