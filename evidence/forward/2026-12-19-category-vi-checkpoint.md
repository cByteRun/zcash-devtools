# Category VI verification · December 19, 2026 UTC

Local candidate based on `e802a43dbd2c6045d1bd679c11919b569461f876` with uncommitted changes. Build and test diff SHA-256 `7aa8cdb65b5997096c8c5d3e807d2b7f23a8aabd7c70c09b5417a52a1e7d7145`, captured with `git diff -- src package.json pnpm-lock.yaml tests/browser.spec.ts tests/golden.test.ts`. Standalone SHA-256 `307eec0c557a957983bcfa3a0eac5e8fd80f21a2a49643f451aa1d44593aa6b2`. The original frozen forward plan remains tied to the historical FT02 run. [FT02](2026-12-19-ft02-browser.md)

## Functionality and privacy

| Check | Observed |
|---|---|
| `pnpm test` | 103/103. C08 retains both affected lines and blocks again when only the first URI is corrected. A transparent memo in an indexed request blocks before unsupported-scope handling. |
| `pnpm run build` | Passed with Node 24.21.0 and pnpm 10.33.1. |
| `pnpm run test:bundle` | 30/30 Golden Worker comparisons. Node Worker p95 at 256 KiB was 1.23 ms. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 16/16 in Chrome 155.0.8059.39. Click-to-result browser p95 at 256 KiB was 126.1 ms on desktop and 128.8 ms on the mobile viewport, 100 samples per viewport. |
| Online C01/C06 | Zero diagnostic HTTP(S) requests during check, redaction, recheck, and F1 QR creation in each viewport. The listener permits the public icon GET. The recipient and the entered amount were visible before QR generation. jsQR 1.4.0 decoded the original URI exactly, including percent encoding and leading and trailing zeroes in the amount. |
| FT01 local checkpoint | 30/30 matched the pre-labelled outcomes. Logs yielded 10 detected synthetic secrets, zero missed labeled secrets, zero false blocks on 10 controls, and 5/5 expected metadata warnings across controls. Each redacted secret case cleared on recheck. The ten ZIP cases yielded zero incorrect PASS outcomes. |

The [checkpoint corpus](../../tests/fixtures/ft01-checkpoint.json) was written before the first run and has SHA-256 `dca796a2e6d2f042c4f900d01b5bf7d5273a976fda0ddededf61da800c93500c`. Synthetic log labels are author-labelled. ZIP decisions reference the published syntax and vectors. The browser network observation covers its tested workflow. Independent labels, the 24 scheduled HTTPS observations and the separately consented Testnet transaction check remain open. No new payment or inference was requested for this checkpoint.

## Use of Zcash · wallet observations

Linux x86-64, separate fresh Testnet profiles, public fixture recipients, no transaction creation, signing or broadcast. Downloaded packages matched the published digests. Zingo PC 3.1.1 build 210 used its desktop link dispatcher. Zkool 6.40.1 build 416 used clipboard paste into Recipient. Entered amount equivalent is 50,000 zatoshis when displayed. Zkool labels the amount field ZEC even in this Testnet profile. The [case inputs and acceptance](../../.specs/forward-tests.md#local-ft01-checkpoint-and-wallet-observation) specify W1–W5.

| Case | Guard decision | Zingo PC 3.1.1 (210) | Zkool 6.40.1 (416) |
|---|---|---|---|
| W1 · path recipient | PASS | Exact recipient and 0.0005 TAZ in Send | Exact recipient and 0.00050000 in Recipient |
| W2 · query recipient | PASS | Same fields as W1 after clearing | Same fields as W1 |
| W3 · Sapling and memo | WARN · NU8 | Amount and Sapling recipient displayed. The wallet indicated it cannot send to Sapling and asked for an Ironwood address. Memo field blank. | Recipient, amount and decoded memo “Hi” displayed. The form observation ends before spend validation. |
| W4 · TEX | WARN · transparent inputs required | TEX type, exact recipient and 0.0005 TAZ displayed. | Exact TEX recipient and 0.00050000 displayed. |
| W5 · duplicate amount | BLOCK · invalid URI | Starting with an empty form, populated first amount 0.0005 TAZ and the recipient. [Capture](../wallets/2026-12-19-zingo-w5.png) | Left the complete URI in Address and the amount field empty. [Capture](../wallets/2026-12-19-zkool-w5.png) |

Opening a second valid request while the Zingo form was populated appended another recipient. Cases in the table used cleared forms. The W5 screenshots are cropped to payment inputs and use the public ZIP fixture. These results establish form behavior in the named versions. Spending and wallet-native QR scanning remain open. [Zingo release](https://github.com/zingolabs/zingo-pc/releases/tag/zingo-pc-3.1.1-210) · [Zkool release](https://github.com/hhanh00/zkool2/releases/tag/zkool-v6.40.1)

## Usefulness, documentation, and judging

W5 supplies a concrete integration defect for V1, V2 and V5. One request produces different wallet interpretations, and preflight flags the ambiguity before the link is published. The browser redaction and recheck prove the prevention workflow for V6. The golden corpus and reproducible commands establish V3. Source and binary digests record V4 for this checkpoint. Human completion times, comparative error rates and unaided next actions for V7 remain unmeasured. The [paired tasks and scoring sheet](../../.specs/USEFULNESS-AND-CREATIVITY.md#paired-task-and-scoring-sheet) are ready for the five-person comparison.

Three-minute demo order:

1. 0:00–0:50. Check a synthetic mixed log, redact the key, show the remaining duplicate amount and recheck the intended single amount.
2. 0:50–1:25. Review the QR recipient and amount. Show the recorded W5 form behavior in both wallet versions using the public fixture.
3. 1:25–1:40. Show insufficient network observations as a separate result.
4. 1:40–2:50. If showing Open for Business, show consent, Testnet network and price, the verified transfer, the report’s measured inference cost and reopening the existing order. Identify a previously confirmed invoice if using the historical run. The recorded paid build and current local candidate have separate evidence.
5. 2:50–3:00. Show the full submitted SHA and where the judge can run the tests.

The root README records the author, prior-work statement, material AI assistance, rights and third-party terms. A judge-accessible Preview, external study, published video and a final submission SHA remain open.
