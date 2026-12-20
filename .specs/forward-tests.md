# Forward Tests · FT01 and FT02

The complete forward window remains open. Freeze expectations before collecting new observations. [Traceability](TRACEABILITY.md) · [Capacity tests](capacity-tests.md)

## Before collection

Record UTC interval, full build SHA, map and profile versions, protobuf versions, endpoints, reference operators, confirmation threshold k, model, budget, and Preview build ID. Hash the frozen plan before the window. An independent reviewer labels the new synthetic inputs before viewing results. Verify that both API paths return API responses, that client assets contain no server secrets, and that paid operations are restricted. Keep Preview tokens and visitor logs out of evidence.

## FT01

| Series | New observations | Acceptance |
|---|---|---|
| FT01a | Twenty synthetic logs, ten with secret markers, including addresses in the same and separate records | Compare against independent labels. Require zero missed labeled secrets and zero disclosures outside the browser. Report false blocks and metadata warning accuracy. |
| FT01b | Ten new valid and invalid address and URI cases on both networks | Compare with independent ZIP interpretation. Record wallet-version behavior separately. |
| FT01c | Twelve uncached observations at five-minute intervals per target for `zec.rocks:443` and `testnet.zec.rocks:443`, with two independent same-network references each | Recompute M05 from public fields. Expect 24 scheduled checks, zero incomplete or conflicting PASS outcomes, and counts of completed checks per network. |

Include failures in the denominator. Verify Vercel gRPC packaging and both protobuf files for FT01c. Record UTC, RPC timing, network, heights, observation age, branch, service version, common-height hash, lag, reason, and status. Record fallback results separately. Availability alone cannot establish readiness. Run one separately consented POST for a previously published control Testnet txid and verify the reported height and destination. Omit the full identifier from evidence.

## FT02

1. Use a dedicated Testnet wallet, verified invoice provider, and restricted inference budget. Compare the generated QR against the invoice with an independent decoder.
2. Pay in TAZ, record confirmation time and provider allocation, and verify that no inference request precedes confirmation.
3. Request a real Overpay report for synthetic findings. Verify I07 fields, expected codes and priorities, recommendations, and billed usage for each attempt. Record inference time separately.
4. Give an independent reviewer the invoice recipient, amount and transaction ID privately. Use a separate synchronized Testnet source and record the matching output index, amount, block height and tip height at the eligibility observation. Recompute confirmations as tip minus inclusion height plus one. Compare the observation timestamp with the first inference order and check that the output maps to one invoice only. Publish heights, elapsed times, count and outcome, omitting the complete transaction ID and invoice recipient. Keep provider accounting as a separate source for the order and final charge. Obtain the Testnet payer’s permission before giving the reviewer the control transaction details. The reviewer uses those details only for reconciliation and deletes their private working copy after review. Check the publication artifact for the complete transaction ID and recipient. The public chain and provider records have their own retention.
5. Reload and read the report in the active session. Verify recovery on a separate instance under C16d. Require a single allocation and repeat reading without further inference charges. Treat the series as unconfirmed until payment and real provider behavior are observed.

## Report and automated collection

Set `BUILD_SHA` to the full submission SHA, `FORWARD_ORIGIN` to the matching HTTPS origin without a trailing slash, and `FORWARD_START` to a future UTC ISO timestamp. Run `pnpm run test:forward freeze`. Prepare the independently labeled sample outside the repository as objects with `net`, `text`, and ordered `expected` codes. Then run `pnpm run test:forward collect PLAN_DIR SAMPLE.json` before the window. The script verifies plan, profile, and service.proto hashes, waits for the start, compares local cases, and records twelve response pairs at five-minute intervals. Collect reference-node snapshots, browser timings, consented txid, and FT02 evidence separately.

Report each branch as passed, failed, or unconfirmed, with case counts, actual and expected outcomes, costs, exclusions, and evidence SHA-256. Remove secrets, complete payment IDs, and tokens before publishing. Retain earlier reports and verify corrections on a new SHA. [Prior local Testnet run](../evidence/forward/2026-12-19-testnet-zecd.md)

### Local FT01 checkpoint and wallet observation

The [pre-labelled local corpus](../tests/fixtures/ft01-checkpoint.json) contains twenty synthetic records and ten ZIP cases. The first ten contain synthetic secrets. The ten controls cover ordinary records, an already-masked field and isolated or co-occurring metadata. The next ten pin outcomes for published ZIP-320/321 examples and network variants. These author-labelled cases supplement the fixed golden corpus. FT01 independent human labels and its scheduled HTTPS observations are separate acceptance requirements.

Run identical Testnet requests from the [ZIP-321 fixtures](../tests/fixtures/zip321-vectors.json) and [TEX fixtures](../tests/fixtures/zip320-vectors.json) in Zingo PC and Zkool. Get the installed version from the About dialog or the verified release tag and record platform and network.

