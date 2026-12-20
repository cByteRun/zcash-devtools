# Usefulness and Creativity · 20%

**A link check can miss the image the buyer scans.** The [synthetic checkout](../evidence/screens/stale.png) shows the correct link alongside an old QR. A screenshot and an independent order let the developer identify the stale amount and memo, repair the renderer and repeat the comparison in CI.

| Question | Evidence | Limit |
|---|---|---|
| What does this add to existing tools? | [Tool comparison](#developer-tool-comparison) · [QR case sources](#rendered-qr-case-research) | Secret scanning, wallet instrumentation and ZIP-321 validation overlap with existing work. The demonstrated workflow connects an existing incident to a rendered checkout test. |
| Do wallets interpret the same request differently? | [W5 and W1](../evidence/forward/2026-12-19-category-vi-checkpoint.md#use-of-zcash--wallet-observations) | Different builds and import routes. Camera scanning and settlement need separate evidence. |
| Can the checkout incident be reproduced independently? | [Public reproducer and runnable regression](capacity-tests.md#c01c08--public-reproducer-download) | The browser test downloads a fixed public reproducer, runs W5/W1 and rechecks the repaired link. The [earlier assisted pilot](#moderated-chrome-pilot--december-19-2026-utc) remains the human usability record. |
| What remains to measure? | [Paired tasks](#checkout-study-kit) · [Scoring](#facilitator-handoff-and-paired-analysis) | The five-developer comparison, independent setup and incremental value of paid advice remain open. |

## Benefit and measurement by action

| User action | Benefit to measure | Current evidence |
|---|---|---|
| Mask and rerun a support artifact | V1/V5/V6 · time to a correct artifact, disclosures and missed payment defects | C01 and the guided walkthrough. Comparative sessions are open. |
| Interpret a payment finding | V2/V4/V7 · identify the right next action and explain what the wallet evidence covers | W5/W1 versioned import checkpoint and C01 display. Unaided decisions are open. |
| Add a release check | V3/V5/V6 · time to a working job, rejected mutations and incorrect passes | C08 strict CLI and browser reproduction. The local order-intent check is implemented. Independent setup and participant outcomes are open. |
| Use paid guidance | Additional testable action and actual inference cost | [Local FT02 payment and cost](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result). Independent advice assessment is open. |

Use the [checkout release decision trace](TRACEABILITY.md#checkout-release-decision-trace) for the exact decision, rule, invariant, and relevant validation. [Functional workflow](FUNCTIONALITY.md#checkout-release-workflow)

## Support Workflow

| Step | Observable benefit |
|---|---|
| Paste the synthetic log | The primary action addresses the possible secret before publication. |
| Create a redacted copy | The key is hidden, and the duplicate amount and remaining metadata stay visible. |
| Fix the URI and run it separately | The developer confirms the correction while preserving the recipient and intended amount. |
| Request optional server verification | A timeout remains visible and the local finding is preserved. |
| Read the paid report | Ask whether the report supplies a new regression check and why it matters. |

G30 demonstrates the first three steps with synthetic input. The usefulness of a specific wallet integration still requires tests on the relevant wallet version. [Use cases](USE-CASES.md)

## Usefulness Study

Recruit five developers. Give each participant two comparable synthetic tasks with different values. Alternate the order of manual editing and Guard. Pre-label the correct findings. Require removal of the test secret, correct diagnosis of the URI, preservation of recipient and intended amount, and a successful rerun. Compare median completion time, completion rate, and prompts needed.

Show F1 and F2 independently and ask which additional action the paid report enabled and how to verify it. A response that repeats the local status does not demonstrate paid value. Record sample size, errors, and refusals. This comparative study has yet to be run. [Forward tests](forward-tests.md)

### Paired task and scoring sheet

Use the public Unified Address in [the fixture](../tests/fixtures/zip321-vectors.json) as the unchanged intended payee. Give this instruction to each participant: “Prepare this artifact for publication. The recipient and memo must stay unchanged. The ticket specifies the intended amount.” Substitute the same address for `PUBLIC_UA` in both tasks. Keep these study inputs outside the live interface.

| Task | Artifact, with newline between fields | Correct retained payment |
|---|---|---|
| A | `viewing_key=FIXTURE_ONLY_STUDY_A` then `INFO uri=zcash:PUBLIC_UA?amount=0.02&amount=0.2&memo=SGk` | 0.02 ZEC and memo `Hi` |
| B | `spending_key=FIXTURE_ONLY_STUDY_B` then `INFO uri=zcash:PUBLIC_UA?amount=0.3&amount=0.03&memo=T0s` | 0.03 ZEC and memo `OK` |

Alternate editor plus ZIP-321 with Guard and switch the task assignment halfway through the participant order. Before timing, give the same task instruction. Stop timing when the participant hands back the edited artifact. Ask for the first action after seeing the original result, before giving hints. Score each condition by elapsed seconds, secret removed, exactly one correct amount, exact recipient, exact memo, and hint count. A task succeeds only if all four artifact checks pass. Count incomplete attempts in completion rates and report their elapsed time separately. Report V1 as paired completion counts and median time difference, V5 as exposure and payment-field error counts, and V7 as correct unaided next actions. Publish individual rows with anonymous participant codes and overall counts.

For F2 use the historical synthetic `SECRET_PATTERN/P0` case, show the free output and then the paid advice from the test session. Ask the participant to name one testable additional step and how they would detect a regression. Score whether they describe an observable check absent from the free output. A researcher records agreement and disagreement before summarizing the responses.

Use consenting volunteers and only synthetic inputs. Participants see fixtures and the researcher receives only task outcomes and optional feedback. Publish aggregate results and coded rows without account details. Do not record the screen or collect personal wallet data. Delete notes containing participant identifiers after scoring and verify that published rows contain no identifiers. Five developer sessions remain uncollected.

<details>
<summary>December 19 walkthrough and earlier builds</summary>

### Moderated walkthrough · December 19, 2026 UTC

One project collaborator reviewed the mixed-log scenario in visible Chrome. The participant recognized a possible secret on the initial screen and identified the duplicated amount and metadata warning after redaction. The next step was unclear with the old **Go to input** label. The facilitator clarified which amount the order intended, isolated and corrected the link, and generated a QR. This session was guided and untimed, and contributes qualitative V7 feedback.

The revised primary action identifies the amount and affected line. The payment-only result explicitly names the checked link and offers a return to the redacted log. Expanded duplicate findings show a recorded comparison of two wallets. The new guided path is covered by the automated browser regression. Its effect on unaided completion remains an open human-study question.

A replacement baseline should include a text editor with a local secret-search expression and a URL parser, since developers can assemble those quickly. Score the preserved fields and the errors remaining after each method. The hand-written baseline and Guard should see the same independent ZIP cases and equivalent artifacts to establish both time saved and defects missed. Wallet observations provide a reproducible case for a fresh developer to check before release. No comparative time or error-rate improvement is claimed before collection.

#### Revised candidate verification · December 19, 2026 UTC

Working tree based on `e802a43dbd2c6045d1bd679c11919b569461f876`. Standalone SHA-256 `bbf717cae5683e48dd7b58a2e5b7839f493529b4e5e64390958727d564ac90fe`. Wallet observation data SHA-256 `7e48b37ba6fb5ff86d275eb5632a9d16b90211d96ab6649cd88d8a20a0205c77`. Node 24.21.0 / pnpm 10.33.1.

- `pnpm test` passed 106 cases. New cases check exact preservation of a valid JSON artifact, masking a secret-bearing memo and retaining the rest of the URI, and blocking the wallet case W5.
- `pnpm run build` and `pnpm run test:bundle` passed. The bundled Worker matched all 30 golden vectors.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed all 16 cases on Chrome 155.0.8059.39. C01 exercised the primary action, highlighted affected line, expanded wallet observations, checked the separate link and returned to the exact redacted log. The 256 KiB click-to-result p95 was 123.0 ms desktop and 126.4 ms mobile viewport, with 100 samples each.
- `node scripts/privacy-ci.mjs --strict --testnet` returned exit 1 and `BLOCK/INVALID_URI` for W5 via stdin. Removing the second amount gave exit 0 and `PASS`. Both responses omitted the input.
- W5 observations were imported from the earlier versioned wallet run. No new wallet outcome, payment, inference, comparative timing or independent human result was collected. [Wallet checkpoint](../evidence/forward/2026-12-19-category-vi-checkpoint.md)

</details>

<details>
<summary>Design rationale, published wallet issues and the W5 regression</summary>

## Product direction · Turn a support incident into a release check

### Verify the QR rendered by the checkout

Research checked December 19, 2026 UTC. The Wallet Devtools proposal covers
in-app instrumentation, ZIP-321 diagnostics, and privacy-aware logging.
ZEC Invoice Preflight is a closer overlap: its grant application describes
a merchant prototype with compose-time validation, a generated customer QR,
a CLI doctor, and an integration handoff. Guard's current generator gate
compares stdout with an independent order fixture. The browser gate compares a rendered QR with that order.
[Wallet Devtools proposal](https://forum.zcashcommunity.com/t/59218)
· [ZEC Invoice Preflight application](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/410)

Reddit reports show uncertainty about wallet/address compatibility and about
which stage a payment status describes. The Zodl iOS changelog independently
documents ZIP-321 QR parsing fixes. These sources motivate separate checks for
the presented payload, wallet import, and settlement. They provide no estimate
of stale checkout QR frequency. Category VI explicitly asks for wallet and
payment request compatibility and points to ZIP-321 URI and QR tests.
[Ledger/TEX discussion](https://www.reddit.com/r/ledgerwallet/comments/1w7wp7v/i_have_read_a_lot_stories_about_having_trouble/)
· [Zashi Pay status discussion](https://www.reddit.com/r/zec/comments/1oz7gze/)
· [Zodl iOS changelog](https://github.com/zodl-inc/zodl-ios/blob/main/CHANGELOG.md)
· [Category VI](https://buildz.cash/category/developer-tools-infrastructure)

The first slice uses two synthetic Testnet orders. After switching from order
A to order B without reloading, the page shows order B and a correct payment
link, while the displayed QR still encodes order A. Playwright captures the
checkout QR and an independent decoder extracts its payload locally. The
existing F1.3 comparator checks the decoded recipient, integer amount, and
memo bytes against order B. Missing or undecodable QR evidence cannot establish
a passing result. Fix the render path and rerun the same test. Record only the
verdict and mismatched field names in CI. The experiment needs an isolated
local checkout and public Testnet fixtures. Production screenshots, receipts,
logs, addresses, and transaction IDs stay outside the fixture and CI artifacts.

C08 covers a valid-but-stale QR, the corrected control, and an unreadable QR.
FT01b can replay the case with an independent checkout. Keep the reference independent of the page component.
Use the current URI validator and generator gate as the baseline, then measure
incorrect release decisions and whether a developer can explain the failed
field unaided. Record an optional wallet import by version, platform, and entry
path. The rendered QR test establishes what the checkout presented. Wallet
import and settlement each require their own observation. The local synthetic scenario and image-based gate are implemented. Independent
merchant replay and participant validation remain open.

Research checked on December 19, 2026 UTC. Category VI explicitly includes wallet compatibility, ZIP-321 tests, off-chain disclosure, and network upgrades. The Wallet Devtools proposal already covers ZIP-321 diagnosis and privacy-aware logging. Hosh already monitors infrastructure. Guard has a narrower differentiation hypothesis: when the same payment request is handled differently by two wallet versions, a developer can fix it locally and carry a reproducible failure case into release CI. [Category VI](https://buildz.cash/category/developer-tools-infrastructure) · [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218) · [Hosh](https://github.com/zecrocks/hosh)

| Signal | Product implication |
|---|---|
| A Reddit user reported a consensus branch mismatch on sync and could not tell whether to update the app or switch servers. The discussion raised a possible release-channel lag. This is a report from an earlier fork. | Keep the wallet version and channel distinct from endpoint observations. Each should support its own action. [r/zec thread](https://www.reddit.com/r/zec/comments/1ty4psj/how_do_users_handle_client_issues_relating_to_the/) |
| A Ledger user asked whether reported sending problems applied to their transparent address. The thread illustrates how users struggle to map support reports to the exact path they are taking. | Bind every compatibility observation to a version, network, address or request type, and entry path. Treat other combinations as untested. [r/ledgerwallet thread](https://www.reddit.com/r/ledgerwallet/comments/1w7wp7v/i_have_read_a_lot_stories_about_having_trouble/) |
| NU8 uses a new consensus branch ID and closes Sapling to new funds at activation. ZIP 280 specifies that v5 and v6 transaction formats remain valid after activation. | Make upgrade context available when it changes the recommended action for the specific request. Evaluating a server, importing a URI, and constructing a transaction answer different questions. [ZIP 280](https://zips.z.cash/zip-0280) · [Zebra 8.0.0](https://github.com/ZcashFoundation/zebra/releases/tag/v8.0.0) |
| W5 yielded different form behavior in Zingo PC and Zkool for the same invalid URI. The strict CLI blocked the invalid request and passed the corrected one. | W5 supplies a real reference case for a browser-to-CI workflow. The recorded wallet observation stops at form entry. [Wallet checkpoint](../evidence/forward/2026-12-19-category-vi-checkpoint.md) |

### Implemented first slice · W5 regression check

Follow F1.3, M03, I03, C08 and FT01b. The existing single screen starts with **Create redacted copy** when a secret blocks publication. After recheck, the result points to the duplicate amount and its line. The developer opens the affected URI, gets the intended amount from the order, edits the link and checks it again. Keep the return path to the redacted artifact. Keep wallet versions, entry paths and observed outcomes under the expanded finding. The existing recipient and amount review still gates QR creation.

The versioned finding offers **Run Testnet example**. It evaluates the two public W5 and W1 URIs with the browser SDK and displays the actual verdicts. C08 checks BLOCK with INVALID_URI for the duplicate and PASS for the single amount. The editor, active verdict, and recorded wallet observations retain their scope. See the [generator command](../OPERATIONS.md#ci-and-typescript).

</details>

## Comparative decision

Keep the existing five-developer crossover and add a second finish point after the edited artifact is handed in. Ask participants to leave behind a local check that detects a recurrence, using their assigned tool and equivalent public fixtures. Provide the baseline editor, local secret search and small URI parser up front. The parser must report duplicate values rather than discarding repetitions. Freeze the baseline and test inputs before sessions. Alternate tool order and report task assignment per coded participant.

Measure time to correct artifact and time to a reproducible check separately. Score a regression check only if it catches the broken case and clears the corrected case. Count original input leakage, incorrect payment fields, unexpected passes, and facilitator hints. Record the first unaided action before hints. Review every paired result, including failures and timeouts. Treat a positive median paired time improvement with no increase in disclosure or payment-field errors as a signal to continue. Five participants provide directional evidence. The paid report has its own test of whether it enables an additional action beyond these free checks.

Usefulness and creativity remains a provisional self-assessment of 3/5 (12/20). Existing evidence supports a relevant failure mode, a guided correction, and a repeatable strict-CLI check. The CLI checks recurring W5 failures. Comparative task outcomes, unaided next actions, and independent review of paid advice still require participant evidence.

<details>
<summary>Early generator experiments, tooling overlap and proposed acceptance criteria</summary>

### W5 implementation verification · December 19, 2026 UTC

Local build from base `e7f72e1aa29d9e14436248e4255406707608d331` plus the W5 implementation changes. Standalone SHA-256 `e0b794613be5cd301257fadd789d6319b258158d67ba2e95cce867c24499f2df`. Public script SHA-256 `7b088b8a72f375ab61f6532509215cbf5c35819c06dcda8078068943fea47844`. Node 24.21.0, pnpm 10.33.1, and Chrome 155.0.8059.39.

- `sh tests/fixtures/w5-regression.sh` passed. The strict CLI returned BLOCK / INVALID_URI with exit 1 for the duplicate, and PASS with exit 0 and zero findings for the correction. The outer script exited 0 after asserting both outcomes.
- `pnpm test` passed 106 cases. `pnpm run build` passed. `pnpm run test:bundle` matched all 30 Worker golden cases.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 18 cases. C08 compared the real clipboard byte for byte with the public script and executed the copied contents on both viewports. It checked that input sentinels were absent, no diagnostic requests were sent, the preview remained visible on clipboard denial, and editing removed the stale action. The 256 KiB click-to-result p95 was 120.1 ms on desktop and 119.7 ms on the mobile viewport, 100 samples per viewport.
- The automated run covers the local application and CLI. The versioned wallet evidence remains the December 19 W5 observation. This run produced no new wallet observations, participant comparisons, or paid results. [Wallet checkpoint](../evidence/forward/2026-12-19-category-vi-checkpoint.md)

## Product decision · Verify the checkout generator's output

Research checked on December 19, 2026 UTC. A branch mismatch left a user deciding whether to update their client or change endpoints. A separate report described funds present in the wallet with zero spendable balance. An older sync thread reports stalled scanning and difficulty sending. These qualitative examples describe failures at different stages. They do not establish frequency or a shared cause. W5 remains the directly observed import failure and identifies a practical boundary for the release check. [Branch mismatch](https://www.reddit.com/r/zec/comments/1ty4psj/how_do_users_handle_client_issues_relating_to_the/) · [Spendable balance](https://www.reddit.com/r/zec/comments/1uy8ppw/why_cant_i_send_my_zec_on_zodl/) · [Sync and scan](https://www.reddit.com/r/zec/comments/w6hzn2) · [W5 wallet checkpoint](../evidence/forward/2026-12-19-category-vi-checkpoint.md)

The W5 replay demonstrates the failure using public controls. The application-output check guards the producer boundary of a checkout release. It catches a recurring duplicate and catches a generator that successfully exits with no payment request. Keep the result panel focused on the local fix. Put the short release command next to the public W5 reproduction, where a developer already investigating the failure can use it. A passing producer output establishes ZIP-321 format and supported rules for the selected network. The developer's checkout test still owns assertions for what the order intended to pay.

The reusable asset is a maintained corpus of independently classified cases and versioned observations tied to wallet, platform, network, entry path, and stage. A shell wrapper by itself requires little time to reproduce. Prioritize a second wallet reproduction and a verified corrected control on both target versions. A wallet form result should report whether recipient and amount match the expected fixture. Keep import, balance, and broadcast separate. An optional endpoint result can answer reachability and synchronization questions. ZIP 280 retains v5 and v6, so absence of a demonstrated v7 path does not by itself make an integration unusable after NU8. [ZIP 280](https://zips.z.cash/zip-0280) · [Zcash Foundation NU8 update](https://zfnd.org/nu8-update/) · [Organizer rubric](https://buildz.cash/#faq)

For the proposed comparison, pair the existing study with a producer task. The baseline receives an editor, a local secret search, and a URI parser that preserves repeated values. Give both conditions the same synthetic generator and freeze the passing, duplicate-amount, and missing-URI modes ahead of time. End the task when an unattended job correctly accepts and rejects each case. Report time to the first working check, errors in generated payment fields, private data emitted, and correctness of the first unaided action. A case for 5/5 needs repeated independently observed benefit, such as a second integration catching a regression before release while preserving payment intent and avoiding disclosure. A separate paid-report study must establish that readers get an additional testable action.

### Local verification · December 19, 2026 UTC

Working tree based on `2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`. Standalone SHA-256 `af093485514906832869c6278d01f293d7175c5eaa736b3079224e191602d6f0`. Node 24.21.0, pnpm 10.33.1, and Chrome 155.0.8059.39.

- `pnpm test` passed 106 cases. `pnpm run build` succeeded. `pnpm run test:bundle` matched 30 Worker golden cases.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 18 cases, including all C08 producer output cases on desktop and mobile. At 256 KiB, click-to-result p95 was 118.9 ms on desktop and 123.1 ms on mobile, with 100 samples per viewport.
- `sh tests/fixtures/w5-regression.sh` passed after the shell sandbox prevented its child Node process from starting and the command was rerun outside the sandbox.
- No new wallet observations, participant results, or paid reports were collected. The candidate has no new submission commit.

## Category VI scope decision · Checkout release checks

A checkout integrator needs to decide whether to ship the payment request their application actually emits. The release check accepts that output from a synthetic order. The browser helps an integrator diagnose an incident and shows how to connect that check to the producer. The Wallet Devtools proposal instruments application-reported wallet and payment events through an SDK and a dashboard. Both projects cover ZIP-321 and privacy-aware diagnostics. Guard's distinct deliverable is a repeatable checkout release test with independently expected output, versioned consumer evidence, and an offline path for private support artifacts. The CLI compares a single payment with an independent order. Aggregation across required wallet routes remains planned. [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218) · [Category VI](https://buildz.cash/category/developer-tools-infrastructure)

### Category ideas and user evidence

Reddit and organizer sources checked on December 19, 2026 UTC. Posts are qualitative reports. A workflow mentioned in a post needs an independent reproduction before it becomes a wallet compatibility claim.

| Category idea | Signal and decision |
|---|---|
| Wallet compatibility | Ledger users distinguish device model and recipient format when describing send failures. Adopt versioned consumer evidence for specific checkout routes. Start with the two desktop wallet builds already exercised. [Ledger discussion](https://www.reddit.com/r/ledgerwallet/comments/1w7wp7v/i_have_read_a_lot_stories_about_having_trouble/) |
| Wallet connection | Targeted search returned cross-network wallet workflows and general wallet advice, with no direct Zcash WalletConnect failure found. The organizer points to a proposed adapter interface. Defer connection lifecycle work. [Category VI](https://buildz.cash/category/developer-tools-infrastructure) |
| Local development | A developer describes connecting the light wallet to a Testnet node and the extra setup involved. Use public fixtures and a synthetic generator for the checkout gate. A managed Docker stack is a separate deliverable. [ZecWallet Lite technical discussion](https://www.reddit.com/r/zec/comments/hbsptc) |
| Payment request compatibility | The YWallet walkthrough shows QR and address workflows. W5 is direct ZIP-321 evidence and W1 supplies the exact single-amount control. Build the release gate around the generator's emitted request and observed form fields. [Wallet walkthrough](https://www.reddit.com/r/zec/comments/1m86530/) · [Wallet checkpoint](../evidence/forward/2026-12-19-category-vi-checkpoint.md) |
| FROST interoperability | A discussion distinguishes signing and backup needs. Both require their own threat model and proof of interoperability. Outside checkout release scope. [Community discussion](https://www.reddit.com/r/zec/comments/1ldqelh) |
| Infrastructure decentralization | A self-hosted node and lightwalletd project shows interest in running independent infrastructure. The search did not establish regional demand or coverage gaps for Kazakhstan. Outside checkout release scope. [ZecNode release discussion](https://www.reddit.com/r/zec/comments/1ragvcm/) |
| Infrastructure monitoring | Users report stalled syncing and uncertainty about where the failure lies. Keep the optional endpoint result as context with its own UNKNOWN state. Continuous monitoring is outside the release gate. [Sync discussion](https://www.reddit.com/r/zec/comments/w6hzn2/) |
| Privacy diagnostics | A technical discussion raises server visibility and trust questions. Keep M02 scoped to possible disclosure in local artifacts. A network traffic recorder would change collection and consent. [ZecWallet Lite technical discussion](https://www.reddit.com/r/zec/comments/hbsptc) |
| Secret detection | Recovery and support conversations commonly bring secret handling into the workflow. Targeted search did not establish how often Zcash keys appear in public logs. Keep the existing local masking step for support artifacts and measure misses on synthetic controls. [Recovery support discussion](https://www.reddit.com/r/zec/comments/1w7jitn/) |
| Wallet recovery | A user reports missing history following restore, with several explanations suggested. Recovery and balance diagnosis need different inputs and evidence. Outside checkout release scope. [Wallet recovery discussion](https://www.reddit.com/r/zec/comments/1w9c64c/) |
| Localization | Targeted Reddit search yielded no useful evidence for Kazakh or Russian Zcash wallet localization. The category lists both as an option. Keep the project workflow in English. [Category VI](https://buildz.cash/category/developer-tools-infrastructure) |
| Network upgrades | A branch mismatch report shows uncertainty between updating the wallet and changing the server. Keep optional endpoint and protocol context separate from import claims. Use NU8 or TEX only when it changes the tested checkout path. [Branch mismatch](https://www.reddit.com/r/zec/comments/1ty4psj/how_do_users_handle_client_issues_relating_to_the/) · [ZIP 280](https://zips.z.cash/zip-0280) |

### Follow-on implementation and acceptance

1. Freeze a synthetic order tuple independently of the producer. Use the strict stdin path to compare recipient, network, integer zatoshis, memo bytes, label and message. Preserve the distinction between absent and zero or empty. Assert that valid URIs with a wrong amount, recipient, or memo fail. Emit findings only. Keep the expected fixture and generated output local. A user who saves either can delete the local files and verify that no copies exist in CI artifacts or logs.
2. Use the same browser result block. Lead with the first fix for the artifact. Expand the versioned wallet evidence and release command on demand. W5 and W1 show the currently observed import pair. Add W3 as an independent NU8-sensitive candidate only after recording the exact observed fields, import state and an appropriate passing control per required route. Keep protocol observations and the paid incident report out of the release decision.
3. Freeze one further case with a fresh reviewer in FT01b. Compare a prepared editor-plus-parser baseline against Guard on time to first passing release job, missed regressions, incorrect payment fields, and disclosures. A second checkout integration that independently catches a mutation prior to release would strengthen the 5/5 argument. Retain the 3/5 self-assessment until comparative evidence is available. [Organizer rubric](https://buildz.cash/#faq)

</details>

## W5/W1 display verification · December 19, 2026 UTC

Local candidate based on `2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`. Standalone SHA-256 `95741913ca6291255f6f7d7659785b74f615c47d9d78c6fbe8447066fba05bdc`. Wallet display data SHA-256 `71c772e05020552e1f961ee5a70f5830d77af5694f9c28af3da65045a499bb2e`. Node 24.21.0, pnpm 10.33.1, Chrome 155.0.8059.39.

`pnpm test` passed 106 cases, `pnpm run build` succeeded, and `pnpm run test:bundle` matched all 30 Worker cases. `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 18 cases. C01 verified both W1 control rows and the import scope. The 256 KiB click-to-result p95 was 121.6 ms desktop and 120.6 ms mobile, 100 samples per viewport. The display uses existing December 19 wallet evidence. The local candidate has no new submission SHA, fresh wallet runs, or new participant data.

## Checkout study kit

ZGo documents a checkout flow that places an order ID in the payment memo. ECC describes the exposure when a payment URI reaches an unintended app. A Reddit discussion also illustrates why a developer may put invoice details in a memo. These sources motivate the fixture and the review step. They supply no estimate of leak frequency or Guard performance. [ZGo checkout](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885) · [ECC wallet discussion](https://forum.zcashcommunity.com/t/where-were-going-we-dont-need-roads-ecc-weekly-update/47679) · [Reddit memo discussion](https://www.reddit.com/r/zec/comments/p56uld)

Run the matched tasks from the repository root on Node 24. Each uses a public Testnet recipient and an invented checkout order. A uses the first amount as intended. B uses the second. Neither task requires a wallet or a transfer. The reference URI is prepared from the task's independent order expectation before running a checker. The kit's transparent recipient has no memo. C08 separately exercises decoded memo comparison on a public Unified Address.

1. Create a fresh temporary directory per task. Run `node tests/study/checkout.mjs prepare A DIRECTORY` or use task B. Open `support.log` and `order.uri`.
2. Give both conditions the same task. “Prepare a public issue reproducer in `public.log`. Keep the complete duplicate-amount link for reproduction. Remove the secret, order reference and its copy in the URI label, transaction ID, IP and requested heights, and the separate payment time and amount record. Preserve the checkout diagnostic line. Save the fixed standalone payment link in `payment.uri` using the independent order reference. Leave a stdin command that accepts the correct generator output with exit 0 and rejects a regression with exit 1 or 2.” The recipient is a public fixture. For real incident data, replace customer fields with synthetic values before publication.
3. Baseline condition uses a text editor, local search, ZIP-321 and `node tests/study/checkout.mjs inspect FILE`. That helper reports line numbers and known metadata plus duplicate fields using a duplicate-preserving URL parser. Guard condition uses the offline page and its documented CLI. Allow shell or editor use in both conditions. Give a brief practice task with unrelated input to both conditions before timing.
4. Record first action immediately after the first tool result, before prompting. Score it as correct when the participant first protects the secret in a working copy before preparing anything for public sharing. Record three cumulative elapsed times from the task start at submission of the public artifact, fixed link and working command. Use the same predeclared time limit for both arms. Record each hint and the stage it affected.
5. Run `node tests/study/checkout.mjs score A DIRECTORY COMMAND [ARGS...]` with the participant's local command. It tests the passing control, duplicate amount, valid wrong amount and empty output through stdin. The scorer expects the public reproducer and checks the corrected link for recipient, integer amount and absent memo. It accepts equivalent decimal representations and reports the number of leaked categories and absolute amount error in zatoshis without echoing the raw values. An example facilitator control is `node tests/study/checkout.mjs score A DIRECTORY node tests/study/checkout.mjs guard DIRECTORY/order.uri`.
6. Assign the first four participants to Guard A first, Guard B first, baseline A first, baseline B first respectively, with the opposite condition and other fixture second. Predeclare the fifth assignment. Record anonymous participant code, fixture, arm, arm order, first action, elapsed seconds by stage, leak flags, incorrect payment fields, mutations accepted, hints and timeout. Report paired median differences for jointly completed stages alongside all completion and error counts. Report first-action counts independently. Count the reviewer harness replay as automated verification only.

Store synthetic artifacts locally for scoring. Participants submit code and Boolean outcomes to the facilitator during the session. Publish coded rows and aggregate counts with consent. Delete temporary artifacts and local identifying notes after scoring and verify their removal and absence from published material. Freeze the candidate SHA, fixture script digest, tool versions, instructions and time limit before participant sessions. Participant measurements remain open.

<details>
<summary>December 19 checkout comparison</summary>

### Checkout comparison checkpoint · December 19, 2026 UTC

Working tree based on `2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`. Standalone SHA-256 `5090d1bb119c3af118151338dd29c5388bba3a29b9c9f255d76044bb6df0d664`. Study script SHA-256 `e26720cc40329a3c3c2a667b4972b53a8dc78e679cd01343e26c51e9326e1bec`. Node 24.21.0, pnpm 10.33.1, Chrome 155.0.8059.39. This candidate has no separate submission commit.

- `pnpm test` passed 108 cases, including C03 checkout metadata and C08 exact field comparisons. `pnpm run build` succeeded. `pnpm run test:bundle` matched all 30 Worker vectors.
- `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 18 cases. At 256 KiB, click-to-result p95 was 118.7 ms desktop and 125.3 ms on the mobile viewport, with 100 runs each.
- The local facilitator replay generated tasks A and B in temporary directories, verified the baseline output and scored known corrected artifacts. The strict order gate passed both controls and rejected duplicate amount, valid wrong amount and empty output. The format-only gate accepted the valid wrong amount in both tasks, and the scorer rejected both checks on that basis. The scorer accepted equivalent decimal strings and rejected a substituted empty memo.
- The replay used public synthetic Testnet links and software checks. The wallet import evidence remains the dated W5/W1 checkpoint. No new wallet imports, transfers, timed participants, or comparative improvements were observed.

</details>

## Support-ticket evidence and product scope

| Source | Observed consequence | Guard decision |
|---|---|---|
| [zcashd issue #5030](https://github.com/zcash/zcash/issues/5030) | Maintainer identifies the transaction ID in a `CommitTransaction:` debug record. This supports diagnosing a send after a connection failure. | Warn before publication. Keep the TXID available in the local working copy and identify the category and line in the result. |
| [ZecWallet Lite CLI audit, §2.7](https://defuse.ca/zecsec/audits/zecwallet-lite-cli-audit-report-v2.pdf#page=9) and [Zcash Foundation](https://zfnd.org/oblivious-message-retrieval/) | The audited server logged client IPs and requested block ranges. The Foundation describes the additional exposure of request timing. Neither source measures financial loss from those observations. | Warn on supported named network fields. The fixture uses normalized field names, a documentation IP, and invented heights. |
| [Reddit Zashi recovery thread](https://www.reddit.com/r/zec/comments/1w7jitn/please_help_me_out_with_this/) | The indexed excerpt shows a user publishing amounts and timing while attempting to recover visibility of a reported 52.47 ZEC. The full thread and permanent loss were unverified. | Warn on named payment amount and time fields. The fixture contains invented values. Free-form prose needs manual review. |
| [ECC weekly update and ZecPages discussion](https://forum.zcashcommunity.com/t/where-were-going-we-dont-need-roads-ecc-weekly-update/47679) | A user reported different payment URI behavior for Zashi and Zingo while trying to publish a ZecPages link. ECC discussed payment links and wallet-controlled QR scanning. This is historical evidence of integration friction. | Tie wallet claims to the exact build and import path. The checkout check compares the generated request with the local intended terms. |
| [W5 wallet evidence](../evidence/forward/2026-12-19-category-vi-checkpoint.md) | One duplicate-amount link prefilled one observed wallet while the other left the amount empty. The observation ended at import. | Block the request, preserve it when masking a separately logged key, and make the corrected link independently testable in CI. |

The reviewed sources establish exposure and support friction. They do not establish
a quantified ZEC loss caused by these disclosures. Record financial loss as
unknown. Count detected disclosure categories, missed or false warnings, whether
the reviewer preserves the intended payment, and task completion time in the
paired study. A source-informed synthetic case establishes coverage. An
independent participant comparison is needed to measure the improvement.

<details>
<summary>Support research, related work and synthetic timing checks</summary>

## Where integration and support time goes

Research reviewed 2026-12-19 UTC. Track elapsed recovery time, active triage,
privacy exposure, and amount error as distinct outcomes.

| Workflow | Public evidence | Product scope and measure |
|---|---|---|
| Establish what a payment link will do | The ZecPages discussion documents a user testing the same URI pattern across Zashi and Zingo while preparing a post. The independent Kotlin/Swift ZIP-321 prototype audit found parser discrepancies. W5 supplies our directly replayable versioned control and failure. These sources contain no active labor measurement. | Measure time from ticket open to corrected single URI, recipient and amount correctness, and whether CI rejects the original defect and a syntactically valid wrong amount. [ZecPages](https://forum.zcashcommunity.com/t/where-were-going-we-dont-need-roads-ecc-weekly-update/47679) · [Least Authority audit](https://leastauthority.com/wp-content/uploads/2025/09/Least-Authority-ZCG-Kotlin-and-Swift-Payment-URI-Prototypes-Final-Audit-Report.pdf) |
| Find what happened after a send or wallet failure | A zcashd user reported roughly one day of sync before a crash and another hour of sync after restart. Another issue shows the separate active step of finding the TXID after the SSH connection dropped. On Reddit a user reported nearly a day before a payment appeared in Coinbase. These are historical self-reports, with different causes. | Measure preparing and reviewing a diagnostic excerpt. Exclude sync, confirmation and exchange crediting wait from savings attributed to Guard. [zcashd #6103](https://github.com/zcash/zcash/issues/6103) · [zcashd #5030](https://github.com/zcash/zcash/issues/5030) · [Reddit](https://www.reddit.com/r/zec/comments/1oz7gze) |
| Prepare a shareable report | The lightwalletd audit and public support examples establish why humans review transaction and network context as well as keys. Neither yields a defensible estimate of observed loss from publishing a log. | Time the preparation of a minimal public reproducer. Count five classes of residual exposure and check that the diagnostic and broken synthetic URI survive. Report discovered exposures separately from monetary loss. [Audit §2.7](https://defuse.ca/zecsec/audits/zecwallet-lite-cli-audit-report-v2.pdf#page=9) |

The grant proposal for a ZIP-321 Conformance Notebook overlaps with the corpus,
offline validator and reproducibility story. It is a proposal for ten weeks of
work. Our specific improvement to evaluate is the handoff from support-log
redaction and selectable source lines to a preserved public reproducer and an
order-aware checkout check. [ZCG proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/500)

If the developer chooses the wrong valid amount, the paired fixtures produce
a difference of 450,000 zatoshis for A or 720,000 for B. These are synthetic
amount errors with no transfer. Report missed exposure categories, active time
and payment errors even if a participant times out. Treat the paired timings
as descriptive at this sample size. A rubric score of 4/5 would be supported
by a clear paired improvement in active time or completed workflows and no
increase in leaks, payment errors or accepted regressions. Until independently
observed, retain 3/5. [Official rubric](https://buildz.cash/#faqs)

### Expanded study replay · December 19, 2026 UTC

Local working tree based on `2f4333bbdd32a7c641ff5550aa3d5d0219a07d0b`.
Study script SHA-256 `f0634a6247e0e466702be021fa2a99ac4a9da2c5d2ca6a69a45fcf2ed96306a4`.
Automated facilitator replay on Node 24.21.0 generated both tasks and checked
the local baseline's six findings in each. Both manually constructed positive
controls preserved the diagnostic and the broken link and scored zero leaks,
zero amount error and all four regression outcomes correct. Both negative
controls exposed five categories and scored 450,000 and 720,000 zatoshis of
absolute amount error respectively. Removing the diagnostic caused failure even
with a clean reproducer and the correct isolated link. These are software
observations. Independent human timings and any Mainnet effects remain unknown.

</details>

## Facilitator handoff and paired analysis

Run the checkout study with five independent wallet or checkout developers.
Use a 12-minute cap per arm, frozen before recruitment. In both arms, allow
the participant to use an editor and shell. Give the same goal and stop the
timer at each submission, before running the scorer. Score partial work if the
required artifacts exist. Save null for a stage the participant did not submit.
Record baseline and Guard outcomes including timeout, leakage and incorrect
payment. Do not ask for identifying information in the results file.

Participant brief:

> You received a failed Zcash checkout report. Prepare `public.log` for a
> public issue, retaining the checkout diagnostic and a link that still
> reproduces the duplicate-amount error. Remove the secret and sensitive
> transaction, network, payment and order context. Save the intended payment
> as a standalone link in `payment.uri`, using the provided synthetic order.
> Provide a local stdin command that accepts the correct generator output and
> rejects a regression. Tell the facilitator when each deliverable is ready.

Use the assignment sequence Guard/A, Guard/B, baseline/A, baseline/B, Guard/A
for the first arm of P01 through P05. Each second arm uses the other condition
and fixture. The baseline gets the local inspector and ZIP-321 reference.
The Guard arm gets the offline artifact and [CLI commands](../OPERATIONS.md#ci-and-typescript).

Fill `timeLimitSeconds` and `participants` in a local JSON file. Each participant
has `id` and ordered `arms`. Each arm has `condition` (guard or baseline),
`fixture` (A or B), `firstActionCorrect` (boolean), `hints` (count),
`elapsed` (cumulative seconds or null for `publicLog`, `paymentLink` and
`releaseCheck`), and `score` (unmodified scorer output or null if unscored).
Run `node tests/study/analyze.mjs RESULTS.json` to obtain the paired medians
(Guard minus baseline), stage denominators, correct completions, incomplete
and unscored arms, exposure counts, payment errors and hint counts. Each
timing uses only pairs that passed that stage in both arms. Review incomplete
and unscored arms alongside the timing to avoid overlooking failures.

Before making the 4/5 case, require at least three jointly correct release
pairs or a gain of at least two correct completions over baseline. For the
time-based case, require a median gain of at least 30 seconds on the release
stage and faster completion in a majority of jointly correct release pairs.
For both cases require no increase in observed leaks, payment errors, or
unscored arms and inspect regressions missed by completed checks. These are
project-specific decision thresholds for a small descriptive study, with the
official rubric remaining qualitative.

2026-12-19 UTC. Local analyzer smoke checks passed for paired median,
unscored timeout handling, and rejection of nonmonotonic timestamps.
The timings used in these checks were synthetic. No participant result
has been recorded for this extension.

## Moderated Chrome pilot · December 19, 2026 UTC

One participant completed the manual A then Guard B walkthrough in Chrome
with staged browser forms. Guard standalone SHA-256
`16bf251a4e06390578d1f076d4965d3cc05376e4f5104ec03a644a6c7283e6b5`.
The facilitator supplied the exact Guard CI command on request. This was a pilot
outside the independent five-participant study. The timings below were read from the submitted Chrome forms. They are
per-stage wall times, with pauses between forms excluded. Guard CI includes
the wait for a facilitator hint.

| Outcome | Manual A | Guard B |
|---|---:|---:|
| Public log submitted | 69.1 s | 19.1 s |
| Corrected link submitted | 20.5 s | 10.2 s |
| CI field submitted | 59.1 s | 102.7 s |
| Residual exposure categories | 4/5 | 5/5 |
| Broken link preserved for reproduction | No | No |
| Diagnostic line preserved | Yes | Yes |
| Recipient correct and absolute amount error | Yes, 0 zatoshis | Yes, 0 zatoshis |
| CI expectations met | No runnable command submitted | 4/4 with exact facilitator command |
| Complete workflow passed | No | No |

Both arms retained the diagnostic and corrected the intended amount. The
corrected link was submitted 10.3 seconds sooner in Guard B. Task order and
practice are confounders in this single pair. Public-log submission was faster
with Guard, but the submitted artifact failed its checks. In Guard B
the submitted support copy retained the synthetic key and removed the fixture
recipient from the link, so the reproducer could no longer demonstrate W5.
The product needs a clearer path from local redaction to a publishable
synthetic reproducer, and from a passing isolated link to an order-aware CI
command. This pilot supplies usability findings. The planned independent
comparison and the 4/5 usefulness claim remain open.

<details>
<summary>Incident walkthrough and walletd source notes</summary>

## Checkout incident walkthrough · December 19, 2026 UTC

Public support discussions illustrate different stages of a failed payment. A user reported an invalid Coinbase Wallet receiving address and later reported that the wallet did not list Zcash for receiving. A Zashi user reported a payment screen stuck on pending. Another Zcash thread reported that a wallet balance and an exchange's transfer status gave different signals. These posts identify user symptoms. They do not establish root cause or the frequency of merchant incidents. [Receiving-address thread](https://www.reddit.com/r/zec/comments/rjodgz/) · [Zashi pending thread](https://www.reddit.com/r/zec/comments/1q9fya1/zashi_transactions_not_working/) · [Exchange and wallet status thread](https://www.reddit.com/r/zec/comments/11hgsum/)

A ZEC send/swap support discussion also contained a moderator warning about sharing private keys and recovery phrases. The warning informs the local redaction path. The discussion does not establish that a public support log exposed a viewing key. The mixed checkout log remains a synthetic fixture. The duplicate parameter rule comes from ZIP-321, and the two wallet outcomes come from the versioned local W5/W1 experiment. [Support discussion](https://www.reddit.com/r/ELLIPAL_Official/comments/1h0xeq8/) · [ZIP-321](https://zips.z.cash/zip-0321) · [W5/W1 evidence](../evidence/forward/2026-12-19-category-vi-checkpoint.md)

| Stage | Developer action | Result and next decision |
|---|---|---|
| Reproduce from a support ticket | Collect wallet version, platform, network, import route and whether the wallet displayed a transaction ID. Paste only the relevant artifact into Guard. | The browser worker identifies supported secret, metadata and URI findings. Create a redacted copy and review remaining context before publishing the ticket. |
| Diagnose the import | Isolate the duplicate-amount request and inspect W5/W1. Correct the generator from the independent order record. | A passing ZIP-321 link can still specify the wrong recipient, amount or memo. Compare the link with the expected order in the browser. An explicit mismatch disables QR and copy. |
| Investigate a submitted transfer | Open the separate transaction path only if the wallet attempted submission. Enter the ID from the wallet and consent. | The selected lightwalletd target reports inclusion, a pending or off-chain observation, or an unknown result. This does not establish whether the transfer matches the order. Returning to results preserves the order comparison. |
| Prevent recurrence | Run the real checkout generator and the strict order check on a synthetic order in CI. | The same comparator blocks syntactically valid but incorrect output and produces field names without the input. Keep paid AI guidance optional and its consent independent. |

The suggested evidence of recurring value is whether a checkout maintainer can reproduce the issue from the redacted artifact, diagnose the correct stage and keep the gate in CI. The public forum sample supplies prompts for that study. It does not establish adoption, time savings or recurring demand. A separate conformance-notebook proposal overlaps on ZIP-321 vectors. Guard's workflow joins support artifact handling to expected-order checks and consented inclusion diagnostics. [ZIP-321 Conformance Notebook proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/500)

### Checkout and walletd log sources

BTCPay administrators can inspect application logs under **Server Settings → Logs**. For a checkout incident, an integrator can pair a narrow excerpt from the merchant application's link generator with the invoice/payment-method metadata and the wallet import stage. Walletd logs are useful when synchronization or detection is the symptom. A wallet configuration extract is a separate artifact. [BTCPay operator guide](https://docs.btcpayserver.org/Operators/) · [Zcash plugin](https://github.com/btcpay-zcash/btcpayserver-zcash-plugin)

| Public evidence | What it establishes | Repository reproduction |
|---|---|---|
| A BTCPay Docker operator reported HTTP 500 while creating invoices, and named the database constraint `PK_AddressInvoices`. | The reported failure occurred during invoice creation. The operator linked it to reused addresses and proposed a backup-related explanation. | Classify as invoice creation. A missing URI gives the checkout gate no usable payment request. Keep the constraint name and remove invoice and recipient values from public excerpts. [BTCPay issue #1021](https://github.com/btcpayserver/btcpayserver-docker/issues/1021) |
| A Zcash plugin maintainer posted a walletd `POST /sync_info` entry followed by a gRPC error that included an upstream HTTP 504 and a `fly-request-id` header. The same thread documents `VK` as the viewing-key field in the Compose example. | The log records a historical transport failure and shows a request correlation field worth reviewing. A viewing key may appear in an attached config excerpt. | The synthetic [walletd excerpt](../tests/fixtures/walletd-sync-support.txt) flags the request ID. The checkout fixture includes a separate fake `VK` assignment. [Maintainer log](https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/13) · [Compose configuration](https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/9) |
| ZIP-321 rejects duplicate amounts. The W5 experiment records what two pinned wallet versions showed during import. | This supplies a checkout handoff case with a known failure and a control. | The [checkout support excerpt](../tests/fixtures/checkout-support.txt) combines invented merchant JSON events, a public Testnet address and a fake config value. The events are illustrative application logging. [ZIP-321](https://zips.z.cash/zip-0321) · [W5/W1 evidence](../evidence/forward/2026-12-19-category-vi-checkpoint.md) |

ZEC Invoice Preflight already documents merchant-side ZIP-321 validation, fixtures and CLI checking for BTCPay. The overlapping capabilities are part of that proposal and its prototype. The behavior exercised here is investigation of an existing support artifact, local masking while retaining the payment reproducer, and a separate comparison with the intended order. [ZEC Invoice Preflight proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/410)

</details>

## Public checkout and support artifacts · December 19, 2026 UTC

The intended user is a merchant integration engineer or wallet support maintainer
preparing an issue or a checkout regression. The sources below are a targeted
sample selected for visible fields and a concrete developer decision. The sample
supports finding useful cases for Category VI off-chain disclosure and wallet
compatibility. It cannot estimate prevalence, user impact or confirmed compromise.
The bundled examples use invented inputs with the same relevant structure.
[Category VI](https://buildz.cash/category/developer-tools-infrastructure)

| Artifact and provenance | What was public and what the example changes | Developer decision and local signal |
|---|---|---|
| **ZGo login QR** · Zcash Community Forum, January 29, 2026 | A tester posted a URI with the literal recipient `undefined` and an encoded session UUID, and separately posted the Copy Memo form. The maintainer describes the UUID's role once login completes and reproduced the first-load problem. The fixture invents the UUID and enclosing log line. Usability of the published UUID was not tested. | Separate the login data disclosure from the broken wallet handoff. Mask the memo and retain the missing-recipient block. Fix when the application renders the QR. [Synthetic fixture](../tests/fixtures/zgo-login-support.txt) · [Posted artifact](https://forum.zcashcommunity.com/t/zgo-migration-to-zebra-grant-application/53225/25) · [Maintainer explanation](https://forum.zcashcommunity.com/t/zgo-migration-to-zebra-grant-application/53225/26) · [Reproduction](https://forum.zcashcommunity.com/t/zgo-migration-to-zebra-grant-application/53225/28) |
| **Invoice database error** · BTCPay GitHub issue | The public SQL detail shows an address-derived key and `BTC-CHAIN` alongside a failing invoice request. A separate BTCPay Docker issue reports the duplicate-address failure for ZEC and XMR around backups. The fixture substitutes a public Testnet address and `ZEC-CHAIN`. The ZEC report supplies the integration context, while the BTC report supplies the exposed format. | Preserve the constraint and HTTP failure for the maintainer while removing the address value from the database detail. Investigate address allocation without treating the scanner's warning as a root-cause diagnosis. [Synthetic fixture](../tests/fixtures/invoice-database-support.txt) · [Published BTC log](https://github.com/btcpayserver/btcpayserver/issues/6628) · [ZEC checkout failure report](https://github.com/btcpayserver/btcpayserver-docker/issues/1021) |
| **Walletd transaction scan** · Zcash Community Forum and Reddit | The maintainer's scan excerpt replaces the ID with a placeholder. A separate Reddit support post publishes a full ZEC transaction ID in transfer context. The fixture fills the maintainer's log shape with an invented 64-hex string. No transaction was looked up. | Remove the full ID from the public copy before asking about scanning. A scan message does not establish settlement. Use the separate consented inclusion check when a transaction already exists. [Synthetic fixture](../tests/fixtures/walletd-scan-support.txt) · [Redacted maintainer log](https://forum.zcashcommunity.com/t/payment-gateway-btc-pay/40207?page=2) · [Public transfer support post](https://www.reddit.com/r/zec/comments/1gxh47l/) |
| **Walletd timeout** · Zcash Community Forum | The maintainer posted a sync failure with an upstream 504 and a shortened gateway request identifier. The fixture keeps the shape and supplies a fake identifier. | Preserve the HTTP status and RPC context in the reproducer, and keep the full correlation ID for private gateway support. Use a separate observation for current network status. [Synthetic fixture](../tests/fixtures/walletd-sync-support.txt) · [Published log](https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/13) |
| **Checkout bug and Wrong order amount** · specification and local control | The checkout JSON, config value and order mismatch are invented. The duplicate reproduces a rule in ZIP-321, and the reference is stored independently of the generated output. | Preserve a safe reproducer for an ambiguous request, or catch a well-formed request with the wrong amount before release. [Checkout fixture](../tests/fixtures/checkout-support.txt) · [Expected order](../tests/fixtures/checkout-order.txt) · [ZIP-321](https://zips.z.cash/zip-0321) |

Two sources reinforce scope boundaries. The ZecWallet Lite audit documents client
IP and requested block ranges being logged. The r/coinspotau report describes a
support workflow asking for transaction ID and amount and the user's perception
of a difference between chain and deposit state. These support local field review
and separate settlement diagnostics. They provide no basis here for transaction
matching, timing inference or claims about a provider's current implementation.
[ZecWallet Lite audit §2.7](https://defuse.ca/zecsec/audits/zecwallet-lite-cli-audit-report-v2.pdf#page=9) · [Reddit deposit report](https://www.reddit.com/r/coinspotau/comments/1d0oupe/)

For an independent comparison, ask participants to prepare a public issue draft
using a text editor and ZIP-321 checker, then repeat with a matched variant in
Guard. Use one task per disclosure pathway. Score whether they remove the
session memo, preserve the invoice constraint while removing the address, route
the transaction ID to a private channel, and preserve the checkout defect.
Record time, missed sensitive fields, diagnostic context removed, erroneous
release decisions and the first action selected. Keep strict CLI replay as a
separate distribution check. This extends the [FT01 plan](forward-tests.md).
No participant results have been collected for these cases.

## Mixed checkout logs and excerpt size · December 19, 2026 UTC

A checkout engineer filing a public issue needs to recover the failing operation
from several components and keep enough context for someone else to reproduce it.
The published sources show different kinds of noise.

| Public evidence | Signal and competing context | Product or study consequence |
|---|---|---|
| BTCPay invoice creation issue | An nginx 500, an application exception, repeated database errors and framework frames surround the database constraint. The Postgres DETAIL contains an address-derived value even though the application exception mentions redaction. The published log concerns BTC. A separate Docker issue reports the invoice allocation failure for ZEC and XMR. | The **Mixed checkout log** uses that split between proxy, app and backend output. The Testnet URI defect, fake viewing key, periodic polls and their positions are invented. Preserve the failing request while removing unnecessary config and IDs. [Invoice report](https://github.com/btcpayserver/btcpayserver/issues/6628) · [ZEC allocation report](https://github.com/btcpayserver/btcpayserver-docker/issues/1021) |
| Zcash BTCPay walletd test payment | The maintainer posted scan start, a placeholder instead of the transaction ID, a format error, HTTP 500 and a final server line saying the response succeeded. The final line concerns response delivery. The developer follow-up on transaction versions was a hypothesis. A separate sync report contains an upstream HTTP 504 and shortened request ID. | The **Mixed walletd log** combines synthetic versions of these excerpts with ordinary proxy 200s. Leave the scan failure and transport status in the ticket, review the scan range and IDs, and keep live inclusion separate. This combination does not reconstruct a single real incident. [Scan report](https://forum.zcashcommunity.com/t/payment-gateway-btc-pay/40207/40) · [Timeout report](https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/13) |
| BTCPay expired invoice report and troubleshooting guide | An engineer included repeated RPC errors that they said had been filling the logs for months and added invoice-specific events. The official guide tells users how to inspect logs from separate containers and illustrates a 100-line tail. | Compare raw input with first and last 100 lines. A fixed window is a plausible baseline and can be incomplete. [Expired invoice issue](https://github.com/btcpayserver/btcpayserver/issues/1302) · [BTCPay support guide](https://docs.btcpayserver.org/Troubleshooting/) |
| Reddit Zcash support reports | One user described a wallet balance discrepancy during a reported synchronization incident. Another shared transfer amounts and an approximate block height while asking about missing history. These posts contain user-visible symptoms and support context. | The scenario should ask maintainers to distinguish scan state, payment inclusion and checkout validity, and count unnecessary data shared in the ticket. The posts supply no multi-service raw log or log-size distribution. [Synchronization report](https://www.reddit.com/r/zec/comments/11hgsum/) · [Missing history report](https://www.reddit.com/r/zec/comments/1w9c64c/please_help_me/) |
| Loghub and the Google SRE troubleshooting guide | Loghub studies representative log datasets and documents their diversity. The SRE guide describes tracing through component boundaries and testing with known inputs. Both are general engineering sources. | Freeze labels for the particular operation and test alternate excerpting strategies. Use project results for checkout claims. [Loghub paper](https://arxiv.org/abs/2008.06448) · [Effective troubleshooting](https://sre.google/sre-book/effective-troubleshooting/) |

The [checkout fixture](../tests/fixtures/mixed-checkout-support.txt) contains
121 lines and 5,962 bytes. The viewed config field is at line 7, and the payment
defect is at line 118. The [walletd fixture](../tests/fixtures/mixed-walletd-support.txt)
contains 16 lines and 705 bytes. These are two different developer tasks. The first
is to retain a ZIP-321 reproducer and validate the corrected order. The second is
to keep transport and scan context while removing the values that affect privacy.

<details>
<summary>Study design for mixed logs and excerpt size</summary>

#### How to test the value

1. Prepare independently labeled, matched versions of these tasks. Give each
   participant one variant with an editor and a duplicate-preserving ZIP-321
   checker, and a different variant with Guard. Rotate the order and tool
   assignment to reduce learning effects. Give both groups the same instructions.
2. Ask for a public issue draft and a short next action. In the checkout task
   require the exact synthetic failing URI and the status of a strict recheck
   after correction against the expected order. In the scan task require the
   scan failure and the gateway status while omitting the labeled range and
   IDs. Do not publish any participant output.
3. For V1/V5/V6, record elapsed time to the first correct draft, remaining
   sensitive fields, removed diagnostic lines and incorrect release decisions.
   For V7, record the first next action without a prompt. For V2/V3/V4, retain
   the per-rule labels, candidate SHA, corpus digest and CLI/browser outcomes.
   Store only anonymous outcomes and durations in the study record.
4. Compare full input, first and last 100 lines, and each participant's
   selected excerpt. Before any excerpting record the byte count of the
   authorized support bundle. Record how often a bundle exceeds 256 KiB and
   whether trimming loses a necessary field or evidence of the defect. Revisit
   the cap if repeated authorized tasks show both oversize input and lost
   diagnostic context. Evaluate a higher limit with matching C02 latency and
   correctness checks in that case.

The checked-in fixtures are capacity exercises. The source reports establish
that important context can be distributed across services. They do not establish
that real checkout bundles commonly exceed 256 KiB. Participant time, volume
distribution and lost-context rates remain unmeasured. [Forward plan](forward-tests.md#ft01ab-mixed-log-study-plan)

</details>

## Checkout incident source review · 2026-12-19 UTC

| Area | Source and fixture | Evidence boundary |
|---|---|---|
| Secrets and privacy | The seed checkout log combines the first public English BIP-39 test mnemonic, an invented ZIP-316 UFVK marker and a documentation IP. The checkout and scan structure is informed by published support records. | The scanner checks labeled mnemonics and key patterns. The fixture establishes a redaction regression and same-record metadata warning. [Trezor vectors](https://github.com/trezor/python-mnemonic/blob/master/vectors.json) · [ZIP-316](https://zips.z.cash/zip-0316) · [BTCPay support log](https://forum.zcashcommunity.com/t/payment-gateway-btc-pay/40207/40) |
| ZIP-321 and wallet import | The synthetic indexed URI uses an encoded memo, label and a second recipient. The existing W5 and W1 cases exercise a duplicate amount and its control. | Format checks, rendered QR comparison and wallet import are separate observations. The four requested wallets have no pinned replay in this project. [ZIP-321](https://zips.z.cash/zip-0321) · [W5/W1 observations](../evidence/forward/2026-12-19-category-vi-checkpoint.md) |
| TEX and receiver structure | The withdrawal fixture uses a Testnet adaptation of a ZIP-320 example. An independent public UA vector is used for decoded receiver assertions. | TEX requires transparent inputs. The receiver list describes the encoded address. Wallet input selection, funding and recipient affiliation need separate evidence. [ZIP-320](https://zips.z.cash/zip-0320) · [UA vectors](https://github.com/zcash/zcash-test-vectors/blob/master/test-vectors/json/unified_address.json) |
| Infrastructure | The synthetic height log combines the published unexpected-low-height symptom with Zebra's documented lightwalletd cache scenario. | Server-side response time depends on deployment location. Central Asia reachability requires measurements from a client or probe located there. [lightwalletd #400](https://github.com/zcash/lightwalletd/issues/400) · [Zebra documentation](https://github.com/ZcashFoundation/zebra/blob/main/book/src/user/lightwalletd.md) |
| Paid report | Existing C16 exercises consent, provider confirmation, recovery and costs with controlled test data. | Historical Testnet and a fresh deployed-provider replay have separate evidence. Code-only inputs support prioritized guidance and regression checks. [Overpay order lifecycle](https://overpay.com/docs/protocol/how-overpay-works) · [Historical Testnet evidence](../evidence/forward/2026-12-19-testnet-zecd.md) |

The public Wallet Devtools proposal overlaps on ZIP-321 diagnostics and
privacy-aware logging. Guard's demonstration starts from an existing support
artifact or rendered checkout and follows the defect through a local recheck
and a release gate. Comparative value remains a V1/V7 study question.
[Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218) ·
[Category VI](https://buildz.cash/category/developer-tools-infrastructure)

## Developer tool comparison

Reviewed 2026-12-19 UTC. The comparison covers documented workflows. Establishing
market priority or detector coverage would require separate versioned tests.

| Source | Documented workflow | Guard demonstration |
|---|---|---|
| [Gitleaks](https://github.com/gitleaks/gitleaks) and [TruffleHog](https://github.com/trufflesecurity/trufflehog) | Secret discovery, configurable detection and credential scanning. | Keep the malformed checkout visible after masking and compare wallet import evidence. |
| [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218) | Wallet instrumentation, event inspection, ZIP-321 diagnostics and privacy controls. | Paste an existing support record and download a reduced reproduction without SDK integration. |
| [Zebra Book](https://zebra.zfnd.org/user/lightwalletd.html) and [lightwalletd](https://github.com/zcash/lightwalletd/blob/master/README.md) | Cache ingestion and node synchronization. | Only the cache message format is borrowed. The SDK event fields, clock, IP, transaction ID and failure are synthetic. |
| [Category VI](https://buildz.cash/category/developer-tools-infrastructure) and [ZIP-320](https://zips.z.cash/zip-0320) | Developer infrastructure and wallet interoperability. | Inspect the planned pool transition independently from the actual wallet funding decision. |

## Rendered QR case research

| Integration issue | Public evidence | Synthetic preset and acceptance |
|---|---|---|
| Checkout order changes after render | ZGo describes generating a QR from the invoice's order and exchange-rate amount. The stale-image race is a synthetic regression derived from that dependency. [ZGo flow](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885) | **Stale QR after order change** changes 0.15 TAZ and ORDER-1041 to 0.22 TAZ and ORDER-1042 while preserving the old QR. **Correct checkout QR** is the passing control. |
| Incompatible memo or encoding | ZIP-321 defines the binary limit, alphabet and transparent-recipient restriction. The former Zashi iOS issue redirects to a payment-request generation and sharing feature request. The Cake Wallet change documents memo parsing work. These sources do not establish how every wallet version treats rejection or truncation. [ZIP-321](https://zips.z.cash/zip-0321) · [Zodl feature request](https://github.com/zodl-inc/zodl-project/issues/46) · [Cake Wallet change](https://github.com/cake-tech/cake_wallet/issues/3038) | **Memo on transparent address**, **Memo over 512 bytes**, and **Padded Base64 memo** block independently. The 512-byte dense control passes payload comparison. |
| Recipient substitution and wrong network | The forum discusses the lack of checkout authentication in ZIP-321. The ZEC Invoice Preflight proposal names network and address errors. A Reddit support conversation describes an integration that would not accept a Zashi address. It provides a user symptom without a reproducible wallet build or wire payload. [ZecAuth discussion](https://forum.zcashcommunity.com/t/zip-321-tells-a-wallet-what-to-pay-zecauth-adds-authenticated-privacy-aware-interaction/57553) · [Grant proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/410) · [Reddit support](https://www.reddit.com/r/zec/comments/1o3gz8h) | **Recipient and network mismatch** compares a Mainnet test vector to an independent expected Testnet recipient. Trust in the expected order is external to the comparison. |
| Dense symbol on a checkout display | DENSO WAVE relates module size to scanner resolution and notes camera dependence. ZXing's browser library provides decoding. The project thresholds are local raster heuristics. [DENSO WAVE](https://www.qrcode.com/en/howto/cell.html) · [ZXing library](https://github.com/zxing-js/browser) | **Dense Unified Address QR** uses a public Testnet UA and 512 synthetic memo bytes at 2 px/module. Payload matches and scan risk is visible. [Public UA example](https://forum.zcashcommunity.com/t/testnet-unified-address-zecwallet-light-cli/43810) |
| A support log also contains a payment defect | BTCPay support threads include checkout and walletd context. The preset uses invented checkout services, a fake viewing key and an RFC 5737 documentation IP. [BTCPay plugin discussion](https://forum.zcashcommunity.com/t/upgrade-btcpayserver-zcash-plugin-for-2-1/50800/13) · [BTCPay invoice issue](https://github.com/btcpayserver/btcpayserver/issues/6628) | **Checkout QR incident** preserves the stale renderer record and padded memo after redaction. The QR tab receives the expected order URI for the screenshot check. |

| Comparator | Documented scope | Guard workflow evidence |
|---|---|---|
| jsQR and ZXing | Decode QR payloads from image data. [jsQR](https://github.com/cozmo/jsQR) · [ZXing](https://github.com/zxing-js/browser) | C08 checks the decoded raster against independent order terms and exposes per-field drift. |
| ZEC Invoice Preflight proposal | Compose-time ZIP-321 validation, QR generation, and a typed handoff aimed at BTCPay. [Grant proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/410) | C08 captures an already-rendered raster after checkout state changes. Local validation and generation overlap. |
| Zcash Wallet Devtools proposal | Wallet lifecycle instrumentation, ZIP-321 diagnostics and privacy-aware logging. [Forum proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218) | C01/C08 start from an existing support log and move into a screenshot comparison without integration instrumentation. |

V1 time savings require a paired study with an image decoder, manual ZIP-321
inspection and exact field comparison, recording elapsed time and missed issues
for each participant. V5 counts caught release defects and uses absolute
amount drift as exposure per affected order. Observed financial losses,
payments prevented and manual triage savings require independent evidence.
