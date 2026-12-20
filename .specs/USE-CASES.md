# Use cases · Browser acceptance

| Review path | What to verify | Evidence |
|---|---|---|
| Checkout · UC14 | A valid link can accompany a stale QR. Repair and recheck the displayed image. | [Mismatch](../evidence/screens/compose-stale.png) → [Match](../evidence/screens/compose-fixed.png) |
| Privacy · UC01 | Mask the secret while retaining the payment defect. | [Original](../evidence/screens/compose-private.png) → [Copy](../evidence/screens/compose-redacted.png) |
| Payment · UC11 | Reopen a verified Testnet report on a second process. | [Local paid run](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) |

[Scenario matrix](#scenario-matrix) · [Rule map](TRACEABILITY.md) · [Docker results](../evidence/verification/2026-12-20-compose.md) · [Official rubric](BRIEF.md#how-are-the-projects-scored)

## Category VI review · December 20, 2026 UTC

Internal estimate for the [Docker walkthrough](../evidence/verification/2026-12-20-compose.md) on `7c77bff`. The [rubric](BRIEF.md#how-are-the-projects-scored) gives **80/100** if each area earns 4/5.

| Area | Points | Evidence and remaining uncertainty |
|---|---:|---|
| Functionality | 24/30 | The browser and CLI distinguish a valid link, stale pixels, repaired pixels and unreadable input. The paid recovery evidence comes from an earlier local build. |
| Use of Zcash | 20/25 | ZIP-321 field checks, TEX funding rules and [different W5 imports](../evidence/forward/2026-12-19-category-vi-checkpoint.md) support the workflow. Physical camera coverage is open. |
| Usefulness and creativity | 16/20 | The stale amount exposes a concrete 0.07 TAZ shortfall. The [study](USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research) still needs independent merchants and baseline times. |
| Privacy and security | 12/15 | Offline checking, residual metadata and consent boundaries have regression coverage. Provider retention and deployment access remain trust assumptions. |
| Code and documentation | 8/10 | The one-command setup and four visible decisions were reproduced with a fresh volume. Cold downloads and an independent operator run remain open. |

[Wallet Devtools](https://forum.zcashcommunity.com/t/zcash-community-grants-zcg-meeting-minutes-11-23-2026/59650/1) proposes in-app payment diagnostics. [Zec App](https://forum.zcashcommunity.com/t/zec-app-is-coming-soon/56605/4) describes ZIP-321 generation and scanning. Guard demonstrates a separate trusted order checked against a merchant screenshot in CI, followed by local log repair. These are ecosystem comparisons. The public sources checked on December 20 did not establish the competition field.

A 3/5 for usefulness brings the estimate to 76. A 5/5 for functionality brings it to 86 with the other scores held at four. At equal totals, Use of Zcash takes precedence, followed by Functionality. The strongest additional evidence would pair a merchant capture before and after a real renderer fix with versioned wallet-camera observations and a timed manual comparison.

## Two-minute checkout incident walkthrough

| Time | Action | Expected decision |
|---|---|---|
| 0:00–0:30 | Open **Payment and log → Seed and checkout error**, create a redacted copy, and review line 4. | The public test mnemonic and fake UFVK are masked. The client address and timestamp remain for review, and line 5 still has two amounts. |
| 0:30–1:05 | Check the payment link separately, keep the amount from the reference order, and recheck. Use **Build a payment link** from an empty editor or **Verify checkout QR** for the rendered checkout. | The corrected link passes. A stale QR still fails the independent order comparison. The indexed preset shows a Sapling warning and no matching import record. |
| 1:05–1:25 | Select **TEX withdrawal** and expand **Recipient and receiver types**. | The receiver is transparent P2PKH. The sender needs transparent funding under ZIP-320. Wallet funding and actual pool selection require separate evidence. |
| 1:25–1:40 | Select **Unexpected walletd height**, then authorize **Check network**. | The server result is independent of the pasted log. In the capacity replay an RPC timeout yields UNKNOWN and the local finding remains. |
| 1:40–2:00 | Return to the incident and open **Get an optional AI report**. Review the price, network and codes. | Availability and pricing are checked before purchase. On a verified deployment, allow time for Testnet payment and report recovery beyond the two-minute walkthrough. |

The browser capacity scenario uses controlled responses for the RPC timeout and
disabled purchases. The [historical Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md)
covers actual payment and inference under its documented setup. [Forward plan](forward-tests.md)

<details>
<summary>More examples and rehearsal steps</summary>

### UC01 / UC05 / UC13 incident replay

1. Select **Critical Leak**. Review the two matches, open the export preview,
   download the reduced log and verify the customer and key values are absent.
   Create a working copy and inspect the remaining memo risk.
2. Select **Metadata Correlation**. Follow the lookup pair on lines 2 and 3.
   Open the server panel from the timeout on line 4 and choose **Compare
   public servers**. An incomplete result must stay out of the recommendation.
3. Select **Compatibility Fail**. Inspect the invalid memo, TEX funding rule
   and planned public output. Filter the wallet table. The Node.js encoding
   example applies only to recipients that support memos.

[Fixture data](../tests/fixtures/incidents.json) · [Acceptance](capacity-tests.md#incident-triage-acceptance-criteria)

### Judge rehearsal

At 1366 × 768, paste a synthetic HTTP request with a Bearer credential and
run **Check**. Create a redacted copy and verify that the credential value
is gone. Repeat with a public English BIP-39 test vector without a field
label. Load **Indexed payment and memo** and show the Sapling warning and
wallet import evidence. Open **Verify checkout QR**, select **Stale QR
after order change**, replay Order A and switch back to B. Check the image before and after repair. In the web build, use **Get an optional AI report** to show the finding
codes, consent and Testnet price. The recorded paid run covers verified
payment, inference and recovery on a second process.
[Paid Testnet evidence](../evidence/forward/2026-12-19-ft02-browser.md)

</details>

## Scenario matrix

Each result applies to its recorded build and input. Controlled API responses exercise UI behavior. UC11 records actual payments. [Forward plans](forward-tests.md) track independent acceptance.

| ID | User action | Acceptance criterion | Evidence and limits |
|---|---|---|---|
| UC01 · C01, C06 | Open the app, disconnect, scan the mixed log, redact, correct the URI, and rerun. | Secret masked. Duplicate amount remains blocked. Corrected URI passes and generates a local QR. | Passed both viewports. No HTTP requests in the observed interval, excluding the icon asset. |
| UC02 · C01–C12 | Check all 30 golden cases with their declared networks. Isolate the URI from redacted G30. | Exact statuses and finding codes, including the remaining duplicate amount. No horizontal page overflow. | 60/60 checks and zero API requests. The standalone Worker, SDK, and CLI matched the corpus. |
| UC03 · C02 | Run 100 checks of 256 KiB synthetic input per viewport. | p95 from click to visible result below 3 s. | 163.5 ms desktop and 165.8 ms mobile. |
| UC04 · C01, C06 | Open DevGuard.html from disk and scan a duplicate amount. | Offline Worker returns a specific BLOCK explanation. | Passed both viewports. |
| UC05 · C13–C15 | Consent to network verification, observe a gRPC timeout with HTTPS fallback, and return to F1. | No request before consent. GET sends network and server ID. Preserve timeout, fallback source, and local BLOCK. | Passed with substituted API responses. Vitest exercised agreement and conflicts. Live FT01c remains open. |
| UC06 · C15 | Enter invalid and valid manual txids, then provide consent. | Editing resets consent. One POST carries the txid in the body. Clear input after the request. | Passed both viewports with MINED, MEMPOOL, OFF_CHAIN, UNKNOWN, and missing status fixtures. |
| UC07 · C16a | Open an unavailable payment panel, then inspect a Testnet panel and consent. | No order POST while unavailable. Valid POST includes approved codes, priorities, version, and network. | Passed both viewports with substituted responses. The standard Playwright test checks the exact body. |
| UC08 · C16b–c | Request invoice, underpay, and close an expired invoice. | Render the Testnet QR and 0.0005 TAZ URI for a valid invoice. Hide the QR on underpayment. Allow eligible close. | Passed both viewports with substituted responses. Independent wallet decoding remains open. |
| UC09 · C16c–f | Observe confirmation, delay, generation, review, and the completed report. | Continue checking the same order. Show priority, impact, fix, regression test, and cost. Preserve F1. | Passed both viewports with substituted responses, advice, and cost. |
| UC10 · C16d–e | Leave the report, reopen it, close it, then try reading again. | Reopen through read. Clearing the session leads to EMPTY and payment reconciliation guidance. | Passed both viewports with substituted responses. |
| UC11 · FT02 | Pay a real Testnet invoice, receive a report, then recover on a separate instance. | One confirmed output, same Overpay order, repeatable reading and cost. | A prior live API run paid 0.0005 TAZ and recorded $0.00026 in Overpay cost. A separate [local browser run](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) cost USD 0.000222. Public FT02 remains open. [Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md) |
| UC12 · FT01a, FT02 | Compare manual and Guard workflows, then identify an additional action from the paid report. | Measure time, missed issues, prompts, and incremental paid value. | Open. The synthetic flow shows what remains to fix after redaction. The [assisted pilot](USEFULNESS-AND-CREATIVITY.md#moderated-chrome-pilot--december-19-2026-utc) did not establish a benefit. [Study method](USEFULNESS-AND-CREATIVITY.md#usefulness-study) |
| UC13 · C01, FT01b | Open the duplicate-amount detail and review W5 and W1 on both builds. | Both control rows and the import-stage limit are visible. | Display passed both viewports on the local candidate. Wallet results retain their original observation date. |
| UC14 · C08, FT01b | Run W5 and W1 in the duplicate detail without changing the editor. Check [generator output](../OPERATIONS.md#ci-and-typescript) and the [rendered QR](capacity-tests.md#c08--rendered-checkout-qr-acceptance) independently. | W5 blocks, W1 passes. Stale pixels block even with a valid link. Valid Testnet output returns 0. Duplicate amount and wrong network return 1. Empty, log-only and multiple links return 2. Output omits the input. | Automated C08 passed both viewports. Independent generator setup remains open. [Candidate verification](USEFULNESS-AND-CREATIVITY.md#w5w1-display-verification--december-19-2026-utc) |
| UC15 · C01/C03/C07, FT01a | **Critical Leak → Get a fix** | Show an Express example with a fixed event and status. Preserve the protected preview without API calls. | [Playwright](../tests/browser.spec.ts) checks the UI. The developer must apply the snippet and recheck the resulting log. |

## Local fixes and report recovery

UC15 covers the free fix. For UC09, lose the invoice response and select **Check report payment**. The browser distinguishes transport failure from REVIEW, recovers through `read` and shows any known charge. C16d–f test rejected advice and order retention. [Recovery cases](capacity-tests.md#c16cf--review-and-same-invoice-recovery)

UC09 status refresh. With an existing unpaid invoice, **Check the same
order** displays the last successful check time even if the state stays
pending. When the gateway sees payment, the UI distinguishes waiting for
confirmations. A transport failure on `check` preserves that retry action.

UC07–UC09 label the report invoice separately from the free fix and the
checkout QR. The consent view quotes the configured price before creating
the invoice. **Check report status** replaces **Check report payment**
after the payment is verified.

## Earlier runs and team estimates

<details>
<summary>December 19 browser environments, internal rubric estimates and reruns</summary>

These scores were provisional team estimates for earlier work. The organizers assign the final score.

The historical acceptance run used revision `57b50022484e03e293802d14101601d9b62e6ee3` on December 19, 2026 UTC. Node 24.21.0, Chrome 155.0.8059.39 headless, Playwright 1.64.0, and a local Vite production preview. Viewports were 1440 × 945 and 375 × 815. Standalone SHA-256 was `de12fbdf20ed28c96b8799a5716d87f34ef0429b073a38ee0a2d39ff70bd5b2b`.

## Jury Rubric Assessment

Historical team assessment based on the demonstrated evidence. [Official scoring rubric](BRIEF.md#how-are-the-projects-scored)

| Criterion | Score | Evidence and remaining gap |
|---|---:|---|
| Functionality · 30% | 3/5 | Local flow and substituted F2 branches passed. A repeatable live browser report on a judge-accessible build is pending. |
| Use of Zcash · 25% | 3/5 | ZIP-321, TEX, networks, and a live Testnet payment are demonstrated. Independent wallet QR reading and live windows are pending. |
| Usefulness and creativity · 20% | 3/5 | One input demonstrates the two defects and the effect of successive fixes. Comparative time and paid value remain unmeasured. |
| Privacy and security · 15% | 4/5 | Offline behavior, scoped consent, API boundaries, and retry risks are tested. A deployment-level audit remains open. |
| Code and documentation · 10% | 4/5 | Build and test commands are reproducible in the workspace. Independent clean installation and live Preview validation remain open. |

Weighted assessment **65/100**.

## Verification Record

### Category VI jury review · December 19, 2026 UTC

Reviewed clean commit `69707df45c08fbdb099ee4d8be29f43583fb9974` against the
[official rubric](https://buildz.cash/#faq) and
[Category VI brief](https://buildz.cash/category/developer-tools-infrastructure).
Node 24.21.0, pnpm 10.33.1, Playwright 1.64.0 and Chrome 155.0.8059.39 headless.
Standalone SHA-256
`36a5e23d0c114dcc3e39e3115a4d30fdeba5ea7a36dccd5c07e1fc46bb357170`.

- `pnpm run build` succeeded and `pnpm run test:bundle` matched all 30 vectors.
- `pnpm test` passed 114 cases and `pnpm run test:checkout` returned PASS after
  rerunning with permission to spawn child Node processes. The sandboxed run
  had blocked process creation.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 28 checks
  in 48.8 seconds. At 256 KiB, click-to-result p95 was 122.2 ms desktop and
  126.5 ms at the mobile viewport, with 100 measurements per viewport.
- Both viewports masked the synthetic key offline, retained the duplicate
  amount finding, and restored the redacted log after isolated link repair.
  A syntactically valid URI with the wrong order amount blocked QR and copy.
  The corrected order enabled QR, and a separate online test decoded the
  original URI exactly. Live RPC, a new paid order, and public submission
  access were outside this run. Network and paid browser branches used
  substituted responses. Prior wallet and paid evidence retain their
  original revisions.

The team’s Category VI estimate for `69707df` was **76/100**. Functionality 4/5, Use of Zcash 4/5,
Usefulness and creativity 3/5, Privacy and security 4/5, and Code and
documentation 4/5. The checkout workflow is reproducible and uses a
versioned wallet discrepancy. Comparative developer outcomes and independent
labels remain open. The local checkout had no Git remote configured, so
judge access to the submitted SHA was unverified.

The December 19 UTC judge walkthrough records mobile and desktop layout,
primary-action visibility, keyboard and touch use, a live incomplete
network observation, and a simulated report UI flow.
[Browser audit](../evidence/verification/2026-12-19-judge-browser-audit.md)

The historical run passed the build, 61 Vitest tests, 30 bundled Worker vectors, and eight Playwright cases. On mobile, the input precedes the result and report vertically. The completed report has two nearby ways to return. The initial supplemental txid test used an exact text selector that missed the network button. The rerun used the button role and passed on both viewports.

The English localization was verified separately using Node 24.21.0 and Chrome 155.0.8059.39. The build passed, Vitest passed 61 cases, the Worker matched 30 vectors, and eight desktop and mobile Playwright checks passed. The English standalone build has SHA-256 `5d61b3c0e627025250c2b788cd53b4b4982dab9ab7c49641a6c6b1addc7e9052`. The historical p95 and payment results above apply to their original builds.

The English preflight, invoice, and report were also checked for horizontal overflow and Cyrillic text in both viewports. The invoice and report used synthetic API responses. They used local screenshots captured during the run.

UC14 also covers the optional independent checkout reference. A valid emitted link with a different recipient, amount or memo blocks the job. The paired study is a separate FT01b measurement.

UC01, UC06 and UC14 form the checkout investigation walkthrough. Start with a support log and keep the original private. Mask recognized secrets, review remaining metadata and isolate the failing link. After correction, compare the emitted link with the independent order in the browser and attach the CI gate to the generator. If a wallet already submitted a transaction, use the separate consented transaction lookup to investigate inclusion. A mined observation does not resolve an order mismatch.

The editor always offers synthetic Testnet examples for UC01 and UC14, highlights the chosen example, and clears that selection with Clear. **Checkout bug** runs the mixed artifact and retains the synthetic order for comparison. **Wrong order amount** runs the URI and order checks immediately. **Walletd timeout** reviews metadata from a static log with no live network lookup. These choices are also available in the standalone file.

Observed December 19, 2026 UTC with Node 24.21.0 on working changes based on `f8bebf90c58933a2a368daf61d78ee3ddfb387f8`. The web walkthrough started from **Checkout bug** on both viewports. The standalone walkthrough ran **Walletd timeout** and **Wrong order amount** with the expected warning and block. The build, 111 tests, 20 browser tests, checkout gate and all 30 bundled comparisons passed. Standalone build SHA-256 `a580b2215ce363f6334cf109d5fc4acaca4400123681f3dd106eea8ff8760b46`.

Observed December 19, 2026 UTC on working changes based on `f8bebf90c58933a2a368daf61d78ee3ddfb387f8`, with Node 24.21.0 and Chrome Headless Shell 156.0.8078.4. The standalone build SHA-256 was `78020e1d2eeaaca2a134717dd0f4b2071d788ff098d739a706e044ffe0d3f8d1`. `pnpm test` passed 110 tests, `pnpm run build` and `pnpm run test:checkout` succeeded, and `pnpm run test:bundle` matched 30 cases. `pnpm run test:browser` passed 20 tests and recorded p95 of 98.1 ms desktop and 102.7 ms mobile at 256 KiB. The new walkthrough used synthetic order and log inputs and one substituted transaction-inclusion response in each viewport. No live transaction was submitted or looked up for this walkthrough.

UC01 support-ticket extension. Open the synthetic case with a viewing-key field,
a duplicate-amount URI, and transaction, network and payment metadata. Create a
redacted copy and verify the remaining categories and line numbers. Isolate
the payment link, correct the amount against the intended order, and run the
strict CLI. Returning to the log restores the redacted working copy for review.

The BTCPay-inspired fixture replay used Node 24.21.0 and Chrome Headless Shell 156.0.8078.4 on December 19, 2026 UTC. Working tree base `f8bebf90c58933a2a368daf61d78ee3ddfb387f8`; standalone build SHA-256 `e8fc38c5ba6af85cde0e83684cb09031aa2e96a763a5256a22e92faef00ee070`. The checkout excerpt yielded BLOCK before and after redaction, and the walletd excerpt yielded WARN for the request ID. `pnpm test` passed 111 tests, `pnpm run test:browser` passed 20 tests, the build succeeded, the bundle matched 30 cases, and `pnpm run test:checkout` returned PASS. The p95 at 256 KiB was 97.6 ms desktop and 104.1 ms mobile. The excerpts and the browser transaction response were synthetic.

### UC01 · Public-format publication review

From the empty editor, open the source notes and choose **ZGo login QR**.
Create a redacted copy and confirm that the missing-recipient block remains.
Clear the editor and choose **Invoice database error**. The review action
selects the database detail, where the address can be removed without deleting
the HTTP failure or constraint name. **Walletd transaction scan** identifies
the ID for manual removal before public posting. All three artifacts are
synthetic. [Source and fixture comparison](USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc)

</details>
