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
| I03 | Checking does not alter payment fields. A known invalid URI cannot pass. A producer exit 0 in strict single-URI mode establishes supported URI rules for the selected network. Order intent and wallet import evidence have separate acceptance criteria. |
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

C16c checks the reason for multiple outputs and verifies zero inference requests. C16e checks explicit recovery from report review using the same signed receipt and Overpay request. C16f checks that review of a stored order preserves its cost and uses only provider reads.

### zecd Testnet Adapter

The external handler `lib/zecdInvoices.ts` allocates a fresh transparent Testnet address for 30 minutes and signs an ID containing the address and expiration. It checks chain state, synchronization, and incoming outputs. Unstable snapshots return 503. Deploy it behind private authenticated zecd RPC and an external HTTPS invoice adapter. All instances share one persistent wallet, signing secret, and Bearer token. Use `ZECD_RPC_URL`, `ZECD_RPC_USER`, `ZECD_RPC_PASSWORD`, `ZECD_INVOICE_SIGNING_KEY`, and `PAYMENT_API_KEY`. Each secret must be scoped to its role. A restored wallet or rolled-back wallet state requires stopping issuance, replacing the wallet and signing secret, and reconciling old orders.

`scripts/testnet-gateway.mjs` starts the external handler as a dedicated
loopback HTTPS process for local Testnet testing. The transport preserves
the handler's authorization and 503 behavior. [Startup and smoke checks](../README.md#run-the-whole-testnet-demo-in-one-terminal)

The prior local run used zecd v0.11.0-rc1, private loopback RPC and HTTPS, `NODE_EXTRA_CA_CERTS`, `testnet.fastz.cash:443`, and two confirmations. Verify the public deployment separately. [Implementation](../lib/zecdInvoices.ts) · [Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md)

## Product acceptance by rule

