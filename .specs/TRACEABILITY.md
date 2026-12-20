# ZecShield Guard · Rule map

## Checkout release decision trace

Start with **F1.3**. A checkout can display a valid ZIP-321 link and a stale QR at the same time. [Compare the pixels](../evidence/screens/ui-stale.png), [recheck the repair](../evidence/screens/ui-fixed.png) and [repeat in CI](../OPERATIONS.md#ci-and-typescript).

Read each row from input to evidence. **M** defines the calculation, **I** the invariant. [C cases](capacity-tests.md) specify repeatable checks. [FT cases](forward-tests.md) define independent tests. The final column links to recorded runs with their own scope and dates.

| Feature and input | UI and integration | Rule and implementation | Checks and plan | Observed evidence |
|---|---|---|---|---|
| **F1.3 · Displayed QR** and independent Testnet order | [CheckoutQr](../src/components/CheckoutQr.tsx) · Canvas, jsQR, [local replacement](../src/engine/zip321Builder.ts), [PNG CLI](../scripts/checkout-qr.mjs) | [M03](MATH-SPEC.md#m03) · I03 · [Decode](../src/engine/checkoutQr.ts) and [compare fields](../src/engine/compatEngine.ts) | [C08](capacity-tests.md#c08--rendered-checkout-qr-acceptance) · UC14 · [FT01b](forward-tests.md#ft01b-successor-plan--rendered-checkout-qr) | [Amount and memo differ](../evidence/screens/ui-stale.png) → [match](../evidence/screens/ui-fixed.png) |
| **F1.3 · Link or generator output** | [Builder](../src/engine/zip321Builder.ts) · [SDK](../src/engine/sdk.ts) · [CI](../.github/workflows/privacy-ci.yml) | [M03](MATH-SPEC.md#release-compatibility-evidence) · I03 · [Generator](../scripts/checkout-release.mjs) → [strict CLI](../scripts/privacy-ci.mjs) | [C05–C08](capacity-tests.md#checkout-order-and-route-acceptance--c08-extension) · [Public download](capacity-tests.md#c01c08--public-reproducer-download) · UC14 · [FT01b](forward-tests.md#ft01) | [Generator matched its fixture](../evidence/verification/2026-12-20-readme.md) |
| **F1.1 · Secrets** in logs, JSON, HAR or config | [Input](../src/components/PreflightInput.tsx) → [Worker](../src/preflight.worker.ts) · local only | [M01](MATH-SPEC.md#m01) · I01 · [Scan](../src/engine/privacyScanner.ts) → [mask copy](../src/engine/localMasker.ts) | [C01–C02](capacity-tests.md#c01--har-and-escaped-authorization) · C16 · UC01 · [FT01a](forward-tests.md#ft01) | [Secret](../evidence/screens/ui-private.png) → [duplicate remains](../evidence/screens/ui-redacted.png) |
| **F1.2 · Metadata** in support records | [Review line](../src/components/VerdictTrafficLight.tsx) · [support export](../src/components/IncidentReview.tsx) | [M02](MATH-SPEC.md#m02) · I02 · [Metadata](../src/engine/privacyScanner.ts) and [incident context](../src/engine/incident.ts) | [C03–C04](capacity-tests.md#c03--c08--source-informed-support-ticket) · UC01/15 · [FT01a](forward-tests.md#ft01) | [Synthetic controls](../evidence/forward/2026-12-19-category-vi-checkpoint.md#functionality-and-privacy) |
| **F1.3/F1.4 · Wallet import and address** | [Receiver details](../src/components/VerdictTrafficLight.tsx) · [W1/W5 import data](../src/engine/walletObservations.json) | [M03](MATH-SPEC.md#m03) · [M04](MATH-SPEC.md#m04) · I03–I04 · [Decode](../src/engine/address.ts) → [TEX and NU8](../src/engine/compatEngine.ts) | C01, C08–C12 · UC13 · [FT01b](forward-tests.md#local-ft01-checkpoint-and-wallet-observation) | [Two wallet builds](../evidence/forward/2026-12-19-category-vi-checkpoint.md#use-of-zcash--wallet-observations) · [Zkool replay](../evidence/forward/2026-12-20-wallet-network-payment-replay.md#wallet-import) |
| **F1.1–F1.4 · Local verdict** | [App](../src/App.tsx) → [Worker](../src/preflight.worker.ts) · [shared contract](../shared/contracts.ts) | [M00](MATH-SPEC.md#m00) · I01–I04 · [Aggregate findings](../src/engine/decide.ts) | C01–C12, C15 · UC01–04 · FT01a/b | [G28, 30 Worker matches and p95](capacity-tests.md#documentation-replay--2026-12-20-utc) |
| **F1.5 · Node or manual transaction ID** | [Network panel](../src/components/NetworkStatusPill.tsx) → [client](../src/api.ts) → [GET/POST](../api/network.ts) | [M05](MATH-SPEC.md#m05) · I05 · [Readiness](../lib/networkReadiness.ts) → [lightwalletd](../lib/grpc.ts) | [C13–C15](capacity-tests.md#c13c15--server-comparison-evidence) · UC05–06 · [FT01c](forward-tests.md#ft01) | [12 incomplete node checks](../evidence/forward/2026-12-20-wallet-network-payment-replay.md#rpc) |
| **F2.1 · Invoice and payment** | [Consent and QR](../src/components/IncidentReportCard.tsx) → [report API](../api/ai-report.ts) → [zecd](../lib/zecdInvoices.ts) | [M06](MATH-SPEC.md#m06) · I06 · [Payment](../lib/payment.ts) and [receipt](../lib/receipt.ts) | C16a–e · UC07–11 · [FT02](forward-tests.md#ft02) | [Confirmed Testnet payment](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) |
| **F2.1 · Approved codes and priorities** | [Report card](../src/components/IncidentReportCard.tsx) → [API](../api/ai-report.ts) → [Overpay](../lib/overpay.ts) | [M06](MATH-SPEC.md#m06) · [M07](MATH-SPEC.md#m07) · I07–I08 · [Validation](../lib/reportGuard.ts) and [cost](../lib/economics.ts) | [C16a–f](capacity-tests.md#c16cf--review-and-same-invoice-recovery) · UC09–12 · FT02 | [Billed usage](../evidence/forward/2026-12-19-ft02-result.json) · [same-order recovery](../evidence/forward/2026-12-20-wallet-network-payment-replay.md#payment-and-judge-access) |

[Browser scenarios](USE-CASES.md) · [Capacity assertions](../tests/capacity.test.ts) · [Golden cases](../tests/golden.test.ts) · [Browser tests](../tests/browser.spec.ts) · [Evidence index](../evidence/README.md)

## Invariants

C16 receipt failures surface an explicit session message via the API and report card. Reading an active invoice with different finding codes resumes that invoice without creating a replacement.

- **I01** · F1.1–F1.4 input and redacted copies stay in the browser. Keep the original separate and matching secrets out of results.
- **I02** · Co-disclosure indicates possible privacy exposure. Ownership remains unknown.
- **I03** · Checking does not alter payment fields. A known invalid URI cannot pass. A producer exit 0 in strict single-URI mode establishes supported URI rules for the selected network. Order intent and wallet import evidence have separate acceptance criteria.
- **I04** · Encoding, network, and ability to fund a payment are distinct. Address structure alone cannot determine transaction composition.
- **I05** · Network PASS requires sufficient independent evidence. RPC never overrides local BLOCK. Transaction status requires separate consent and does not grant report access.
- **I06** · Count each confirmed output once. A paid invoice grants one report and free reading while the session is active. Unresolved recovery requires reconciliation.
- **I07** · The model receives approved codes and priorities. Its response cannot modify F1, execute changes, or initiate a payment.
- **I08** · Include all charged attempts in cost. TAZ has no revenue, and unknown cost is distinct from zero.

## Where each check ends

- **Support.** [Mixed logs](USEFULNESS-AND-CREATIVITY.md#mixed-checkout-logs-and-excerpt-size--december-19-2026-utc) retain late payment defects after masking. Review identifiers at the original line. The reduced export, working copy and [study scorer](../tests/study/) serve different purposes. FT01a needs independent labels, missed-secret and false-block counts, and browser request capture.
- **Order.** [Checkout QR incident](ARCHITECTURE.md#rendered-checkout-qr--f13) transfers only the expected URI. Verify it against the source order and supply a fresh image. The generator job checks successful stdout. The PNG job checks fresh pixels against the same independent reference before and after synthetic renderer repair. Both stop on exit 1 (blocked) or 2 (inconclusive). Raster quality is advisory.
- **Wallet.** Compare W5 with W1 for the same build, platform, entry route and import stage. [Replay W1–W7](../OPERATIONS.md#replay-wallet-network-and-judge-preview-checks) separately. Mandatory route aggregation and independent merchant setup remain planned for FT01b.
- **Network.** FT01c needs two independent references at a common height, preserved fallback provenance and a separately consented transaction check. A mined transaction cannot resolve an order mismatch.
- **Report.** Controlled failures test zero premature inference calls, same-session retries and rejected advice with retained cost. FT02 requires independent allocation, confirmation timing, recovery on a fresh instance and provider reconciliation across attempts. [Participant benefit](USEFULNESS-AND-CREATIVITY.md#usefulness-study) remains a separate question.

## Invoice Gateway

<details>
<summary>Provider contract, payment eligibility and zecd Testnet setup</summary>

Use `.env.example` as the configuration reference. `APP_ORIGIN` identifies the allowed origin. Enable at most one of `ENABLE_TESTNET_REPORTS` and `ENABLE_MAINNET_REPORTS`. Set a dedicated `RECEIPT_SIGNING_KEY`, provider `PAYMENT_API_URL` and `PAYMENT_API_KEY`, positive `PAYMENT_CONFIRMATIONS`, `OVERPAY_API_KEY`, `OVERPAY_MODEL`, and `OVERPAY_BUDGET_USD` between $0.01 and $0.99. Keep signing keys stable through recovery. Monitor invoice issuance and provider credit limits. Configure RPC references independently using the reference variables in `.env.example`.

1. The server sends HTTPS POST `/invoices` with a network and an amount of 50,000 zatoshis. The provider returns an ID, network, address, amount, and millisecond expiration. The ID is 1–100 ASCII letters, digits, underscores, or hyphens. The address must be compatible with the configured network and expiration must be within an hour.
2. HTTPS GET `/invoices/{id}` returns the same invoice fields plus outputs with `amount`, `includedAt` in Unix milliseconds, `block`, `tip`, `active`, and `exclusive`. Use Bearer authorization and reject redirects.
3. Count one exact, timely, canonical, exclusive output after k confirmations. Wait for an unpaid or underpaid invoice. Reconcile conflicting results and preserve confirmed entitlement. Validate recovery on another instance under C16d–e and FT02.

C16c checks the reason for multiple outputs and verifies zero inference requests. C16e checks recovery on the same invoice, including distinct stable request keys for up to two Testnet backups after verified full refunds. C16f checks that review of a stored order preserves its cost and uses only provider reads.

### zecd Testnet Adapter

F2.1 local packaging uses [Docker Compose](../compose.yaml) and the [Testnet launcher](../scripts/run-testnet-demo.sh). The [C16 launch checks](capacity-tests.md#c16--one-command-testnet-demo-launch) cover service readiness and persisted receiver state. FT02 covers actual payment and inference separately.

The external handler `lib/zecdInvoices.ts` allocates a fresh transparent Testnet address for 30 minutes and signs an ID containing the address and expiration. It checks chain state, synchronization, and incoming outputs. Unstable snapshots return 503. Deploy it behind private authenticated zecd RPC and an external HTTPS invoice adapter. All instances share one persistent wallet, signing secret, and Bearer token. Use `ZECD_RPC_URL`, `ZECD_RPC_USER`, `ZECD_RPC_PASSWORD`, `ZECD_INVOICE_SIGNING_KEY`, and `PAYMENT_API_KEY`. Each secret must be scoped to its role. A restored wallet or rolled-back wallet state requires stopping issuance, replacing the wallet and signing secret, and reconciling old orders.

`scripts/testnet-gateway.mjs` starts the external handler as a dedicated
loopback HTTPS process for local Testnet testing. The transport preserves
the handler's authorization and 503 behavior. [Startup and smoke checks](../README.md#run-the-whole-testnet-demo-in-one-terminal)

The prior local run used zecd v0.11.0-rc1, private loopback RPC and HTTPS, `NODE_EXTRA_CA_CERTS`, `testnet.fastz.cash:443`, and two confirmations. Verify the public deployment separately. [Implementation](../lib/zecdInvoices.ts) · [Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md)

</details>
