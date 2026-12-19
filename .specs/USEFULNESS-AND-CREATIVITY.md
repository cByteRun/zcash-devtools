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
