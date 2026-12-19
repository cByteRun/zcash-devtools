# ZecShield Guard Traceability

Version 1 keeps stable rule and test identifiers. Capacity tests use known inputs. Forward tests exercise fixed builds on fresh observations. [Product contract](FUNCTIONALITY.md) · [Rules and formulas](MATH-SPEC.md) · [Architecture](ARCHITECTURE.md)

| Rule and input | Computation and invariant | Implementation | Evidence |
|---|---|---|---|
| F1.1 · log, JSON, environment fragment | [M01](MATH-SPEC.md#m01), I01 | `src/engine/privacyScanner.ts`, `src/engine/localMasker.ts`, `src/components/PreflightInput.tsx` | C01–C02, C16, FT01a |
| F1.2 · address, URI, memo, txid in logs | [M02](MATH-SPEC.md#m02), I02 | `src/engine/privacyScanner.ts`, `src/components/VerdictTrafficLight.tsx` | C03–C04, FT01a |
| F1.3 · ZIP-321 payment URI | [M03](MATH-SPEC.md#m03), I03 | `src/engine/compatEngine.ts`, `src/engine/address.ts` | C05–C08, FT01b |
| F1.4 · address, network, epoch | [M04](MATH-SPEC.md#m04), I04 | `src/engine/address.ts`, `src/engine/compatEngine.ts` | C09–C12, FT01b |
| F1.5 · selected target and references, consented txid | [M05](MATH-SPEC.md#m05), I05 | `src/components/NetworkStatusPill.tsx` → `src/api.ts` → `api/network.ts` → `lib/networkReadiness.ts` and `lib/grpc.ts` | C13–C15, FT01c |
| F2.1 · selected findings, invoice, payment, AI receipt | [M06](MATH-SPEC.md#m06), [M07](MATH-SPEC.md#m07), I06–I08 | `src/components/IncidentReportCard.tsx` and `src/engine/zip321Builder.ts` → `api/ai-report.ts` → `lib/reportGuard.ts`, `receipt.ts`, `payment.ts`, `overpay.ts`, and `economics.ts` | C16a–f, FT02 |

M00 combines F1.1–F1.4 in `src/engine/decide.ts`. Check C01, C02, C15, and FT01. `src/App.tsx` sends the local request to `src/preflight.worker.ts`. Shared schemas live in `shared/contracts.ts`. Client entries include the Web Worker, SDK, stdin CLI, and GitHub Actions. The golden corpus compares their verdicts and codes. [Capacity tests](capacity-tests.md) · [Forward tests](forward-tests.md) · [Browser acceptance](USE-CASES.md)

## Invariants

| ID | Requirement |
|---|---|
| I01 | F1.1–F1.4 input and redacted copies stay in the browser. Keep the original separate and matching secrets out of results. |
| I02 | Co-disclosure indicates possible privacy exposure. Ownership remains unknown. |
| I03 | Checking preserves the amount, recipient, and memo. Invalid requests cannot pass. |
| I04 | Encoding, network, and ability to fund a payment are distinct. Address structure alone cannot determine transaction composition. |
| I05 | Network PASS requires sufficient independent evidence. RPC never overrides local BLOCK. Transaction status requires separate consent and does not grant report access. |
| I06 | Count each confirmed output once. A paid invoice grants one report and free reading while the session is active. Unresolved recovery requires reconciliation. |
| I07 | The model receives approved codes and priorities. Its response cannot modify F1, execute changes, or initiate a payment. |
| I08 | Include all charged attempts in cost. TAZ has no revenue, and unknown cost is distinct from zero. |

## Invoice Gateway

Use `.env.example` as the configuration reference. `APP_ORIGIN` identifies the allowed origin. Enable at most one of `ENABLE_TESTNET_REPORTS` and `ENABLE_MAINNET_REPORTS`. Set a dedicated `RECEIPT_SIGNING_KEY`, provider `PAYMENT_API_URL` and `PAYMENT_API_KEY`, positive `PAYMENT_CONFIRMATIONS`, `OVERPAY_API_KEY`, `OVERPAY_MODEL`, and `OVERPAY_BUDGET_USD` between $0.01 and $0.99. Keep signing keys stable through recovery. Monitor invoice issuance and provider credit limits. Configure RPC references independently using the reference variables in `.env.example`.

1. The server sends HTTPS POST `/invoices` with a network and an amount of 50,000 zatoshis. The provider returns an ID, network, address, amount, and millisecond expiration. The ID is 1–100 ASCII letters, digits, underscores, or hyphens. The address must be compatible with the configured network and expiration must be within an hour.
2. HTTPS GET `/invoices/{id}` returns the same invoice fields plus outputs with `amount`, `includedAt` in Unix milliseconds, `block`, `tip`, `active`, and `exclusive`. Use Bearer authorization and reject redirects.
3. Count one exact, timely, canonical, exclusive output after k confirmations. Wait for an unpaid or underpaid invoice. Reconcile conflicting results and preserve confirmed entitlement. Validate recovery on another instance under C16d–e and FT02.

### zecd Testnet Adapter

The external handler `lib/zecdInvoices.ts` allocates a fresh transparent Testnet address for 30 minutes and signs an ID containing the address and expiration. It checks chain state, synchronization, and incoming outputs. Unstable snapshots return 503. Deploy it behind private authenticated zecd RPC and an external HTTPS invoice adapter. All instances share one persistent wallet, signing secret, and Bearer token. Use `ZECD_RPC_URL`, `ZECD_RPC_USER`, `ZECD_RPC_PASSWORD`, `ZECD_INVOICE_SIGNING_KEY`, and `PAYMENT_API_KEY`. Each secret must be scoped to its role. A restored wallet or rolled-back wallet state requires stopping issuance, replacing the wallet and signing secret, and reconciling old orders.

The prior local run used zecd v0.11.0-rc1, private loopback RPC and HTTPS, `NODE_EXTRA_CA_CERTS`, `testnet.fastz.cash:443`, and two confirmations. Verify the public deployment separately. [Implementation](../lib/zecdInvoices.ts) · [Testnet evidence](../evidence/2026-12-19-testnet-zecd.md)
