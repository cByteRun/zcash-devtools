# Usefulness and Creativity · 20%

A wallet developer preparing a support issue needs to understand both why a payment fails and what the log may expose. A mixed log with a viewing-key marker and two amount parameters tests whether a single workflow can identify and help correct both problems. [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/59218) · [TEX vectors](https://github.com/cryppit/zcash-tex-vectors)

| Baseline | Task comparison |
|---|---|
| Manual editor and ZIP specification | Compare time, completion, and preservation of payment details on the same task. |
| Blockchain explorer and network monitor | Test what can be diagnosed before payment and whether node observations are sufficient for a specific connection. |
| Payment URI generator | Compare creation of a valid request with diagnosis of a broken request in an existing log. |

The Wallet Devtools proposal already includes privacy-aware logging and ZIP-321 diagnostics. Guard's concrete workflow starts with a pasted support artifact, offers a local redacted copy, and runs the same payment checks again in the browser or CI. The comparative study measures the benefit of that workflow. [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218)

## Support Workflow

| Step | Observable benefit |
|---|---|
| Paste the synthetic log | The primary action addresses the possible secret before publication. |
| Create a redacted copy | The key is hidden, and the duplicate amount and remaining metadata stay visible. |
| Fix the URI and run it separately | The developer confirms the correction while preserving the recipient and intended amount. |
| Request optional server verification | A timeout remains visible and the local finding is preserved. |
| Read the paid report | A developer can identify an additional regression check and explain why it matters. |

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
- W5 observations were imported from the earlier versioned wallet run. No new wallet outcome, payment, inference, comparative timing or independent human result was collected. [Wallet checkpoint](../evidence/2026-12-19-category-vi-checkpoint.md)
