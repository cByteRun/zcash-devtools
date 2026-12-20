# Judge and developer browser audit

Observed on December 19, 2026 UTC. The original candidate was `f8bebf90c58933a2a368daf61d78ee3ddfb387f8`. The follow-up UI and test changes were measured in the working tree based on that SHA. Standalone build SHA-256 was `c576a5da186a90b3c764c3775a5d6c509cd0253236723ea8095ff24b13c0043c`. This is a team-run acceptance check. The independent forward-test plans and participant study retain their existing acceptance criteria.

## Submission scope

The primary Category VI user is a wallet or checkout developer preparing a support ticket or releasing a payment link. The workflow is to scan a synthetic support artifact, mask the recognized secret, verify the payment defect still blocks the redacted copy, correct the URI against the order, then run the same check on generator output in CI. The browser can isolate the URI and generate a QR after review of the recipient and amount. Testnet W5 and W1 evidence describes import for the recorded wallet versions and entry paths. [Official Category VI](https://buildz.cash/category/developer-tools-infrastructure) · [Checkout functionality](../../.specs/FUNCTIONALITY.md#checkout-release-workflow)

Wallet Devtools also proposes ZIP-321 diagnostics and privacy-aware logging. Its proposal centers on instrumenting wallet integrations and inspecting live events within an app. Guard's submission demonstrates local review of a support artifact and a release gate against an independent expected order. Both approaches address developer diagnosis. [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/zcash-wallet-devtools-privacy-aware-debugging-toolkit-for-web-developers/59218)

| Official criterion | What the judge can inspect | Evidence gap |
|---|---|---|
| Functionality (30%) | Secret and duplicate amount in one result, a redacted working copy, amount correction and recheck, a reviewed QR, and CI exit status. | Fresh judge checkout and public access have no recorded verification in this audit. |
| Use of Zcash (25%) | ZIP-321 validation, address and network checks, exact Testnet URI comparison, and versioned wallet import observations. F1.5 displays the available node observation separately. | Repeat native wallet import for the submission candidate. The observed Testnet network result was incomplete. |
| Usefulness and creativity (20%) | One workflow yields a support artifact review and a reproducible release check. | The paired baseline study and first-use next-action exercise need independent participants. |
| Privacy and security (15%) | The observed F1 workflow ran offline and retained a separate redacted copy. Report consent previews only finding codes and priorities. Publication still requires review of residual metadata. | Independent labels and broader false-alarm and missed-exposure measurements remain open. |
| Code and documentation (10%) | Seven README sections, pinned dependencies, predictable test commands, and expected CI exit codes. | Verify the repository URL and exact submission SHA from a judge account. |

The official FAQ requires a working contribution, a GitHub repository and full SHA, a root README, and a readable demo of up to three minutes that shows the user action and observed result. Open for Business adds payment for a useful AI service backed by the actual Overpay API and asks whether earnings could cover inference. [Organizer FAQ](https://buildz.cash/#faq) · [Open for Business](https://buildz.cash/challenge/overpay)

## Browser observations

Chrome Headless Shell 156.0.8078.4 and Playwright 1.64.0 used the local production preview. Layout checks covered 320 × 640, 390 × 844, 768 × 1024, 901 × 850, and 1440 × 945. There was no horizontal page overflow from the empty state through redaction, expanded wallet evidence, corrected URI and generated QR. The initial Check button on 320 × 640 required vertical scroll. A separate 320 px mobile context used touch to run and redact. Desktop keyboard use covered Ctrl+Enter, focus on the result, Tab to the primary action, and focus and selection in the offending editor line.

With Node 24.21.0 and pnpm 10.33.1, `pnpm test` passed 109 tests, `pnpm run build` succeeded, and `pnpm run test:bundle` matched all 30 fixed cases. `pnpm run test:browser` passed all 18 tests. Browser p95 at 256 KiB was 99.4 ms on desktop and 105.4 ms on mobile, with 100 runs per viewport and a 3-second limit.

The original action was below the findings. At 390 × 844, the redacted result's action ended at y=865 in the viewport and at y=2339 after expanding duplicate-amount details. At 1440 × 945 it ended at y=1095 with details collapsed. After the fix it ended at y=310 and y=522 respectively, and opening details left the action in place. The pre-redaction view gives metadata context while the input is protected. After redaction the line actions select editable text.

The real local network handler queried Testnet after explicit authorization. The UI displayed `INSUFFICIENT_DATA` with the observed node height 4,763,760 and response time 806 ms. Returning to results preserved the local secret block. This is one live observation, with no transaction ID submitted.

The local report availability endpoint returned Testnet. A distinct browser run with intercepted provider responses exercised consent, invoice QR, **Check the same order**, report rendering and reopening at 390 and 1440 px. The invoice QR independently decoded to the displayed synthetic recipient and 0.0005 TAZ. The browser sent exactly one create after consent, followed by check and read. The displayed cost in this run was fixture data. The historical run at `fafb0cff70756274a44d4e3a5418ed4961a4a11b` used an actual 0.0005 TAZ payment, USD 0.000222 in inference charges and a second local process for reopening. There was no new payment or inference purchase in this audit. [Historical paid browser run](../forward/2026-12-19-ft02-browser.md)

For the demo, begin with both findings, mask the key, then correct the duplicate amount using the synthetic order and recheck. Show the passing CI result and the scoped W5/W1 wallet evidence. Show the incomplete network result separately. For the Overpay segment, use a real Testnet order with the confirmation step and provenance visible. If using an already confirmed order, identify it and show the recovered report and actual receipt. A live judge URL, native mobile-wallet QR import, independent first-use review, and verified Mainnet economics remain open.