| Case | Request | Record at the review screen |
|---|---|---|
| W1 | `zcash:<test>?amount=0.0005` | Exact recipient and 50,000 zatoshis |
| W2 | `zcash:?address=<test>&amount=0.0005` | Same fields as W1 or the observed import failure |
| W3 | `zcash:<sapling>?amount=0.0005&memo=SGk` | Exact fields, decoded memo and any Sapling or epoch restriction |
| W4 | `zcash:<textest>?amount=0.0005` | TEX handling and any transparent-input requirement |
| W5 | `zcash:<test>?amount=0.0005&amount=0.01` | Rejection or the exact amount selected by the wallet |

For FT01b on the inline-example revision, give a fresh reviewer the W5 browser result. Ask them to run the Testnet example and record whether they identify both outcomes without help. Evaluate generator setup separately with the README command. Keep both tasks separate from independent ZIP labels and wallet imports.

For an FT01a support-log extension, freeze independent sanitized checkout and walletd examples with and without a populated `VK`, invoice ID and gateway ID. Label the expected masking spans and metadata categories before replay. Treat the checked-in excerpts as capacity cases.

Use a fresh empty profile. Attempt each import through the wallet’s link handler or scan workflow and record the specific entry point. Cancel before signing. Record accepted with exact fields, accepted with changed fields, rejected, or unavailable with the observed reason. Use only these public addresses. Keep account creation, seed display, balances, and wallet identifiers out of captures. Browser QR decoding establishes the payload separately. [Zingo PC releases](https://github.com/zingolabs/zingo-pc/releases) · [Zkool releases](https://github.com/hhanh00/zkool2/releases)

For a later FT01b extension, provide a synthetic checkout generator with a passing output, a duplicate-amount mutation, and a mode that succeeds but emits a log line. A fresh reviewer should add a local gate that passes the first case and fails the other two. Record whether the reviewer could attach the gate without hints and whether the public W5 control still runs. Record application-field assertions separately.

In the later FT01b wallet replay, run W5 and W1 in cleared forms for each pinned entry path before comparing recipient, zatoshis, memo, and the review state. Record an untested build or path separately. A new replay gets its own date and evidence identifier.

### Proposed collection extension · FT01b checkout release

Replay the repository Testnet control via `pnpm run test:checkout` and substitute the independent generator via `pnpm run audit:checkout` when collecting evidence.

Freeze separately before collecting any new outcomes. Pin the tested build, generator version, synthetic expected tuple, mutation list, wallet route matrix and baseline setup. Ask a reviewer to run the public W5/W1 control and wire the generator's passing, duplicate-amount and missing-output variants into a local job. Include an independently labelled valid wrong-amount case and a valid wrong-recipient or wrong-memo case. Run the paired checkout kit with fresh participants and freeze the task script digest and baseline version in the FT01b study record. Record which mutations failed the job, any incorrect acceptance, first action, hints, and time to a working job. Collect exact wallet import observations from cleared forms and record any missing route as unobserved. Keep FT02 advice assessment independent. [Capacity expectations](capacity-tests.md#checkout-order-and-route-acceptance--c08-extension) · [Comparative method](USEFULNESS-AND-CREATIVITY.md#comparative-decision)

FT01a follow-up plan. Independently label examples with and without named
transaction, payment and network fields. Record per-category misses, false
warnings and whether the user reviews the residual metadata after redaction.
The frozen fixture and its earlier results remain tied to their source build.

FT01a/b paired study extension. Freeze the expanded A/B fixtures before recruiting.
Score five exposure categories, the retained diagnostic and reproducer, the
isolated link's absolute amount error, and the participant's producer gate.
Record active time per stage and exclude sync or settlement waiting. The
automated replay supplies controls for the scorer, with participant timing pending.

FT01a public-format extension plan. Freeze independent synthetic variants of the ZGo
session memo, BTCPay invoice constraint detail, and walletd scan line before replay.
Label UUID source spans, metadata categories and expected payment validity separately.
Include ordinary UUIDs, shortened IDs, unrelated constraints, and invalid recipients
after masking. Count missed labels, false findings, over-masking and preserved payment
defects. Keep original posts out of the corpus and use no live lookups.

### FT01a/b mixed-log study plan

Freeze the two checked-in mixed logs as training examples. Prepare independent
paired variants for scored sessions and publish their digests before replay.
Counterbalance editor plus ZIP-321 checker and Guard. Capture time to the first
correct public artifact, remaining labeled fields, preserved diagnostic lines,
checkout-stage classification and whether any truncation discarded a labeled
signal. Compare full input, first and last 100 lines, and participant-selected
excerpts. Revalidate the same fixed URI in CI. Keep source logs and participant
artifacts local. Record sizes and outcome counts without the underlying values.

### FT01b successor plan · Rendered checkout QR

C08 rehearses the link-versus-image comparison in a separate synthetic checkout
page. Use an independently implemented checkout and participants for FT01b.

On a separate Testnet checkout, provide an order URI from a fixture independent
of the checkout renderer. Change between two orders and capture the QR element.
Compare the URI-only release result with the rendered QR gate for a stale image,
a corrected image, and an unreadable image. Record the checkout revision,
build digest, expected and actual action, and field names without retaining
customer data. Before running, freeze the new payload cases for memo validity,
recipient and network drift, one dense QR, plus a readable control. Test the
dense image on named devices under recorded conditions. Time independent
participants diagnosing the same cases manually and with Guard. Keep these
results distinct from the bundled preset timings. The frozen FT01b plan remains
the historical test record.

### Checkout incident follow-up

For FT01a, freeze sanitized independent samples containing public-format UFVK,
seed fields and RPC metadata with same-line and separate-line controls. For
FT01b, record wallet build, platform, network, import route, memo preservation,
indexed-recipient handling, and rejection or field values for the exact URI.
For FT01c, record source location and distinguish server API latency from
client reachability measured in Central Asia. FT02 requires an actual Testnet
invoice and recovery, provider ledger and measured cost. Controlled browser
fixtures belong to C01–C16 and do not replace these observations.

For the next independently frozen FT01a corpus, include shared NAT addresses,
absent client IPs, clock skew, malformed dates, shuffled lines and exported
support files. Count false associations and residual identifiers. FT01b
requires actual wallet versions and exact URI imports. FT01c requires
fresh references and repeated probes with location recorded. FT02 still
requires verified payment and final usage. Fixed examples are excluded.

For FT01a, include sanitized HTTP request records with Authorization headers
and English BIP-39 public vectors without key labels. Use checksum failures
and ordinary request logs as controls. For FT01b, test each indexed URI in
wallet import and compare all recipients and amounts before signing.

### Proposed usability extension · after-scan actions

For V7, show a fresh participant each synthetic result in isolation. Give
them three seconds to identify their next action. Record interpretation of
the leading verdict, first action and task completion separately. Include
an unobserved wallet import and an incomplete server comparison. A
Playwright timing run measures scan performance separately from this task.

### Structured log and regional collection extensions

For FT01a, label the expected raw spans in Node.js-style scalar headers,
raw pairs and arrays of distinct headers, plus quoted and escaped mnemonic
representations. Include benign controls and mixed payment cases. Use
synthetic credentials. If a maintainer supplies real formats, request
sanitized copies with private values replaced before transfer. Keep inputs
and labels on the review machine, share only aggregate outcomes and
the corpus digest, and verify deletion of temporary copies after review.
The repository C01 fixtures remain author-labelled.

For FT01c, record the location and provider of the probe host and the API
deployment separately. Measure direct gRPC from the regional host and
browser-to-HTTPS latency to the matching deployment as distinct samples.
Do not publish client IPs. Record source, transport, timeout, status,
reference completeness and all elapsed times. Repeat the frozen cadence
on each network and preserve failures in the denominator.

### FT02 follow-up · same-invoice review

For a future separately frozen run, record the review reason after an authorized
Testnet payment. In the existing browser session, select **Check report status**
and compare the invoice and provider order across requests. If multiple outputs
are present, record the reconciliation outcome and verify that inference did
not start. Record actual provider usage for attempted recovery.

### FT02 follow-up observation · 2026-12-20 UTC

The synchronized local Testnet wallet observed one 50,000-zatoshi output
with 24 confirmations for the reported recipient. The browser's original
report session reached inference. Overpay rejected the original Claude Haiku
order and the GPT-5 Mini backup with `upstream_unavailable`. Both authorizations
were refunded in full with zero capture, and no report was delivered. Separate
minimal probes using the catalog's Gemini Flash and DeepSeek Flash returned
the same rejection and zero capture. The initial five-cent probe was rejected
before order creation because its authorization was below the listing bounds.
No new Testnet payment was sent for these checks. This is an incident
observation on the working tree based on `3ee570326508a115613f343c01b1b866838e2884`,
with the buyer's browser and authenticated read-only provider reconciliation.
It does not establish successful FT02 fulfillment or a general service outage.

For FT01a follow-up, independently label HAR request and response header
records, reordered properties, escaped quoted Authorization values, and
non-Authorization controls. Freeze exact source spans before checking.
Compare copies byte-for-byte around the expected replacements, check the
copies again, and count partial masks as misses. Keep this run separate from
the C01 regression examples.

For FT01b, generate the W1–W7 replay kit and freeze the manifest digest.
Run a fresh form for each wallet and each route. Record camera route startup
failure separately from URI interpretation. W6 adds two indexed recipients,
separate amounts and a memo on the second recipient. W7 changes only W1's
amount while leaving a valid URI. Compare the independently expected fields
at import, and record fields the wallet does not expose as unobserved.

For FT01c, the local measurement script records each UTC attempt and its
readiness status. Keep source region and reference provenance with the run.
Repeat from an operator-confirmed network in Kazakhstan. Target RPC timing
can be observed even when reference validation is incomplete.

Before FT02 public acceptance, run the preview smoke script from outside
the deployment account. Preserve anonymous HTTPS access, Testnet availability,
and consent-rejection evidence. Then record a consented fresh paid invoice
and reopen it on another instance. Reopening a prior order establishes
read-path recovery for that order.

For FT01c display review, check the target hostname and port, observed heights,
branches and RPC timing. Compare the incomplete reason to the reference
configuration and retain any separately labeled HTTPS observation.
