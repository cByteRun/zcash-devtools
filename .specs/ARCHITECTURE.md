# ZecShield Guard Architecture

One React screen uses a local rule engine and two optional Node.js 24 handlers. Server code lives in `api/` and `lib/`. The application has no database. The browser holds a signed session cookie, the invoice provider tracks payments and Overpay stores inference orders.

| [Run mode](../README.md#5-running-the-project) | Where the checks run | Services started |
|---|---|---|
| `pnpm dev` | Browser | [Vite](../vite.config.ts) with both API handlers. A configured invoice gateway must run separately. |
| `pnpm run demo` | Browser | [Compose](../compose.yaml) starts Vite preview with both handlers, a local HTTPS gateway and zecd on Testnet. |
| `DevGuard.html` after build | Browser | None. The [offline build](../scripts/offline.mjs) blocks network connections. |

## Stack and File Map

| Area | Files | Responsibility |
|---|---|---|
| Client and application state | `src/App.tsx`, `src/App.module.css`, `src/components/` | Input and network selection, local verdict, optional network panel, consent, and report |
| Local rule engine | `src/preflight.worker.ts`, `src/engine/` | Deterministic redaction, address and URI validation, network profiles and QR payload checks |
| Checkout QR | [CheckoutQr](../src/components/CheckoutQr.tsx), [checkoutQr](../src/engine/checkoutQr.ts), [PNG CLI](../scripts/checkout-qr.mjs) | Canvas and jsQR read the rendered image. The browser and CLI share the order comparison. |
| Shared contract | `shared/contracts.ts` | Types, strict schemas, rule codes, and diagnostic copy |
| RPC | `api/network.ts`, `lib/networkReadiness.ts`, `lib/grpc.ts`, `lib/proto/`, `config/` | Target allowlist, gRPC via Node HTTP/2 and TLS, protobuf messages, and reference comparison |
| Paid report | `api/ai-report.ts`, `lib/http.ts`, `lib/payment.ts`, `lib/receipt.ts`, `lib/reportGuard.ts`, `lib/overpay.ts`, `lib/economics.ts` | Request checks, invoice validation, signed session, safe retries, output schema, and actual cost |
| External Testnet invoice adapter | `lib/zecdInvoices.ts` | Optional external HTTPS invoice service backed by dedicated zecd wallet RPC |
| Build and deployment | `package.json`, `pnpm-lock.yaml`, `vite.config.ts`, `vercel.json`, `.env.example`, `scripts/offline.mjs` | Pinned pnpm dependencies, local API integration, headers, server configuration, and standalone offline HTML |
| SDK and stdin CLI | `src/engine/sdk.ts`, `scripts/privacy-ci.mjs`, `.github/workflows/privacy-ci.yml` | Local checks with the same engine |
| Tests and evidence | `tests/`, `playwright.config.ts`, [`evidence/`](../evidence/README.md) | Vitest, Playwright, Node Worker checks, fixed corpora, and dated observations |

For local judging, [Compose](../compose.yaml) runs the built UI with Vite preview, both API handlers, the HTTPS adapter and zecd in one container. Only the UI and API port is published on host loopback. Wallet RPC and gateway HTTPS use container loopback. The named volume at `/state` persists the receiver, keys and private logs outside the web root. The container is a single trust boundary. [Launcher](../scripts/run-testnet-demo.sh) · [Readiness probe](../scripts/demo-health.mjs)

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

For REVIEW, the handler can return `multiple_outputs` or `payment_review` from invoice verification, and `report_review` after payment verification. The report action sends `check` from REVIEW. With a stored provider order, the handler reads that order. With only an invoice, it revalidates payment before submitting the same idempotent Overpay request.

On Testnet, `report_recovery` identifies an eligible fully refunded model
failure. An explicit `check` can submit GPT-5 mini and, after another verified full refund, Gemini Flash. Each attempt uses the existing invoice, a distinct deterministic key, the same budget and the approved findings. The signed receipt records the provider order and recovery step. `read` only observes the stored order.

A retryable report response can include `payment_retry` for a temporary
invoice verification failure or `report_retry` for a temporary Overpay
failure after verified payment. The browser polls the same session after
20 seconds for either result. Report creation continues to verify payment
and use the existing provider idempotency key.

Server handlers enforce route and body shape, same-origin operations where required, and supported targets. Responses are not cached for sessions. Server secrets remain outside Vite client configuration and bundles. Browser requests go to the same origin. No own application database is required. The legacy version 1 session preserves its original inference body. Version 2 requests English advice without changing how existing invoices are identified or read. [M06](MATH-SPEC.md#m06)

## Local state and boundaries

| Component | What it keeps | What leaves the component |
|---|---|---|
| [PreflightInput](../src/components/PreflightInput.tsx) | The selected synthetic example stays highlighted during edits. Selecting another resets the original, isolated link, reference and remote context. Clear or reload removes the working input. | Selecting an example starts the local Testnet Worker. Source links suppress the referrer and open only on request. |
| [Scanner](../src/engine/privacyScanner.ts) and [masker](../src/engine/localMasker.ts) | Original spans for mnemonic lists, headers, HAR, walletd keys and session markers. Metadata keeps the first line per detail. | A local copy preserves neighboring fields. The [SDK](../src/engine/sdk.ts) and CLI omit the source, masked copy and user labels. [M01–M02](MATH-SPEC.md#m01) |
| [App](../src/App.tsx) and [verdict](../src/components/VerdictTrafficLight.tsx) | A temporary redacted log during isolated link edits, an order reference until clear or reload, and distinct payment positions. Wrapped lines are measured before scrolling and selecting. | The builder sends its URI to the Worker. After review, `localQr` encodes the entered URI. The consent panel deduplicates codes. |
| [Wallet evidence](../src/engine/walletObservations.json) | W5 and W1 store paired import observations. The public example runs both URIs through `inspectPayment` until the finding is removed. | No network, file or clipboard writes. Observations cannot override the audit. |
| [Release wrapper](../scripts/checkout-release.mjs) | Runs the producer without a shell, suppresses stderr and forwards successful stdout to [privacy-ci](../scripts/privacy-ci.mjs). | `--strict --require-uri` checks one link. `--expect-uri=order.uri` adds the SDK comparison. Output omits the URI. The caller owns any saved files. |

### Rendered checkout QR · F1.3

The app opens the checkout QR screen. At widths up to 900 CSS pixels, completing a check focuses the verdict heading. After generating and decoding a replacement, focus moves to its verdict. These presentation changes use the same local inputs and verdicts.

`CheckoutQr.tsx` reads raster pixels with Canvas and calls
`inspectCheckoutQr` in `src/engine/checkoutQr.ts`. jsQR supplies the decoded
payload, version and finder locations. `compatEngine.ts` supplies normalized
terms and the shared comparison used by the SDK. `scripts/checkout-qr.mjs`
accepts a local reference file and PNG on stdin and projects the result to
status, reason, finding codes, field names and raster measurements. Playwright
captures fresh QR images from a separate synthetic checkout renderer before and after repair and exercises the same CLI against a fixed order file.

After browser preflight, `App.tsx` reads a single explicit `expected_uri` and
an optional `rendered_qr_uri` or `payment_uri` from top-level objects in structured JSON or
JSON Lines in the working copy. It uses `compareCheckoutPayload` for a
log-only diagnosis. The user moves the validated expected URI into the QR
form, then supplies the raster independently. A renderer-only log opens an
empty reference field. The two API handlers remain
separate from this flow. For a blocked QR with a valid reference, the result shows
the recipient, amount and primary generation button. Confirmation runs
`localQr` on the reviewed reference, then decodes the replacement locally.
Only a matching replacement can be downloaded.

### Incident review

[IncidentReview](../src/components/IncidentReview.tsx) displays the [signal summary](../src/engine/incident.ts), receiver and wallet context, fixes and a reduced export. The preview is built on demand. A new check or leaving the result discards the preview and manual wallet observations. Users control downloaded files and can verify deletion in their download folder.

### After-scan actions

| Action | Boundary |
|---|---|
| Compare public servers | GET uses [zecrocks](../config/servers.json) and [fastz](../config/alternates.json) after user action. Each requires two distinct eligible references. `rpcMs` covers initial target queries. |
| Payment already submitted? | Open an empty transaction field. With separate consent, POST to the zecrocks route only. `GetLightdInfo` and `GetLatestBlock` supply context for `GetTransaction`. Source and height appear when available. |
| Optional AI report | [Invoice adapter](../scripts/testnet-gateway.mjs) runs separately over loopback HTTPS. The [Compose launcher](../OPERATIONS.md#docker-testnet-walkthrough) preserves the dedicated wallet and signing material across restarts. |

### Public checkout reproducer

The support export in [IncidentReview](../src/components/IncidentReview.tsx) offers two local downloads when a log has a duplicate amount. The reproducer uses a fixed public Testnet recipient, two built-in amounts and a fixed diagnostic line. The regression script is the bundled [W5/W1 fixture](../tests/fixtures/w5-regression.sh). It runs locally from the repository root. The ordinary sanitized export keeps its existing behavior.

## Verification

[Playwright](../tests/browser.spec.ts) exercises local flows and controlled provider responses. The [paid browser run](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) used real Testnet and Overpay on local processes. Public HTTPS acceptance remains open.

The [study kit](../tests/study/) scores artifacts outside the application. Separate [replay utilities](../OPERATIONS.md#replay-wallet-network-and-judge-preview-checks) generate wallet fixtures, time the GET handler and check anonymous access and rejection without consent.

## Interface language

The [React language provider](../src/i18n.tsx) defaults to English and bundles the Russian and Kazakh [message catalog](../src/messages.json) for web and standalone builds. The header shows EN, RU, and KZ in one row and identifies the current language with a highlighted button and `aria-pressed`. KZ is the picker label and `kk` is the HTML language tag. The picker stores only the language in browser storage and applies it to the existing UI state. The catalog maps deterministic display messages at render time. The header, headings, tabs, and leading form labels size themselves across all supported languages to preserve their positions during a language change. Only the selected translation is visible and exposed to assistive technology. Payment fields, browser input, CLI results, API payloads, and model-generated report content retain their source values.