Verified rubric weights against the [organizer FAQ](https://buildz.cash/#faq) on 2026-12-19 UTC. Functionality (30%), Use of Zcash (25%), and Usefulness and creativity (20%) total 75%. Category VI names both wallet interoperability and off-chain disclosure. The combined workflow lets a developer prepare a support artifact and resolve a payment defect in the same session. Establish the comparative benefit with V1 and V7 before making an originality claim.

| Rule | User decision and invariant | Evidence required beyond the fixed corpus |
|---|---|---|
| F1.1 / I01 | Stop publication, create a local redacted copy, and rerun. The original and copy remain separate, and a mixed log retains the payment finding after masking. | FT01a independent labels, false-block and missed-secret counts, and browser outgoing-request capture. |
| F1.2 / I02 | Review the remaining addresses, memo, or identifiers before sharing. Address co-occurrence on the same line shows possible disclosure. | FT01a same-line and separate-line controls, and a reviewer check that users understand the warning without inferring ownership. |
| F1.3 / I03 | Correct the payment request while preserving the intended payee, memo, and amount. A parameter without a matching recipient at its index blocks the URI. Distinct payment findings retain their line positions. Reveal and select the affected line in the editor, confirm the intended amount externally, and rerun. C08 checks viewport visibility and selection after wrapped lines and after redaction. The receipt-free local result for an isolated link identifies its scope and keeps the redacted log available. Review the recipient and amount before generating the QR. W5 supplies versioned examples under the duplicate finding. That detail runs the public W5/W1 examples through the browser SDK. C08 checks actual outcomes, zero requests, and preservation of the active editor and verdict. C08 also exercises strict CLI output separately. | FT01b independent ZIP-321 decisions and a decoded QR byte comparison for a passing URI. Record wallet versions for wallet-specific claims. |
| F1.4 / I04 | Choose the right network and review TEX funding constraints or Sapling epoch warnings. | FT01b independent ZIP-320 vectors and epoch boundary cases. A versioned wallet run is required to claim a wallet can fund the request. |
| F1.5 / I05 | Decide whether to use the selected node. Keep the local verdict through a timeout and show fallback provenance. | FT01c compare same-network reference nodes at a common height, preserve incomplete results, and check a separately consented Testnet transaction against an independent source. |
| F2.1 / I06–I08 | Confirm price and codes, pay once, use an actionable regression step, and reopen the report. | FT02 independently verify the invoice output and confirmation threshold, correlate inference start with the first eligible observation, recover on a fresh instance, and reconcile final provider usage. Measure whether the report adds a regression step beyond F1. The current UI displays the returned order cost. Use provider accounting for any charge outside that order before reporting total incident cost. |

The shared local entry point is M00 through the worker, SDK, CLI, and CI. The deployed service uses only the two serverless handlers mapped above. The historical Testnet run exercised actual payment and inference with a CLI wallet and a local API. Its working tree was unpinned. The frozen forward tests and comparative usefulness study are open. [Prior Testnet run](../evidence/forward/2026-12-19-testnet-zecd.md) · [Comparative study](USEFULNESS-AND-CREATIVITY.md)

## Independent assertions and evidence limits

Expected results in the new capacity checks use literal findings, exact amounts, and provider observations. The tests exercise the local audit entry and serverless handler. They control the external responses and cannot establish live behavior by a wallet, chain, or provider.

| Criteria | Business invariant and new assertion | Outstanding evidence |
|---|---|---|
| Functionality (30%) and Usefulness and creativity (20%) | I01–I03. Exact masked artifact preserves the complete broken URI. A second check still blocks with the same payment error. The explicit intended URI passes on Testnet and fails on Mainnet. | Blinded FT01 labels, participant completion time, payment details preserved by participants, and next-action selection. |
| Use of Zcash (25%) and Functionality (30%) | I06. A missing, underconfirmed, underpaid, overpaid, duplicate, inactive, nonexclusive, or late output results in zero inference calls through the handler. | FT02 output attribution, wallet QR interpretation, provider exclusivity and recovery on distinct runtime instances. |
| Functionality (30%) and Privacy and security (15%) | I07–I08. Rejected delivered advice stays withheld. Its reported cost and original order remain available on subsequent checks without another purchase. | Provider ledger reconciliation including errors and refunds, and an independent usefulness judgment on actual advice. |
| Code and documentation (10%) | Assertions run through the documented test command with no provider credentials. | Judge reproduction on a clean checkout and exact submission SHA. |

F1.3 / M03 / I03 / C08 also connects W5 to application output through the optional stdin CLI `--require-uri` check. The README documents this check. The local CLI applies the single-link shape requirement and then delegates to the same SDK. FT01b can independently test whether a developer can attach this check to a generator's output.

The F1.3 W5 detail presents the W1 positive control for the same pinned versions and entry paths. The result is scoped to import and remains separate from M00, M05 and F2. C01 checks both control rows and FT01b covers the evidence replay. [Checkout scope](USEFULNESS-AND-CREATIVITY.md#category-vi-scope-decision--checkout-release-checks)

## Checkout release decision trace

The decision rows below refine existing IDs. C cases are capacity acceptance, FT cases are independent plans, and UTC observations are linked separately.

| Decision | Feature, rule, invariant | Validation and evidence |
|---|---|---|
| Prepare an artifact for sharing | F1.1/F1.2 · M00–M02 · I01/I02. A supported secret blocks and is masked in a copy. Residual metadata and payment defects remain reviewable. | C01–C04, C07, FT01a, UC01. |
| Review checkout and walletd support excerpts | F1.1/F1.2 · M01/M02 · I01/I02. Scoped `VK` masking preserves the URI and flags invoice and gateway IDs by category. | C01/C03 and UC01. The separate FT01a data collection remains open. |
| Review sourced support formats | F1.1/F1.2/F1.3 · M01/M02/M03 · I01/I02/I03. Mask the supported login session marker, flag an invoice database address and walletd scan ID, and keep the missing recipient blocked after masking. | C01/C03 and UC01. FT01a independent replay is planned. [Public artifacts](USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc) |
| Review mixed checkout logs | F1.1/F1.2/F1.3 · M00–M03 · I01–I03. Scan the full supported input, preserve the late duplicate-amount finding after masking, and review metadata separately from scan or transport failures. | C01/C03 and UC01. The FT01a/b study measures lost context from fixed windows. [Mixed logs](USEFULNESS-AND-CREATIVITY.md#mixed-checkout-logs-and-excerpt-size--december-19-2026-utc) |
| Correct a request before release | F1.3/F1.4 · M03/M04 · I03/I04. Reject ambiguity and wrong network. Preserve the user's intended fields and encode only the reviewed URI in the QR. | C05–C12, FT01b, UC01. |
| Interpret wallet behavior | F1.3 · M03 · I03. Match evidence to fixture, build, platform, network, entry path and stage. W5 and W1 are public import observations. | C01 and UC13 validate display. FT01b plans an independent replay. [Original observation](../evidence/forward/2026-12-19-category-vi-checkpoint.md) |
| Check generator output | F1.3 · M03 · I03. Strict single-URI mode returns 0 only for a passing supported link, 1 for BLOCK or WARN, 2 for UNKNOWN or unsuitable input. | C08 and UC14. FT01b plans independent setup and replay. |
| Verify the rendered checkout QR | F1.3 · M03 · I03. Browser canvas or CLI PNG pixels feed `checkoutQr.ts` and the shared M03 order fields. Amount and memo drift block. Raster metrics are advisory. | C08 runs the rendered transition, memo and network defects, dense QR, repair, upload and CLI results. FT01b independent merchant replay remains open. |
| Check order intent | F1.3 · M03 · I03. The browser and CLI call the same SDK comparator for recipient, integer zatoshis and decoded memo. | C08 field mutations and browser recovery from a mismatch. FT01b independent replay is open. |
| Run the checkout release job | F1.3 · M03 · I03. The wrapper passes successful Testnet generator stdout to the strict reference check. | C08 producer exit, empty output, duplicate amount, amount mismatch and passing control. FT01b independent replay is open. |
| Check required wallet routes | Planned F1.3 · M03 · I03. Require matching observations for every required import route. | Planned FT01b extension. |
| Decide whether to investigate an endpoint | F1.5 · M05 · I05. Apply two independent references, report observed target fields with a reason when verification is incomplete, and preserve both target and fallback provenance. | C13–C15, FT01c, UC05/UC06. |
| Investigate an already submitted payment | F1.5 · M05 · I05. Begin with an empty transaction ID. Consent authorizes one POST to the selected target. Inclusion preserves the independent order verdict. | C15 and UC06. FT01c independently confirms an observed Testnet transaction. |
| Get and reopen additional guidance | F2.1 · M06/M07 · I06–I08. Require exclusive verified payment, preserve entitlement and count all charged attempts. | C16, FT02, UC07–UC12. Comparative value of the advice is open. |

[Capacity acceptance](capacity-tests.md) · [Forward plans](forward-tests.md) · [Use cases](USE-CASES.md) · [Local candidate verification](USEFULNESS-AND-CREATIVITY.md#w5w1-display-verification--december-19-2026-utc)

F1.2 / M02 / I02 extends C03 and FT01a with the contextual support-ticket fixture
in `tests/fixtures/examples.ts`. C01 checks the browser redaction and recheck
while W5 stays blocked. C08 covers the strict isolated payment check.

C01 / C03 verifies the F1.2 metadata detail can select its original source
line in the locally redacted working copy. The paired F1.2 / F1.3 study scorer
checks residual exposure, preservation of the reproducer, amount deviation
and strict CI behavior. This scorer is separate from the application verdict.

The checkout incident walkthrough spans M00–M07 and I01–I08 using existing
C01/C03 (secret and same-record metadata), C08 (URI, order and QR), C12 (TEX),
C15 (server failure) and C16 (report consent). It exercises the local worker
and both existing API entry points. FT01a–c and FT02 remain the independent
forward tests. [Walkthrough](USE-CASES.md#two-minute-checkout-incident-walkthrough) ·
[Sources](USEFULNESS-AND-CREATIVITY.md#checkout-incident-source-review--2026-12-19-utc)

### Incident triage

| Input | Path | Coverage |
|---|---|---|
| Critical Leak | F1.1/F1.2 · M00–M02 · I01/I02 · privacyScanner → incident → IncidentReview export | C01–C04, FT01a |
| Metadata Correlation | F1.2/F1.5 · M02/M05 · I02/I05 · incident → NetworkStatusPill → GET /api/network → networkReadiness | C03/C13–C15, FT01a/c |
| Compatibility Fail | F1.3/F1.4 · M03/M04 · I03/I04 · compatEngine → address → IncidentReview | C07–C12, FT01b |
| Optional guidance | F2.1 · M06/M07 · I06–I08 · IncidentReportCard → POST /api/ai-report | C16, FT02 |

[Inputs](../tests/fixtures/incidents.json) · [Rules](MATH-SPEC.md#incident-triage)

C01 covers unlabeled English BIP-39 and HTTP credentials through M01.
C08 and G28 cover indexed ZIP-321 recipients through M03 and M04.
The release comparator retains single-order semantics. FT01a/b still
require independently collected samples and versioned wallet evidence.

### After-scan actions

| Action | Trace | Acceptance |
|---|---|---|
| Export a support log | F1.1/F1.2 · M00–M02 · I01/I02 · `IncidentReview.supportLog` | C01/C03, FT01a |
| Wallet import coverage | F1.3/F1.4 · M03/M04 · I03/I04 · `WalletMatrix` and W1/W5 | C08/C12, FT01b |
| Get a fix | F1.1/F1.3/F1.4 · M01/M03/M04 · I01/I03/I04 · `IncidentReview` examples. F2.1 · M06/M07 · I06–I08 · existing paid review. | C01/C07/C08/C12/C16, FT01a/b and FT02 |
| Compare servers | F1.5 · M05 · I05 · `App` comparison view → `NetworkStatusPill` → GET `/api/network` | C13–C15, FT01c |

F2.1 / M06–M07 / I06–I08. `api/ai-report.ts` labels retryable payment and
report phases. `IncidentReportCard.tsx` coalesces manual checks with an
in-flight background request. C16e/f covers phase labels and retry pacing.
FT02 retains independent verification of payment, provider order identity
and final cost, including charged retries.

F1.1 / M01 / I01 / C01 now exercises structured English mnemonic and
authorization formats. The capacity case compares exact masked copies
and CLI-safe output. The browser case pairs both format variants with an
independent ZIP-321 defect and checks for zero outgoing requests. The
FT01a independent labelling requirement remains applicable.

F1.1 / M01 / I01 extends C01 with HAR name/value records and escaped HTTP
credentials. M00 receives the complete local input. The worker and SDK use
the same raw spans as the CLI and CI. M03 still evaluates the payment URI in
the working copy. See FT01a for the independent format replay.

The replay pack links F1.3 / M03 / I03 / C08 to the FT01b W1–W7 QR vectors and
separate wallet import routes. F1.5 / M05 / I05 / C13–C15 link the local
measurement runner to FT01c. F2.1 / M06–M07 / I06–I08 / C16 link the anonymous
preview check and the separate paid-session recovery to FT02.

### Checkout log to screenshot

F1.1/F1.3/F1.4 · M00–M04 · I01–I04 · C01/C08. Browser worker preflight
masks the known key. `checkoutFromLog` compares the logged renderer and order
locally. An explicit handoff carries the expected URI into `CheckoutQr`,
which compares an independently supplied image. M05–M07, I05–I08 and C13–C16
retain their existing consent and transport paths. FT01a/b cover independent
redaction and checkout evidence. FT01c and FT02 retain their separate scope.
