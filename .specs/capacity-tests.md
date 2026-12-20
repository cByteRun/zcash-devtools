# Capacity Tests · C01–C16

Use independently sourced ZIP vectors, labeled synthetic secrets, and deterministic provider fixtures. Include inputs near each boundary. Keep fixed-corpus outcomes, observed timings, and future live test results separate. [Traceability](TRACEABILITY.md) · [Fixtures](../tests/fixtures/) · [Forward tests](forward-tests.md)

[Rendered QR](#c08--rendered-checkout-qr-acceptance) · [Mobile](#c08--mobile-checkout-presentation) · [HAR](#c01--har-and-escaped-authorization) · [Server comparison](#c13c15--server-comparison-evidence) · [Paid recovery](#c16cf--review-and-same-invoice-recovery) · [Recorded runs](../evidence/README.md)

| ID | Test input or action | Expected outcome |
|---|---|---|
| C01 | Synthetic key, WIF, and seed fields in logs, JSON, and environment fragments. Include one duplicate amount and a check with the browser offline. | BLOCK / SECRET_PATTERN. Copy masks the secret and remains idempotent. Duplicate amount stays visible. No input leaves the tab or is queued for reconnect. |
| C02 | Clean input, high-entropy identifier, AAAA, ABAB, blank input, 256 KiB boundary, Worker failure. | Clean PASS, entropy alone is insufficient, 0 and 1 bit/byte, blank input disabled, oversize rejected, Worker failure UNKNOWN. Browser target p95 ≤ 3 s over 100 runs per size. |
| C03 | Transparent and Unified Addresses in one record and in separate records. | Co-disclosure warning for the same record only. Metadata warnings remain where applicable. |
| C04 | Log with URL, memo, address and txid, then a manually cleaned copy. | WARN / LOG_METADATA, then PASS if clean. Zero explorer lookups. |
| C05 | Valid one-recipient ZIP-321 with amount 050, 0.0005, 21000000, or omitted. | PASS and correct integer conversion, or amount absent. |
| C06 | Duplicate, .5, 50., excess precision, supply limit exceeded, amount plus req-asset. | BLOCK / INVALID_URI without substituting a value. |
| C07 | Base64url memo with 512 or 513 decoded bytes, padding, invalid alphabet, transparent recipient. | First compatible case passes. Other cases BLOCK / INVALID_MEMO. |
| C08 | Unknown required field, unknown optional field, valid two-recipient URI, and unmatched indexed or unindexed amount. | BLOCK, PASS, PASS for [G28](../tests/fixtures/golden.json), and BLOCK / INVALID_URI respectively. The order comparator requires one unindexed recipient. A matching indexed address may follow its amount. |
| C09 | Independent valid TEX vectors on both networks. | 20 decoded bytes and WARN / TRANSPARENT_INPUTS_REQUIRED. |
| C10 | Corrupted TEX checksum, invalid length, other network. | Encoding or length BLOCK. Valid TEX on wrong network gives WRONG_NETWORK. |
| C11 | Supported transparent and Unified formats, damaged encoding, valid unsupported format. | Supported valid inputs pass, damaged forms block, unsupported scope is UNKNOWN. |
| C12 | Direct Sapling recipient one block before and at NU8 on both networks. | Before activation no NU8 warning. At activation WARN / NU8_SAPLING_DEPRECATED. |
| C13 | Independent matching snapshots before and after activation, lag 10 and 11, target network, branch or hash conflict. | Within lag threshold PASS if fully verified. Beyond threshold WARN. Proven conflicts BLOCK. |
| C14 | Missing data, zero height, ambiguous activation, same operator, spread 2 and 3, age 60 and 61 s, conflicting reference hashes. | Allow 2 blocks and 60 s at boundary if otherwise complete. Insufficient and conflicting reference data yield UNKNOWN. |
| C15 | RPC time-out or transport failure, fallback response, disallowed target, manual consented txid and local secret. | Keep local BLOCK and label partial fallback. Reject bad target before RPC. Send valid txid once to the chosen endpoint only. |
| C16a | Extra fields, secret or txid as a code, foreign Origin, invalid content type, large request, HTML in model output. | Reject invalid requests before paid calls. Valid requests transmit approved fields only. Reject unsafe output. |
| C16b | Testnet invoice for 50,000 zatoshis, independent QR decoding, amount or recipient mismatch. | QR matches the approved URI or is withheld. Mainnet is off by default. |
| C16c | Underpayment, network mismatch, k−1 and k confirmations, late and disputed payments. | No inference before valid allocation. Exact qualified output yields PAID. Disputes require REVIEW and expired unpaid invoices yield EXPIRED. |
| C16d | Concurrent checks on separate instances, repeated output, other invoice, forged or foreign session. | One allocation, one external order key, repeatable read, no access for an invalid session. |
| C16e | Lost response, fresh instance, 409, 422, invalid advice, expired session. | Restore using the original key and body. Wait on 409 and reconcile invalid or expired outcomes without a duplicate charge. |
| C16f | Costs $0.015 and $0.005 with $0.10 hypothetical Mainnet revenue, plus Testnet and unknown-cost cases. | Cost $0.02, net $0.08 and margin 80% only when applicable. No invented margin. An invalid delivered report retains its known usage cost and order in REVIEW. Repeated checks only read the same provider order. |

## Documentation replay · 2026-12-20 UTC

Source `a31c5a33b3b6227af62dfc70031fecc59d038ff6` · Node 24.21.0 · pnpm 10.33.1 · Chrome 155.0.8059.39. Documentation changes only.

| Check | Observed |
|---|---|
| C08 · [G28](../tests/fixtures/golden.json) through the [SDK](../src/engine/sdk.ts) | `inspectPayment` returned PASS with no findings. Comparing the same indexed URI against itself with `comparePaymentOrder` returned `null`. The single-order comparator cannot establish a match. |
| `pnpm test` and `pnpm run test:checkout` | 128 tests passed. The Testnet generator matched its independent order. |
| `pnpm run build` and `pnpm run test:bundle` | Build passed with a Vite chunk-size warning. 30 Worker matches. Standalone SHA-256 `bbcef1b886ba165e75d05b311e00fa025a31baed8e1942b78c7167cda20629e9`. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 53 passed. The mobile-only focus test skipped desktop and passed on mobile. At 256 KiB, p95 was 125.0 ms desktop and 132.0 ms mobile (100 samples each). Dense QR p95 was 23 ms and 21 ms (20 samples each). |

Mobile uses viewport emulation. This replay used installed dependencies and controlled API responses. It adds no live wallet, network, payment or participant observations.

## C01/C08 · Public reproducer download

With the browser offline, open Checkout bug, create a redacted copy and open the support export. Download the synthetic reproducer and assert the exact fixed diagnostic and W5 URI. Execute the downloaded regression script from the repository root. Require exit 1 with INVALID_URI for W5, exit 1 with an amount mismatch for the valid wrong-order control, and exit 0 for W1. Then isolate and repair the original synthetic payment link in the browser and require PASS.

Observed December 20, 2026 UTC on working changes based on `6d7c67d`. Node 24.21.0, pnpm 10.33.1 and headless Chrome 155.0.8059.39. `pnpm test` passed 128 cases. The full browser suite passed 55 checks with one mobile-only check skipped on desktop. After adding the wrong-order control, `pnpm run build` passed with a chunk-size warning, `pnpm run test:bundle` matched 30 cases, and `bash tests/fixtures/w5-regression.sh` confirmed all three exits. The targeted browser replay passed both viewports against standalone build digest `305cc66f980cc531a622b38fcaf962391df8113671fa65016a2e616864be7eed` (web assets from the same build). This is automated evidence. The human comparison remains open.

## Additional Deployment Checks

- Check GET and POST schemas on a fresh Vercel instance. Both protobuf files must be packaged. A missing file is a configuration failure. Include txid height 0, UINT64_MAX, normal height, absent response, and timeout. Inspect that txid is absent from F2, fallback requests, URLs, cache, and logs.
- Use a synthetic server-key marker to inspect assets, source maps, logs, and responses. Validate that secret and client-supplied payment flags cannot authorize inference.
- Verify response `no-store`, absence of wildcard CORS, and behavior with a stale signed receipt after its lifetime. Decode the QR independently. Check that it requires no external generator.
- Verify one provider order under concurrent requests with the same receipt. Confirm a retry uses the same key and body. Include legacy receipt semantics after a prompt revision.

Use `pnpm test` for controlled cases, `pnpm run test:bundle` for bundled Worker equivalence, and `pnpm run test:browser` for browser rendering and request boundaries. Collect live observations separately. [Browser acceptance](USE-CASES.md)

<details>
<summary>December 19 migration, earlier builds and regression criteria</summary>

## pnpm Migration Verification · 2026-12-19 UTC

Local working tree based on `883d793f3f9f984c8042c2a5bbae7ee373766e97`. Node.js 24.21.0, pnpm 10.33.1, Google Chrome 155.0.8059.39. The tested working tree included uncommitted changes, so the SHA identifies its base.

| Command | Observed result |
|---|---|
| `CI=true pnpm install --frozen-lockfile --ignore-scripts` | Installed 96 packages for the local platform. The imported lockfile retained the integrity digests of all 146 tarballs listed in the npm lockfile. |
| `pnpm test` | 61 passed across capacity and golden tests. |
| `pnpm run build` | TypeScript checks, Vite build, and standalone HTML generation succeeded. |
| `pnpm run test:bundle` | Bundled Worker matched all 30 golden vectors. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | Eight passed across the desktop and mobile projects. |

A separate headless Chrome run measured click to result DOM update through the production preview. Across 100 checks each of synthetic logs at 1, 64, and 256 KiB, p95 was 9.20, 16.50, and 37.20 ms, respectively. Hosted CI, Vercel deployment, and live forward tests remain unverified in this run.

## 2026-12-19 UTC verification

Working tree based on `bd41465690a6ee740b3dfece8c1eafb0e56e77ed` with the C08 change. This is a local verification, with no submission SHA assigned to the working tree. Node 24.21.0 and pnpm 10.33.1. `pnpm test` passed 61 tests. `pnpm run build` succeeded. `pnpm run test:bundle` matched 30 cases. The built Worker SHA-256 was `ff2640a03c367e03d608a4bf4bc06ab8ba663ec929010b377625e87c55dcda61`.

One direct read-only F1.5 check reached each configured target without reference nodes or a transaction ID. Mainnet returned height 3,694,264 in 325 ms and Testnet returned 4,763,447 in 374 ms. Both reported branch `42e13092` and correctly returned `INSUFFICIENT_DATA`. These observations cover the missing-reference branch. The deployed FT01c window remains open.

`CHROME_PATH=/opt/google/chrome/chrome pnpm run test:browser` passed 12 cases on Chrome 155.0.8059.39. C08 blocked an orphan indexed amount and withheld the QR action at both viewport sizes. For 100 successful 256 KiB checks per viewport, the p95 from Playwright click invocation to visible result was 125.6 ms at 1440 × 945 and 139.7 ms at 375 × 815. These timings include Playwright action and assertion overhead. Both results meet the 3,000 ms limit on this machine.

### Business invariant regression

2026-12-19 UTC. Local changes on base `bd41465690a6ee740b3dfece8c1eafb0e56e77ed`, Node 24.21.0 and pnpm 10.33.1. The new C16f fixture initially failed because REVIEW dropped the reported charge. After the change, `pnpm test` passed 71 cases, including eight handler cases with zero inference calls for ineligible outputs. `pnpm run build` passed and `pnpm run test:bundle` matched 30 cases. The artifact SHA-256 was `b3f3b1bdc91a149fa2113b083ae9d48ba63c37a38a4ef413426feda9f0a6c3d3`.

On Chrome 155.0.8059.39, the 12-case browser suite passed, and the new REVIEW case then passed separately on both viewports. The 256 KiB browser p95 was 199.1 ms desktop and 135.9 ms mobile. The payment gateway and Overpay responses in these tests are fixtures. The live FT02 run and the comparative participant study remain open.

### F1.3 regression acceptance

C08 retains the payment finding on every affected log line. Rechecking after correction of one broken URI must still find the other. C05–C08 include multiple recipients with an invalid transparent memo and distinguish a known invalid URI from an unsupported request. For a passing single-recipient URI, C06 verifies recipient and amount before generation and independently decodes the QR to the original URI. C01 also captures requests with the browser online after load and requires zero diagnostic requests during checking, masking, rechecking, and QR generation.

### Usefulness regression acceptance · F1.1/F1.3

C01/C07 preserve the exact surrounding JSON, address, amount, and benign memo for a secret inside a complete JSON string. A secret-bearing memo masks its encoded value and keeps the rest of the URI for review. C08 shows an explicit amount repair action on the affected line. For C03/C08, each line action focuses the editor, selects the reported row, and reveals it within both the editor scroll area and viewport. Include wrapped rows, jumps in both directions, line 118 after redaction, and a standalone URI below blank rows. The two versioned W5 observations remain context for the failure and do not change the verdict or choose an amount. The expanded W5 finding runs two public Testnet samples on request. C08 expects BLOCK with INVALID_URI and PASS with zero findings, zero diagnostic requests, preservation of the editor and main verdict, and removal of the action on edit. A payment URI checked separately shows a payment-specific PASS and keeps the redacted log available for return.

C08 producer check expects strict exit 0 for a passing Testnet link, exit 1 with INVALID_URI for the duplicate and WRONG_NETWORK for a Mainnet URI, and exit 2 with EXPECTED_URI for empty output, a log line, or two links. None of the replies may echo the input. See the [generator command](../OPERATIONS.md#ci-and-typescript).

C01 expects the expanded W5 detail to show one W1 matching-recipient and matching-amount row per recorded wallet and the import-stage scope.

</details>

## Checkout order and route acceptance · C08 extension

The order comparison is implemented and uses automated C08 mutations. Route aggregation remains planned. Start from a valid single synthetic Testnet URI and its independently frozen order tuple. Each mutation must keep the URI valid where applicable so it exercises business intent rather than syntax.

| Input | Expected result |
|---|---|
| Exact recipient, zatoshis and decoded memo | Order match |
| Other valid recipient, other valid amount, or other valid memo, one field at a time | Block on the respective field mismatch |
| Required amount absent or zero substituted for absence | Block on amount mismatch |
| Required memo absent or empty substituted for absence | Block on memo mismatch, using a recipient for which memo is supported |
| Expected tuple missing or field extraction unavailable | UNKNOWN |
| Every required import route matches | PASS at import stage |
| One required route known to fail, even with another route missing | Failure at import stage |
| No known failed route and at least one required route missing or ambiguous | UNKNOWN |

Require results to omit both tuples. Keep malformed, wrong-network and unsupported inputs on their existing M03/M04 paths. Planned route aggregation does not contribute to observed pass counts. C03 additionally checks named order-reference and payment-label findings for omission of values. [M03](MATH-SPEC.md#m03) · [Decision trace](TRACEABILITY.md#checkout-release-decision-trace)

The release wrapper should return 0 for an exact generated match, 1 for duplicate or different amounts, and 2 for empty output or a failed producer even if that producer emitted the exact link. Output should omit the URI and producer diagnostics.

C08/C15 browser acceptance. For a valid but different amount, the local format passes while the supplied order differs. QR and copy actions are unavailable. Opening the submitted-payment branch sends no request. After separate consent, the single transaction POST contains the manually entered ID with no query parameters. A substituted inclusion result reports its source and height, and returning preserves the amount mismatch. Correcting the link and comparing it again enables QR. Editing the reference invalidates this result. This scenario uses synthetic links and a substituted transaction response.

Observed December 19, 2026 UTC on working changes based on `f8bebf90c58933a2a368daf61d78ee3ddfb387f8`, Node 24.21.0. The synthetic Testnet generator passed the release gate, and all five wrapper cases returned their expected result in `pnpm test`. Both `pnpm run test:checkout` and `pnpm run audit:checkout` returned PASS for the bundled control. This run exercised the workflow command locally.

### C03 / C08 · source-informed support ticket

The BTCPay-inspired checkout excerpt uses synthetic JSON events and a separate Compose config line. Mask only the `VK` value, keep the duplicate-amount URI intact, and report `invoiceId` as metadata. Lowercase or inline occurrences and empty assignments should not trigger the alias. The separate walletd sync excerpt yields a gateway ID warning. A logged 504 supplies no live network verdict. [Checkout excerpt](../tests/fixtures/checkout-support.txt) · [Walletd sync excerpt](../tests/fixtures/walletd-sync-support.txt)

Expected. A synthetic ticket containing a viewing key, a zcashd transaction marker,
named lightwalletd metadata, and W5 blocks. Local redaction masks the key. A rerun
retains the W5 block and both metadata categories, with line references and fixed
text only. Correcting the isolated W5 link yields strict CI exit 0. Unlabelled
dates and numbers do not trigger the new rules. No recipient, consent, or retention
change applies to this local workflow.

Observed on 2026-12-19 UTC, local working tree based on
`2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`. Tracked source/test diff digest
(`git diff -- src tests scripts/privacy-ci.mjs | sha256sum`)
`442c1c9425b48f21ebfd565062e836e0dce6b53082cd4d632a26dd43fa1828ff`.
Node 24.21.0, pnpm 10.33.1. `pnpm test` passed 109/109 with child-process
execution allowed. `pnpm run build` passed. `pnpm run test:bundle` matched
30/30 fixtures. These are local results on a working tree with pending changes.

`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 18/18
with Chrome 155.0.8059.39 and access to the local port. C01 passed offline
in both viewports and the corrected link returned strict CLI exit 0.
At 256 KiB, click-to-result p95 was 124.4 ms on desktop and 125.0 ms on mobile
(100 samples each). Independent participant measurements remain open.

<details>
<summary>Study fixtures, mixed logs, inline examples and editor navigation</summary>

### C03 / C08 · paired checkout study extension

Expected. Each task contains synthetic support metadata and a useful diagnostic
control. The scorer counts leaked categories independently, rejects an empty or
over-redacted issue, and reports the absolute amount error in zatoshis when a
single amount parses. Each metadata finding in the browser can select its source
line after key masking. Selection stays local.

Observed 2026-12-19 UTC on working tree based on
`2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`. Tracked source/test diff SHA-256
`5eea928b8ad39451715dca1845c8ef9228819306e749f7accfdb0b4e3cf89cac`.
Node 24.21.0, pnpm 10.33.1 and Chrome 155.0.8059.39. `pnpm test` 109/109,
`pnpm run build` passed, `pnpm run test:bundle` 30/30, and
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` 18/18. Browser p95
at 256 KiB was 121.4 ms desktop and 125.2 ms mobile. Both offline C01 runs
selected the metadata line and passed the corrected link through strict CLI.
The fixture scorer observations are in the usefulness study.

### Public support formats · C01 and C03

- C01 expects BLOCK and a redacted memo for a synthetic ZGo login link, then the
  original invalid-recipient finding on recheck. Plain and percent-encoded session
  text must mask the UUID alone. An ordinary UUID must remain untouched.
- C03 expects WARN with distinct review categories for a BTCPay invoice constraint
  detail and a full walletd scan transaction ID. Truncated IDs, unrelated constraints
  and nearby generic diagnostic text must not trigger those categories. Public SDK
  output carries codes and line numbers only.

Observed December 19, 2026 UTC on a working-tree build based on
`5e0f9689e6a9ca25c9aa1ff0baeec593829ea54e`. This build has no submission SHA.
The browser JavaScript SHA-256 is
`c50f2a7d5cef6774c3cf027541eae84b5b11392aea762e6481c9a7a380f65cf1`.

- Node 24.21.0 and pnpm 10.33.1. `pnpm test` passed 113 tests after rerunning
  with child-process permissions. `pnpm run build` succeeded.
- `pnpm run test:bundle` matched 30 of 30 corpus cases. The corpus SHA-256 is
  `58d76c3f153d001375f7e9fcf1471e3bacda75ed51035b5bfa4c3a03c663f2f7`.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 22 cases
  on Chrome 155.0.8059.39. Both viewports passed the new source-linked examples.
  At 256 KiB and 100 observations per viewport, click-to-result p95 was
  126.2 ms desktop and 130.3 ms mobile.
- The new cases use local synthetic inputs. The independent FT01a extension,
  live checkout replay and measurement with participants remain open.

### Mixed checkout logs · C01 and C03

- C01 expects the full synthetic checkout log to mask only its fake viewing key.
  The duplicate amount occurs after line 100 and remains blocked in the copy.
  The first 100 lines omit the defect, while the last 100 omit the early key.
- C03 expects a scan ID and gateway ID in the walletd transcript. The scanner
  reports the two metadata categories even with routine success messages nearby.
- The picker stays visible across old and new examples, highlights the selected
  source and clears the selection with Clear. Switching replaces the editor,
  previous redacted copy, reference and result. Test on desktop and mobile.

Reproduce the fixed-window check with the stdin CLI.

```sh
node scripts/privacy-ci.mjs --testnet < tests/fixtures/mixed-checkout-support.txt
head -n 100 tests/fixtures/mixed-checkout-support.txt | node scripts/privacy-ci.mjs --testnet
tail -n 100 tests/fixtures/mixed-checkout-support.txt | node scripts/privacy-ci.mjs --testnet
node scripts/privacy-ci.mjs --testnet < tests/fixtures/mixed-walletd-support.txt
```

| Input | Observed on December 19, 2026 UTC |
|---|---|
| Full mixed checkout | BLOCK with the secret at line 7, duplicate at line 118, and two metadata findings. |
| First 100 lines | BLOCK with the secret only. |
| Last 100 lines | BLOCK with the duplicate at excerpt line 97 and two metadata findings. |
| Full mixed walletd | WARN with range, transaction ID and request ID findings at lines 5, 7 and 14. |

Fixture SHA-256 values are `a732a6ec8a278e51f24dbe3ede135e70d72ffb418841394f7b5a801845d8954b`
for checkout and `6724ec4c5d6a2e7d58667880964f86b8355e177f3a5369899dc1c79d7a9eb944`
for walletd. These are deterministic checks on synthetic logs. Human task time
and the frequency of oversize support bundles remain unmeasured.

On the working tree based on `c886f2c5816ca366a5d6bf16f45ea83e0d4c5a6d`,
`pnpm test` passed 114 tests with Node 24.21.0 and pnpm 10.33.1.
`pnpm run build` passed, and `pnpm run test:bundle` matched 30 of 30 cases.
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 24 cases on
Chrome 155.0.8059.39. At 256 KiB the click-to-result p95 over 100 runs per
viewport was 121.5 ms desktop and 121.9 ms mobile. The built browser JavaScript
SHA-256 was `411c2a7a274ae9b39c3032b6c7f239da28b3083b80c16ad7ced2f398bdc57709`.
The tested working tree has no submission SHA.

### C08 · Inline example verification

Observed December 19, 2026 UTC on working changes based on
`f0c984b6f88621e95510ec10f33490992524ff19`, with Node 24.21.0, pnpm 10.33.1,
and Chrome 155.0.8059.39 in headless mode. The standalone build SHA-256 was
`6024d952cf9dddb56011c1ffb6b0458ec54368a7079d5d681cfa3def5f582b69`.
`pnpm test` passed 114 tests, `pnpm run build` succeeded,
`pnpm run test:bundle` matched all 30 cases, and `pnpm run test:checkout`
returned PASS. `pnpm run test:browser` passed 24 tests. At 256 KiB, browser p95
was 116.2 ms on desktop and 119.2 ms at the mobile viewport, with 100 runs
per viewport.

Both viewports displayed BLOCK / INVALID_URI for the two-amount sample and
PASS for the one-amount sample. The editor and active verdict were preserved
and no diagnostic request was observed. The check used public Testnet
fixtures and exercised local validation only.

### C03/C08 · Result-to-editor navigation verification

Observed December 19, 2026 UTC on working changes based on
`f0c984b6f88621e95510ec10f33490992524ff19`. Node 24.21.0, pnpm 10.33.1 and
Chrome 155.0.8059.39. Standalone build SHA-256
`36a5e23d0c114dcc3e39e3115a4d30fdeba5ea7a36dccd5c07e1fc46bb357170`.
`pnpm test` passed 114 tests, `pnpm run build` succeeded,
`pnpm run test:bundle` matched 30 cases, and `pnpm run test:checkout`
returned PASS. `pnpm run test:browser` passed 28 tests. Browser p95 at 256 KiB
was 120.9 ms on desktop and 124.0 ms at the mobile viewport.

The browser asserted focus, selected text, editor visibility in the viewport,
and target row visibility within the editor. The exercised actions included
duplicate amount repair, metadata review, generic input review, and payment-link
review. The wrapped-log fixture covered upward and downward jumps, and the
redacted checkout fixture reached line 118.

</details>

### C08 · Rendered checkout QR acceptance

Current acceptance plan. Check Order A, switch the checkout link to B while
keeping A's image, and expect the amount and memo fields to block. The browser
reports a 0.07 TAZ underpayment risk. Expect a visible primary replacement
action with the reference recipient and amount. Confirm generation and expect
automatic PASS before download. On a separate synthetic checkout, check the
valid link, reject the stale screenshot, repair the renderer, and accept the
fresh screenshot through the same CLI and browser upload. An unreadable image yields UNKNOWN
and exits 2. Check transparent memo, 512/513-byte cases, illegal Base64URL
characters, Testnet/Mainnet drift, query reordering, and dense image advisory.
After masking the synthetic UFVK, move only the expected URI from the log and
repeat the verification with a screenshot. The log remains local and the CLI
emits field names and raster metrics without values.

Observed December 19, 2026 UTC on working changes based on
`69707df45c08fbdb099ee4d8be29f43583fb9974`. Node 24.21.0, pnpm 10.33.1,
Chrome 155.0.8059.39 headless. Standalone SHA-256
`90b30233854d200ce6eac41aaa49ee04a40e74f1deb1afcc5755cbed03ce8fea`.

`pnpm test` passed 114 tests, `pnpm run test:checkout` returned PASS,
`pnpm run build` succeeded, and `pnpm run test:bundle` matched all 30 vectors.
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 30 tests.
Browser p95 for 256 KiB was 122.7 ms desktop and 130.6 ms at the mobile
viewport, with 100 samples per viewport. The new browser and CLI cases agreed
on stale, corrected, and unreadable rendered QR images. The browser replayed
the stale upload offline. Independent merchant checkout and wallet replay
remain open. This working tree has no submission SHA.

### Checkout incident acceptance

C01/C03 expect two masked spans in the seed checkout fixture, a preserved
duplicate amount and same-record RPC metadata. The separate-line control
must omit the combined metadata warning. C08 covers the builder, QR and
indexed request with a Sapling warning and no matching wallet import record. C12 covers the NU8 boundary. The TEX example requires transparent funding under C09.
C15 and C16 check separate consent, a controlled RPC timeout, and the outgoing
code payload with the invoice service disabled in the scenario.

Observed on 2026-12-19 UTC using Node 24.21.0, pnpm 10.33.1 and Google
Chrome 155.0.8059.39. The candidate working tree was based on
`e485d319841472910f4ae325bc1934529ffb6059`. Built client asset SHA-256
`114790e40015160a2e7f02a7ce35009578fa38ec31fbe1ed3fe1ddc81fc9074e`.
This evidence covers that working tree. A submission commit has yet to be pinned.

| Command | Observed result |
|---|---|
| `pnpm test` | 116 passed. The restricted run failed to spawn Node for two existing CLI tests. Both passed when process execution was allowed. |
| `pnpm run build` | Passed, including the offline HTML build. |
| `pnpm run test:bundle` | 30 bundled worker matches. Node worker p95 was 1.95 ms for 256 KiB. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 34 passed across desktop and mobile. At 256 KiB, p95 was 121.3 ms desktop and 125.9 ms mobile over 100 runs each. |
| `pnpm run test:checkout` | PASS for the generator fixture after child process execution was allowed. |

The capacity run controlled network and payment responses. For actual payment
of 0.0005 TAZ, billed inference of USD 0.000222, and report recovery on a
second process, see the [historical FT02 browser run](../evidence/forward/2026-12-19-ft02-browser.md).

### Incident triage acceptance criteria

C01–C04 expect Critical Leak to score 100 and retain 30 after key masking.
Only a matching client with a transaction lookup and tree lookup under 5 s
earns the correlation weight. Test different addresses, exactly 5 s,
invalid dates, low entropy and hashes. Export only a local projection of
line numbers, fixed labels and masks. Verify downloaded contents and zero
network calls. C07–C12 expect invalid Cyrillic memo and TEX funding results
together, with a pool warning only for explicit shielded origin. C13–C15
rank fresh verified targets, exclude incomplete evidence and keep transaction
lookup on the original target. C16 sends only approved findings after consent.

<details>
<summary>December 19 triage, Testnet launch, retries and request failures</summary>

### Incident triage observations · 2026-12-19 UTC

Working tree based on `9753fd1472b7448971ad531f237ba901657af8bf`, client
asset SHA-256 `e9fe589a06243661f32775c849f7ea5f7ac889a63bbe36f52e10bdec36dc75f1`.
Node 24.21.0, pnpm 10.33.1 and Chrome 155.0.8059.39.

| Run | Result |
|---|---|
| `pnpm test` | 120 passed |
| `pnpm run build` | TypeScript, Vite and offline build passed |
| `pnpm run test:bundle` | 30 matches, 256 KiB worker p95 2.27 ms |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 36 passed. 100 runs at 256 KiB per viewport, desktop p95 125.6 ms and mobile viewport p95 128.4 ms. |

A separate live check called checkNetwork for both Testnet targets from
the development host. testnet.zec.rocks returned height 4763900 in 351 ms
and testnet.fastz.cash returned 4763900 in 702 ms. Both reported branch
42e13092. Each returned INSUFFICIENT_DATA because two independent references
were absent. No server qualified. The browser ranking test used controlled
responses. Regional reachability, new wallet imports, a fresh paid run and
the final submission SHA remain open.

### Follow-up to the judge rehearsal · 2026-12-19 UTC

Node 24.21.0, pnpm 10.33.1 and Chrome 155.0.8059.39. On the
1366 × 768 desktop viewport, independent browser inspection measured
editor y=463 and Check y=673 with height 54. The public English BIP-39
vector and synthetic HTTP Bearer request each blocked and were absent
after masking. The Testnet report availability GET returned 200.
Payment evidence for a prior build remains in the FT02 record.

| Command | Observed result |
|---|---|
| `pnpm test` | 121 passed |
| `pnpm run build` | TypeScript, Vite and offline build passed |
| `pnpm run test:bundle` | 30 matches, worker p95 2.95 ms at 256 KiB |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 36 passed, desktop p95 118.3 ms and mobile p95 124.7 ms, 100 runs per viewport |

Offline HTML SHA-256
`e5b41737c3f01854e13bed83b403a67d12f7465e40f201661664b7848590d615`.

### After-scan actions · C01/C03/C08/C12/C13–C16 extension

Expected behavior. The result leads with the next action. A log can download a
local reduced support artifact, including when it has zero findings. An exact
W1/W5 match displays its recorded import and unobserved wallet routes say
“Not tested.” Fixes remain local examples until the user edits and rechecks.
The paid report opens its existing consent flow. A timeout opens a comparison
with no request until the operator starts it. Incomplete observations never
enter the endpoint selection.

Observed on 2026-12-19 UTC in the working tree based on
`325ba4c535acef0d2d2a6ac97c825d3b0e47db78`. Client JavaScript SHA-256
`1e9807f57025730f79e2ce2fa7e4103c17849b55b3de6ba6e9302be8457e2f07`.
Node 24.21.0, pnpm 10.33.1, Chrome 155.0.8059.39.
`pnpm test` passed 121 cases. `pnpm run build` passed with a Vite
chunk-size warning. `pnpm run test:bundle` matched 30 cases.
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 38 cases.
Browser p95 for 100 scans of 256 KiB was 123.6 ms on the desktop viewport and
125.9 ms on the mobile viewport. Server and report UI tests used substituted
responses. Human first-action timing, live provider recovery, and new wallet
imports were outside this run. No submission commit was created.

### C16e–f · browser request failure

A failed browser request shows “Could not check the report service.” The
recovery action reads the existing session without attempting another
purchase. An explicit REVIEW response still shows “Review required” and
displays any verified cost returned with it.

Observed on 2026-12-19 UTC with the local Testnet configuration. A
credential-free call to the real handler returned Testnet availability.
Reading an order from either default localhost origin returned
`400 invalid_request`. The configured origin accepted the same read and
returned `EMPTY` without a session. The reproduction opened no invoice and
made no provider request. The browser regression exercises response loss
and recovery with substituted responses.

The browser run passed 38 of 40 cases on the first run. The two failing
Express checks used an editor locator where the scanner displayed its
protected preview. After correcting the locator and text assertion, the
focused run passed all six Express and Overpay cases across both viewports.
`pnpm test` passed 121 cases, the build passed, and bundle parity matched
30 cases with the same tool versions and base revision as above. Client
JavaScript SHA-256
`51b9c619fe447fe49eadddef0ccc53b7120cc236490d05b3fbb6269c300d454a`.

### C16 · local gateway startup smoke

Expected. The loopback TLS listener rejects unauthenticated requests and
invalid invoice networks. With valid transport and an unreachable RPC, it
returns 503 without allocating an invoice.

Observed on 2026-12-19 UTC with Node 24.21.0 and synthetic gateway credentials.
The README's TOML passed `zecd v0.11.0-rc1 config check`. A temporary
certificate verified HTTPS on port 28443. Anonymous access returned 401.
An authenticated Mainnet invoice request returned 400. An authenticated
Testnet request with a deliberately unavailable wallet RPC returned 503.
A query string returned 400. The smoke check used no live wallet, invoice,
payment, or model call.

On the same working-tree base and client artifact as the report recovery
check above, `pnpm test` passed 121 cases, `pnpm run build` passed with the
chunk-size warning, `pnpm run test:bundle` matched 30 cases, and
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 40 cases.
Browser p95 was 119.2 ms desktop and 127.2 ms mobile for the 256 KiB scan case.

### C16 · one-command Testnet demo launch

Docker acceptance plan. From a checkout without host dependencies or
credentials, start the app, private HTTPS gateway and Testnet receiver
with Compose. Verify localhost access, wallet sync, gateway authentication,
disabled invoices without Overpay and reuse of receiver state after
recreation. With a runtime key, check Testnet availability without buying.

Observed on 2026-12-20 UTC with working tree base `4a0e380`, Linux
amd64, Docker Compose 5.5.1, container Node 24.24.0 and zecd 0.11.0-rc1.
After correcting Vite temporary directory permissions, `docker compose
up --build -d --wait` reached healthy on a fresh volume. The probe
verified gateway HTTP 401 over trusted TLS and a synchronized Testnet
receiver at height 4,765,587. The report API returned a null network.
Recreating the container with a synthetic Overpay setting returned
`test` and preserved the inode and modification time of the wallet and
receipt key files. Chrome completed the README QR repair and log
redaction walkthroughs on localhost port 5174. A separate source copy
without host dependencies or environment files reached healthy via
`pnpm run demo -d --wait --wait-timeout 120` using cached Docker layers
and an existing receiver volume. No invoice, payment or inference request
was made.

Host Node 24.21.0 and pnpm 10.33.1. `pnpm test` passed 128 cases,
`pnpm run build` passed with a chunk size warning, and `pnpm run test:bundle`
matched 30 cases. `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser`
passed 55 cases with one desktop skip for a mobile-only case. The 256 KiB
scan p95 was 117.6 ms desktop and 127.1 ms mobile.

Observed on 2026-12-19 UTC on the same working-tree base as the C16 gateway
smoke check. `bash -n scripts/run-testnet-demo.sh` passed. The launcher
started zecd v0.11.0-rc1 on 28442, the loopback HTTPS gateway on 28443, and
Vite on 5174 with Node 24.21.0. Wallet RPC returned Testnet with blocks and
headers both at 4,763,981 and initial block download false. Anonymous gateway
access returned 401 over trusted TLS. The Guard API returned Testnet
availability and a same-origin order read without a browser session
returned EMPTY. No invoice, payment, or Overpay inference was initiated.

Expected for binary discovery. The launcher uses an explicit executable
when supplied, selects a single discovered binary automatically, and
offers a numbered choice in a terminal when several distinct binaries
are found. Missing binaries produce manual installation instructions.
An ambiguous non-interactive launch prints the candidates and asks for
`ZECD_BIN` before starting services.

Observed on 2026-12-20 UTC on working tree base `52cbb2c` with GNU Bash
5.3.9, Node 24.21.0 and pnpm 10.33.1. `bash -n` passed. The
`pnpm run dev:testnet` entry point showed the installation instructions
on a machine without zecd. An isolated fixture verified a Cargo install
outside `PATH`, deduplication of symlinks, explicit overrides, invalid
paths, non-interactive ambiguity, and the interactive menu with an
invalid choice followed by a valid choice. End of input canceled the
selection. A separate fixture started three child commands and verified
cleanup after the gateway exited.
The discovery checks used synthetic executables. No live wallet,
invoice, payment, or model call was initiated for this run.

On the same working tree, `pnpm test` passed 128 cases outside the
sandbox after stalling in the sandbox. `pnpm run build` passed with a
chunk-size warning and `pnpm run test:bundle` matched 30 cases. With Chrome,
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 55 cases
and skipped the mobile-only case in the desktop project. Browser p95 for
the 256 KiB scan was 127.7 ms on desktop and 132.1 ms on mobile.

### C16e–f · same-order refresh feedback

Expected. A manual refresh of an unpaid Testnet order updates its visible
check time and explains that the gateway has yet to observe a confirmed
payment. An observed payment below the confirmation threshold instead
shows that it is waiting for more confirmations. A failed status check can
retry the same check. A failed invoice creation response recovers by
reading the existing session. No refresh creates another invoice.

Observed on 2026-12-19 UTC on the local live Testnet demo. In a fresh Chrome
session a synthetic invoice returned PENDING and rendered its QR. Clicking
the same-order button sent `check` and returned HTTP 200 with PENDING again.
The probe invoice was left unpaid. The browser regression controls the
pending and confirming responses and verifies that a failed check retries
`check` on the existing session.

On the same base revision as the startup smoke above, the client JavaScript
SHA-256 was `b052edeb32122f7f022a52533bee258f6b0c1a49fc05da65b823f6b4f19e69e8`.
`pnpm test` passed 121 cases, `pnpm run build` passed with a chunk-size
warning, `pnpm run test:bundle` matched 30 cases, and the full browser
suite passed 42 cases with Chrome 155.0.8059.39.

### C16a–f · distinguish the optional report from free fixes

Expected. **Get a fix** contains local examples. The separate optional AI
report action opens a quote with the configured network, price, and codes.
The report invoice button requires consent. The QR is labelled as payment
for the AI report. Pending invoices use **Check report payment** and verified
payments use **Check report status**, both with the existing session.

Observed on 2026-12-19 UTC with headless Chrome 155.0.8059.39 on the live
local Testnet demo. The free Express example and separate report entry
were both visible. The Testnet quote displayed 0.0005 TAZ and required
consent. The invoice displayed a labelled report QR. **Check report
payment** returned PENDING for the same invoice. It remained unpaid.
The transition to **Check report status** used substituted provider
responses in the browser suite.

The client JavaScript SHA-256 for this working-tree check was
`f1413fa4a6d3cde145aa6abe20b62ea733697b9c79a2423a04bd45ca5484b70f`
on the same base revision as the startup smoke above. Node 24.21.0.
`pnpm test` passed 121 cases, `pnpm run build` passed with the chunk-size
warning, `pnpm run test:bundle` matched 30 cases, and the full headless
Chrome suite passed 42 cases.

### C16e–f · background refresh and delayed providers

Expected. Background status checks keep the report button label and layout
stable. Clicking during a background check shares that refresh. A retryable
gateway result identifies payment verification as delayed. A retryable
Overpay result after verified payment keeps the report in its paid phase.
Transient responses are rechecked after a 20-second pause in the same
session. The server revalidates payment before resuming a submission with
the existing idempotency key.

Observed 2026-12-19 UTC on base `8cb729b`. Client JavaScript SHA-256
`566519a818ce35fd10dc2590b20bf77887754189ac198dfd1720b0e5571d9658`.
Node 24.21.0 and Chrome 155.0.8059.39. `pnpm test` passed 121 cases,
`pnpm run build` passed with a chunk-size warning, `pnpm run test:bundle`
matched 30 cases, and headless Chrome passed 44 cases. With substituted
provider responses, a held background request preserved the button's
position and label, clicking it sent no second request, and the next
retry transitioned to report generation. The live local wallet returned a
synchronized Testnet chain and Guard returned Testnet availability. No
new payment or Overpay inference was initiated for this verification.

### Structured logs and paid-order actions

C01 expects redaction for a public English BIP-39 word list and escaped
scalar, a raw HTTP header pair, distinct proxy header values and an
access-log authorization field. Expect exact preservation of neighboring
fields, no new finding after masking and no credential in CLI output.
Checksum-invalid words and noncredential status fields are controls.
Browser acceptance also expects the duplicate amount to remain blocked
after masking and no diagnostic network requests.

C16 expects a changed finding set to leave the active invoice in place.
A read of a confirmed invoice may return PAID. Only check can start
inference. Repeated reads of the resulting report must preserve the
charge and cause zero additional inference orders.

</details>

## C16c–f · review and same-invoice recovery

At 24 hours from invoice issue, read the same provider order and cost without a new purchase. An unsigned or expired session cannot recover an order. At 30 days the report session also expires.

An invalid receipt submitted with create must return HTTP 403 with REVIEW and `session_invalid`, preserve the cookie and make zero provider calls. With no prior payment, a separate private browser session can request a new invoice after consent. An existing order with different findings offers a read of the active order.

Expect multiple confirmed outputs on a matched invoice to return REVIEW with
`multiple_outputs` and zero inference calls. For a verified invoice whose
initial Overpay request is rejected, expect `report_review` and an active receipt.
The browser status button must send `check` without showing a new payment QR.
If the provider recovers, expect the same request body and idempotency key to
return the original order or complete its creation. A stored order under review
must use only provider reads and keep any observed inference cost.

For an upstream rejection on Testnet, a read must detect recovery eligibility
without purchasing inference. A check after a verified full refund may attempt
GPT-5 mini with one stable recovery key across concurrent requests, then Gemini Flash with a distinct key after the same full-refund checks. A partial refund or a failed final replacement leaves the order under review.

Observed on 2026-12-20 UTC in the working tree based on
`3ee570326508a115613f343c01b1b866838e2884`. Standalone build SHA-256
`208cbe0813b83bdb988cbda4e31e0cc955704db07e858763eba5f3d4081148b2`.
Node 24.21.0 and pnpm 10.33.1 ran `pnpm test` (123 passed),
`pnpm run build` (passed with a chunk-size warning), and
`pnpm run test:bundle` (30 matches). The initial restricted unit run
encountered subprocess EPERM. The authorized rerun passed.
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed all
48 cases on headless Chrome 155.0.8059.39. Browser input p95 was 122.6 ms
on desktop and 129.7 ms on mobile. Payment and Overpay responses were
controlled fixtures. The reported live invoice and its transfers were
unverified by this run.

The later recovery build on the same base and UTC date passed `pnpm test`
(124 cases), `pnpm run build` (chunk-size warning), `pnpm run test:bundle`
(30 matches), and all 48 headless Chrome cases. The browser test exercises
backup selection, report delivery and reopening with fixture responses.
Input p95 was 123.8 ms desktop and 130.5 ms mobile. The standalone SHA-256
was `1aa36274a6c515c26082ca633583c024c89baa41cf22bfdee4a5965190501677`.
See the [separate live incident observation](forward-tests.md#ft02-follow-up-observation--2026-12-20-utc)
for provider results.

## C01 · HAR and escaped Authorization

Expect BLOCK / SECRET_PATTERN for a synthetic HAR Basic or Bearer credential
and a quoted JSON credential containing an escaped slash. Assert exact
masked copies, idempotence, preserved neighboring fields, and no treatment
of an unrelated HAR header as Authorization. Run CLI checks for the same
structured inputs. In desktop and mobile Chrome, combine both reported
formats with a separate duplicate-amount URI. After redaction, the payment
defect must remain blocked and the browser must send zero diagnostic requests.

C01 covers standalone browser verdicts for each reported input, plus HAR
extensions, reordered fields, nested-property isolation, two sibling headers
and a truncated object with a complete header pair. Expect exact masks and
unchanged controls. C08 generates the W1–W7 replay PNGs, independently
compares decoded URI bytes, and runs the PNG CLI on W1, W2, W5 and W7.
W1/W2 must match the order, W5 must block for invalid payment syntax, and
W7 must block as a valid payment with the wrong amount.

<details>
<summary>Checkout log handoff and earlier QR checks</summary>

### C01/C08 · Observed checkout handoff and QR regression

Runner UTC date 2026-12-20. Working tree based on
`badf494de83ee6c5d3590e527cff18830ad07de3`. Standalone HTML SHA-256
`c2be3fe5346dfd6a2003bc908a22d1cfb4337531bcdb33f75f42902a7502a3a3`.
Node 24.21.0, pnpm 10.33.1, Google Chrome 155.0.8059.39 headless.
The SDK result contract reports version 1. The working tree has no submission
SHA.

| Command | Observed outcome |
|---|---|
| `pnpm test` | 127 passed, including exact decimals, canonical query values, strict memo, ambiguous log references, CLI output and low contrast. |
| `pnpm run build` | Production and offline builds succeeded. Vite reported a 520.00 kB minified main chunk. |
| `pnpm run test:bundle` | 30 golden vectors matched the embedded worker. Corpus SHA-256 `e0ebc8b7dccd6f8a46da2a5e927b357b22f8d120ed88606be3615373cadfd450`. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 52 passed. Desktop and mobile viewports replayed stale, fixed, unreadable and malformed checkout images and the masked-log handoff. No HTTP requests occurred after load in the offline scenarios. |

The dense synthetic QR check p95 was 25 ms on desktop and 23 ms at the mobile
viewport (20 samples each, measured in the browser's check action). The 256 KiB
log check p95 was 122.1 ms desktop and 128.3 ms at the mobile viewport
(100 samples each, measured through visible result). These results describe
local Chrome runs. Independent merchant replays, physical cameras, manual
triage time, wallet handling and live invoice settlement were outside this run.

Follow-up on the same base revision, runner UTC date 2026-12-20.
Standalone SHA-256 `d545e3a57c50fd26ef2c1ba3c19af23df73fe12dabc7f4388d18903fe6aa5720`.
The build succeeded and the bundle matched 30 vectors. A focused browser
run passed all six checks across desktop and mobile viewports. Presets and
order transitions produced an automatic verdict. Switching between different
QR sizes preserved the manual check button's position relative to the input
panel. Dense QR check p95 was 25 ms desktop and 24 ms mobile (20 checks each).

</details>

## C13–C15 · Server comparison evidence

Expect a matching positive tip after at most one retry for differing heights.
Without configured references, show each allowlisted endpoint with its observed
height, branch and RPC time and explain why verification is incomplete. Do not
rank an incomplete result. A fallback must display its HTTPS hostname and
retain the original gRPC status and target. In C08 browser coverage, display
only versioned or user-recorded wallet imports and expose the validated
recipient locally.

<details>
<summary>December 20 live server display observation</summary>

### 2026-12-20 UTC · Live server display spot check

Local working tree based on `e48d794fdf5ae57416308a115a928f489ac36a6a`.
Node 24.21.0 and bundled headless Chromium 156.0.8078.4. The production preview
compared two actual Testnet gRPC targets at 1440 px and 375 px with no browser
request interception. Both displayed height 4,764,194 and branch `42e13092`.
Target RPC timings were 352/300 ms for zec.rocks and 715/669 ms for FastZ,
respectively. The browser showed the incomplete verification reason without
placeholder values. A separate RPC probe found one of the configured
references returned errors for GetLightdInfo, GetLatestBlock and GetBlock.
This spot check establishes target reachability and the incomplete display
path. The full FT01c window remains open.

A second live run on the final UI at 375 px showed both Testnet endpoints at
height 4,764,199 and both Mainnet endpoints at 3,695,045. All four reported
branch `42e13092` and displayed their measured RPC times. Each comparison
reported incomplete independent verification.

On Node 24.21.0, `pnpm test` passed 128 tests, `pnpm run build` succeeded,
and `pnpm run test:bundle` matched 30 vectors. The final bundle digest was
`aac52c168d7121789c7140898f7f4f50a8bd328ae44bc339bab7de93a0c1d701`.
`pnpm run test:browser` passed all 52 cases. The 256 KiB browser p95 was
101.5 ms on desktop and 107.8 ms on mobile.

</details>

## C08 · Mobile checkout presentation

At widths of 320, 375, 430 and 768 CSS pixels, the stale QR example should be fully visible on arrival. Its result heading should receive focus and be fully visible without a manual scroll. The generation button should be in view. Confirming by keyboard should automatically recheck the replacement and focus the PASS heading. The document should fit the viewport width. Phone-width example buttons should be at least 44 CSS pixels tall.

#### Observed · 2026-12-20 UTC

Working tree based on `e48d794fdf5ae57416308a115a928f489ac36a6a`, with uncommitted changes. Standalone SHA-256 `bbcef1b886ba165e75d05b311e00fa025a31baed8e1942b78c7167cda20629e9`. Node 24.21.0, pnpm 10.33.1, headless Chrome 155.0.8059.39. At 375 × 815, the standalone verdict heading began 279 px from the top of the viewport and the review action fit between 663 px and 708 px. [Entry screenshot](../evidence/verification/2026-12-20-mobile-entry.png) · [Verdict screenshot](../evidence/verification/2026-12-20-mobile-verdict.png).

The local judge preview probe returned 200 for the page and Testnet availability, and rejected the unconsented request with HTTP 400 and no session cookie. The run covered loopback only. The prior wallet observations and paid FT02 run remain tied to their recorded revisions. The mobile audit used emulated viewport sizes.

`pnpm test` passed 128 tests. `pnpm run build` passed with a Vite bundle-size warning. `pnpm run test:bundle` matched 30 entries. `pnpm run test:checkout` returned PASS. `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 53 tests, with the mobile-only test skipped in the desktop project. All four widths passed the mobile test, including visibility of the review action, keyboard recheck, and no horizontal document overflow. Browser p95 at 256 KiB was 124.3 ms desktop and 130.5 ms mobile. Dense QR p95 was 21 ms desktop and 23 ms mobile.

## C08 · Localized checkout presentation

Switch between EN, RU, and KZ with a blocked checkout visible. The expected order URI and verdict stay in place, the verdict text changes, and the document fits the viewport. A reload restores the chosen language. In the log flow, masking a synthetic example exposes the duplicate amount in the chosen language. Network and report controls display localized consent text. Changing the language sends no API request.

#### Observed · 2026-12-20 UTC

Working tree based on `4cd40d357182baebeb200fb72b720dc75fc324e5`, with uncommitted changes. Production JS SHA-256 `7efc287b98b3bf4637002b54c483f391d71062c4c7a371644f1d69498a6f8b53`. Node 24.21.0, pnpm 10.33.1, headless Chrome 155.0.8059.39.

`pnpm run build` succeeded with a Vite bundle-size warning. `pnpm run test:bundle` matched 30 vectors. `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 59 tests with the mobile-only scenario skipped on desktop. The new localization test passed at 1440 × 945 and 375 × 815. Browser p95 at 256 KiB was 125.6 ms on desktop and 161.0 ms on mobile. Dense QR p95 was 32 ms on desktop and 26 ms on mobile. Report availability in the localization test used a controlled response.

`pnpm test --reporter=verbose` passed 128 tests with subprocess execution outside the sandbox. The sandboxed run returned empty output from a child CLI in C08. Standalone SHA-256 `bf2d64f1a786ee9ce3c311b52d5c82f9ce0ae899fc72c50f51cbdd7a213af643`.

#### Inline language picker replay · 2026-12-20 UTC

Working tree based on `4cd40d357182baebeb200fb72b720dc75fc324e5` with uncommitted changes. Standalone SHA-256 `f94e10a21900ef0ff09d197d0298094f1c743d182a07b246788c47feb9ff220f`. Node 24.21.0, pnpm 10.33.1, headless Chrome 155.0.8059.39. The locale test confirmed a single button row and the active background color at 1440 × 945 and 375 × 815. `pnpm test` passed 128 tests, `pnpm run build` succeeded with the Vite bundle-size warning, and `pnpm run test:bundle` matched 30 vectors. The browser suite passed 59 tests with the mobile-only case skipped on desktop. Browser p95 at 256 KiB was 124.7 ms on desktop and 138.9 ms on mobile.

#### Layout stability during locale changes

Switch from EN to RU to KZ and back with the keyboard in both checkout and log views. The header, language picker, heading, tabs, and first form controls should retain their bounding boxes. Keyboard focus and scroll position should stay unchanged. The page should fit the viewport at 320, 375, 560, 768, 1024, 1280, and 1440 CSS pixels.

Observed 2026-12-20 UTC on a working tree based on `9d32a0e91d574087076e046eb6ec53963f0dadb6` with uncommitted changes. Standalone SHA-256 `d31ad9d703660b8c3273476e8f60ad7d844e9c056922328bea2eaeb54101abda`. Node 24.21.0, pnpm 10.33.1, headless Chrome 155.0.8059.39. The geometry, focus, and scroll assertions passed at all seven widths in both views. `pnpm test` passed 128 tests. `pnpm run build` succeeded with the existing Vite bundle-size warning. `pnpm run test:bundle` matched 30 vectors. The full browser suite passed 61 tests, with the mobile-only case skipped on desktop. Browser p95 at 256 KiB was 129.3 ms on desktop and 130.6 ms on mobile.

#### Example disclosure during locale changes

Open **What the examples show and where they came from** in the payment and log view. Change EN, RU, and KZ while it is open. The summary and source links should expose only the selected language. Each translated text fragment should fit the disclosure width and source rows should keep their positions. Close and reopen the disclosure in each locale, run its checkout bug example, verify the local privacy verdict, and clear the input. The disclosure layout check covers 320, 375, 560, 1024, and 1440 CSS pixels.

Observed 2026-12-20 UTC on a working tree based on `9d32a0e91d574087076e046eb6ec53963f0dadb6` with uncommitted changes. Standalone SHA-256 `b08daac5eba76d1445d8a3ff47f8ac81ba125eb400ecb7080e7997b79f8d748a`. Node 24.21.0, pnpm 10.33.1, headless Chrome 155.0.8059.39. Before the fix, the Russian disclosure changed source row heights and positions at 320 and 1024 px. After the fix, the disclosure, text bounds, links, example selection, and clear action passed in all three languages on desktop and mobile. `pnpm test` passed 128 tests, `pnpm run build` succeeded with the Vite bundle-size warning, and `pnpm run test:bundle` matched 30 vectors. The full browser suite passed 63 tests with the mobile-only case skipped on desktop. Browser p95 at 256 KiB was 131.4 ms on desktop and 134.2 ms on mobile.

### C08 · Replacement QR and checkout renderer replay · 2026-12-20 UTC

Observed on working changes based on
`061495b3d76ac0bd97459d6853c46f52a02ee290`. Standalone SHA-256
`91983d6689c8caaca48989f9022656030e5b9872534a0153f065552ad1b60200`.
Node 24.21.0, pnpm 10.33.1, Playwright 1.64.0 with bundled headless Chromium.

| Command | Observed result |
|---|---|
| `pnpm test` | 128 passed. |
| `pnpm run build` | Passed. Vite reported a 629.73 kB minified chunk. |
| `pnpm run test:bundle` | 30 matched. Worker p95 at 256 KiB was 4.72 ms. |
| `pnpm run test:checkout` | PASS, with no order mismatches. |
| `pnpm run test:browser` | 63 passed and one mobile-only test skipped on desktop. Browser p95 at 256 KiB was 162.2 ms desktop and 150.1 ms mobile. Dense QR p95 was 26 ms desktop and 31 ms mobile. |
| Focused browser rerun with both checkout screenshots and the scan advisory assertion | Five passed and the desktop case for mobile focus was skipped. |

The separate synthetic checkout showed a valid Order B link next to the Order
A image. The URI check exited 0. The screenshot gate exited 1 with
`ORDER_DIFFERS` for the old image, then 0 with `ORDER_MATCHES` after the
renderer used the current link. Uploading the same screenshots reproduced both
verdicts in the browser. An unreadable capture exited 2. Guard also generated
a replacement from the reviewed reference, decoded it and enabled download
on both viewports. The dense QR showed a scan warning and kept PASS.

The first sandboxed browser run could not bind the preview port and the generator
check returned UNKNOWN. The passing runs used local execution outside that
sandbox. The checkout page is a synthetic fixture. Independent checkout
integration and participant timing remain part of FT01b.

Observed 2026-12-20 UTC on working tree based on `72f8f30`. Node 24.21.0 and Chrome 155.0.8059.39. `pnpm test` passed 128 checks. `pnpm run build` passed with the Vite chunk-size warning. `pnpm run test:bundle` matched 30 cases with bundle SHA-256 `633ae9d42e92e5f46e24c172ad25ebe7590de86a68cc60a435127f505f1ff459`. `pnpm run test:browser` passed 65 checks with one desktop skip for a mobile-only case. The saved-report test used the existing Testnet result on both viewports with a controlled 403 response. A separate headless run against rebuilt Compose on port 5174 showed P0, Testnet, and the recorded USD 0.000222 with zero POST requests. This run observed the saved copy and did not repeat payment or inference.

C16 recorded-example case. Open the synthetic Critical Leak report card with purchases disabled. Expand the recorded example and expect the archived P0 advice and USD 0.000222 inference cost. Opening the example must send zero POST requests. The example uses the December 19 Testnet observation and carries no session or order data.

Recorded-example replay, 2026-12-20 UTC, working tree based on `72f8f30`. `pnpm run build` passed with the Vite chunk-size warning. `pnpm run test:bundle` matched 30 cases, bundle SHA-256 `0bd97092b18c9465df0813ea3f5955fa19b0266680f2873a556db10439a97277`. Chrome 155 passed all four focused browser cases across desktop and mobile. A separate headless run against the rebuilt Compose service displayed the archived response with zero POST requests.

Preset-label replay, 2026-12-20 UTC, working tree based on `72f8f30`. The report card no longer offers file import. Headless Chrome passed eight focused checks on desktop and mobile, including the Critical Leak preset description, overload message, and recorded report with purchases disabled. `pnpm run build` passed with the Vite chunk-size warning. `pnpm run test:bundle` matched 30 cases, bundle SHA-256 `9ef182011620152b5beff27cd99f148a092222582e9a516720bed0937b7d3c48`.
