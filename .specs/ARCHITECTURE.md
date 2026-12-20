# ZecShield Guard Architecture

One React application, one screen, and two Node.js 24 Vercel Functions. Vite builds static client assets. Server-only modules live in `lib/`. Payment and AI order state live with external providers. The prototype has no application database or background service. [Privacy and security](PRIVACY-AND-SECURITY.md) · [Traceability](TRACEABILITY.md)

## Stack and File Map

| Area | Files | Responsibility |
|---|---|---|
| Client and application state | `src/App.tsx`, `src/App.module.css`, `src/components/` | Input and network selection, local verdict, optional network panel, consent, and report |
| Local rule engine | `src/preflight.worker.ts`, `src/engine/` | Deterministic redaction, address and URI validation, network-profile application, and QR rendering |
| Shared contract | `shared/contracts.ts` | Types, strict schemas, rule codes, and diagnostic copy |
| RPC | `api/network.ts`, `lib/networkReadiness.ts`, `lib/grpc.ts`, `lib/proto/`, `config/` | Target allowlist, gRPC via Node HTTP/2 and TLS, protobuf messages, and reference comparison |
| Paid report | `api/ai-report.ts`, `lib/http.ts`, `lib/payment.ts`, `lib/receipt.ts`, `lib/reportGuard.ts`, `lib/overpay.ts`, `lib/economics.ts` | Request checks, invoice validation, signed session, safe retries, output schema, and actual cost |
| External Testnet invoice adapter | `lib/zecdInvoices.ts` | Optional external HTTPS invoice service backed by dedicated zecd wallet RPC |
| Build and deployment | `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `vercel.json`, `.env.example`, `scripts/offline.mjs` | Pinned pnpm dependencies, local API integration, headers, server configuration, and standalone offline HTML |
| SDK and stdin CLI | `src/engine/sdk.ts`, `scripts/privacy-ci.mjs`, `.github/workflows/privacy-ci.yml` | Local checks with the same engine |
| Tests and evidence | `tests/`, `playwright.config.ts`, [`evidence/`](../evidence/README.md) | Vitest, Playwright, Node Worker checks, independent corpora, and live observations |

React and TypeScript strict mode use CSS Modules. Zod validates structured requests. `qrcode` renders supported URIs in the browser. `@noble/hashes` supplies maintained address-decoding primitives. The address check establishes structural compatibility within supported formats. [Vercel Node runtime](https://vercel.com/docs/functions/runtimes/node-js)

## Runtime Data Flows

**Preflight.** Input → Worker → redaction and findings → deterministic verdict → correction → repeat check. Editing invalidates stale responses. After asset load, F1.1–F1.4 can run offline. The URI checker binds parameter indices to recipients before classifying multi-recipient requests. A passing standalone URI can generate a QR locally. RPC and payment panels occupy the result area.

**Network.** On consent, GET retrieves a target observation and compares it with two eligible references. An incomplete GET can carry an `evidence` reason plus the target height, branch and timing. An HTTPS fallback carries `fallbackSource` and `fallbackHeight` alongside the original gRPC target and status. POST performs an independently consented, manually entered transaction status request to one allowed target. Neither API operation receives diagnostic input or changes the local verdict.

**Report.** With consent, create binds a new provider invoice to the approved code set, network, prompt version, model, and budget. The browser renders the approved ZIP-321 invoice. The report handler polls verified invoice state, then submits to Overpay with the original request and stable idempotency key. Read retrieves the original order. REVIEW can include the reported usage cost from a delivered order whose advice failed validation. Close removes local access when allowed. The external provider must keep output allocation exclusive across instances. [Gateway contract](TRACEABILITY.md#invoice-gateway)

## API Contracts

| Request | Accepted application data | Outcome |
|---|---|---|
| GET `/api/network` | Network and allowlisted server ID | Public RPC result or incomplete/error observations |
| POST `/api/network` | Network, fixed server ID, manually entered txid, and consent | MINED, MEMPOOL, OFF_CHAIN, or UNKNOWN |
| GET `/api/ai-report` | Availability check | Enabled payment network or null |
| POST `/api/ai-report` | `create`, version, allowed flags, network, and consent. Other supported actions use the signed session. | EMPTY, UNAVAILABLE, PENDING, PAID, EXPIRED, GENERATING, RETRYABLE, REVIEW, or COMPLETE, according to the action and provider state |

For REVIEW, the handler can return `multiple_outputs` or `payment_review` from invoice verification, and `report_review` after payment verification. The report status button sends `check` from REVIEW. With a stored provider order, the handler reads that order. With only an invoice, it revalidates payment before submitting the same idempotent Overpay request.

On Testnet, `report_recovery` identifies an eligible fully refunded model
failure. An explicit `check` can submit one backup inference using the existing
invoice and a distinct deterministic key with a fixed model and the same budget
and approved findings. The signed receipt records the new provider order and
the recovery flag. `read` only observes the stored order.

A retryable report response can include `payment_retry` for a temporary
invoice verification failure or `report_retry` for a temporary Overpay
failure after verified payment. The browser polls the same session after
20 seconds for either result. Report creation continues to verify payment
and use the existing provider idempotency key.

Server handlers enforce route and body shape, same-origin operations where required, and supported targets. Responses are not cached for sessions. Server secrets remain outside Vite client configuration and bundles. Browser requests go to the same origin. No own application database is required. The legacy version 1 session preserves its original inference body. Version 2 requests English advice without changing how existing invoices are identified or read. [M06](MATH-SPEC.md#m06)

## Verification

The acceptance matrix covers usability, negative branches, and the rubric. Tests with substituted provider responses establish app behavior under those responses. The earlier local zecd Testnet run demonstrates actual server-side payment and inference. A new frozen public deployment and independent live browser test are open. [Use cases](USE-CASES.md) · [Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md)

F1.3 presents the verified single recipient and entered amount in `VerdictTrafficLight` before `localQr` encodes the same URI. M00 carries distinct payment positions to the result, and the report consent boundary projects those findings to unique codes. The browser keeps a temporary redacted log when editing an isolated URI. Result-to-editor actions in `src/App.tsx` select the requested line and measure its visual position at the textarea width before scrolling the editor and page into view. `VerdictTrafficLight` exposes the action for line-bearing findings when the editor is available. The UI reads static W5 evidence from `src/engine/walletObservations.json`, independent of the deterministic rule outcome and the report API. The expanded W5 finding runs two public Testnet URIs through `inspectPayment` in `src/engine/sdk.ts`. The SDK uses M00, and the result component holds the two outcomes in memory until the active finding is removed. The action makes zero requests and writes no files or clipboard data.

The W5 panel also shows how to pass a local generator's output to `scripts/privacy-ci.mjs --require-uri --strict`. That explicit CLI option requires a standalone ZIP-321 URI before it calls the existing SDK. The process emits only status and findings or an input error. The developer owns any file used to hold the generator output and can remove it and verify its absence locally. The command requires no network recipient, consent screen, or API route.

The W5 detail pairs each recorded negative import result with the W1 positive import result from the same local checkpoint. Both rows come from the static bundled evidence. Result display does not infer wallet behavior from an arbitrary pasted URI.

The optional local release gate uses `scripts/privacy-ci.mjs` with strict single-URI mode. It reads generator output on stdin and a bounded reference file with `--expect-uri=order.uri`. Both pass through M03, which shares its field parser with the browser. Only verdicts and field names leave the process through stdout. The checkout study harness runs outside the shipped UI.

The local scanner recognizes walletd's Compose `VK` assignment and flags named invoice and gateway correlation IDs. These inputs stay in the shared browser worker, SDK and CLI path. The persistent picker loads synthetic fixtures or derived links bundled with the web and standalone builds. `App` tracks the selected example while its input is edited or rechecked. A new selection clears the prior original, isolated link, order reference and remote context before running the selected fixture. `src/engine/privacyScanner.ts` also masks supported ZGo session markers, classifies walletd scan IDs and flags BTCPay address details. `src/engine/compatEngine.ts` flags the missing recipient sentinel independently of the masked memo. `PreflightInput` shows static provenance links with no referrer. The public page is the recipient only when the user follows a link. Loading or scanning a fixture keeps values in tab memory. Clear or reload discards the local copy and can be verified by the empty editor. Selecting an example starts the same local worker with Testnet selected.

`scripts/checkout-release.mjs` runs the configured generator without a shell and forwards successful stdout directly to that gate. GitHub Actions exercises the Testnet invoice URI builder against a separately stored synthetic reference. The wrapper suppresses producer stderr and does not persist the generated URI.

`VerdictTrafficLight` offers local order comparison for a passing standalone URI. `App` holds the reference in tab memory and calls `comparePaymentOrder` from the shared SDK, the same function used by the CLI. Clear or reload removes the reference. The separate **Payment already submitted?** action opens `NetworkStatusPill` with an empty transaction field. The existing consented POST sends only the manually entered transaction ID, network, server ID and consent to `api/network.ts`. The handler uses `GetLightdInfo` and `GetLatestBlock` for target context and `GetTransaction` on that target for inclusion. A response shows source and height when available. Order and log text remain local. F2 continues to consume the original finding codes and priorities.

For F1.2, `src/engine/privacyScanner.ts` emits contextual LOG_METADATA findings
with constant detail and a line number. `src/engine/decide.ts` keeps the first
occurrence per detail. The existing browser result renders the detail and the
CLI keeps values out of its output.

The LOG_METADATA detail reuses the local editor selection callback in
`src/App.tsx`. The paired checkout study kit under `tests/study/` scores
synthetic artifacts and stdin regression checks outside the application.

### Rendered checkout QR · F1.3

The app opens the checkout QR screen. At widths up to 900 CSS pixels, completing a check focuses the verdict heading. After generating a replacement, focus returns to the recheck button. These presentation changes use the same local inputs and verdicts.

`CheckoutQr.tsx` reads raster pixels with Canvas and calls
`inspectCheckoutQr` in `src/engine/checkoutQr.ts`. jsQR supplies the decoded
payload, version and finder locations. `compatEngine.ts` supplies normalized
terms and the shared comparison used by the SDK. `scripts/checkout-qr.mjs`
accepts a local reference file and PNG on stdin and projects the result to
status, reason, finding codes, field names and raster measurements. Playwright
captures the rendered QR element and exercises the same CLI.

After browser preflight, `App.tsx` reads a single explicit `expected_uri` and
an optional `rendered_qr_uri` or `payment_uri` from top-level objects in structured JSON or
JSON Lines in the working copy. It uses `compareCheckoutPayload` for a
log-only diagnosis. The user moves the validated expected URI into the QR
form, then supplies the raster independently. A renderer-only log opens an
empty reference field. The two API handlers remain
separate from this flow. A replacement QR goes through `localQr` only after
recipient and amount review.

The browser payment builder in `src/components/PreflightInput.tsx` sends a
local URI to `App.tsx` and the existing worker. `decodeAddress` returns
receiver type names with validated address metadata for the standalone result
detail in `VerdictTrafficLight.tsx`. These paths use existing request and
result contracts. The two Node handlers receive the same explicit requests as
before. [Checkout incident trace](TRACEABILITY.md)

### Incident review

The browser worker, SDK and CLI call M00. The local audit includes a fixed
signal summary from `src/engine/incident.ts`. The public SDK and CLI keep
their existing code-only output. `src/components/IncidentReview.tsx` renders
the score, export preview, repair examples and exact-case wallet evidence.
GET /api/network accepts zecrocks and fastz via the static server maps in
`config/servers.json` and `config/alternates.json`. The optional rpcMs field
covers the initial target queries. POST remains restricted to zecrocks.
Each comparison requires independent configured references distinct from
the target. The same environment variables in `.env.example` apply.

The preflight editor and its primary action precede the example list.
The local scanner recognizes Basic and Bearer credentials in HTTP
authorization fields and checks unlabeled English BIP-39 word sequences.
Indexed payment validation checks the addresses and amounts per recipient.
The browser order review and PNG release gate keep a single order reference.

### After-scan actions

`VerdictTrafficLight` leads with the local finding and the action to resolve
it. `IncidentReview` renders the support export, wallet evidence and fixes,
and opens the comparison view for supported outage patterns. The support
projection is built when previewed or downloaded. A preview and manually
recorded wallet observations live in the result component for that check.
Rechecking or leaving the result discards them. The downloaded file is
user-owned and can be deleted and checked for absence in the download folder.
The outage comparison view calls the existing two allowlisted GET targets
after the user starts it. The report entry opens the existing F2.1 review.

For local Testnet operation, `scripts/testnet-gateway.mjs` exposes the
existing `zecdInvoices` handler over loopback HTTPS in a separate process.
The app still calls it through the configured external invoice interface.
Use the same dedicated wallet and signing material across restarts.
[Five-minute check](../README.md#check-in-five-minutes)

`scripts/run-testnet-demo.sh` starts the wallet daemon, loopback invoice
gateway, and Vite together. It keeps the dedicated Testnet wallet and
signing material in the ignored local setup directory across restarts.
[Demo launcher](../README.md#run-the-whole-testnet-demo-in-one-terminal)

F1.1 recognizes English mnemonic words in whitespace-separated text and
quoted word lists, and in scalar strings with common escaped whitespace.
HTTP credentials can appear in plain headers, serialized scalar fields,
Node.js raw header pairs and arrays of distinct header values. The scanner
uses ranges in the original text to preserve neighboring fields. A matched
word list collapses to one redaction marker. These formats use the existing
Worker, SDK and stdin CLI path described under M00.

For F1.1 HAR and quoted HTTP headers, `src/engine/privacyScanner.ts` locates
source spans and `src/engine/localMasker.ts` applies them. HAR header matching
does not require the surrounding input to be a single JSON document. The
worker, SDK and CLI share M01, keeping the source and masked copy local.

The replay utilities are outside the browser and deployment entry points.
`scripts/wallet-qr-fixtures.mjs` exports public Testnet URI and PNG pairs.
`scripts/measure-network.mjs` runs the existing GET handler from the
operator's Node process. It records target RPC timing and readiness separately.
`scripts/verify-judge-preview.mjs` checks anonymous HTTPS availability and the
existing F2 consent guard. It submits a synthetic finding with consent false
and receives no session or invoice.
