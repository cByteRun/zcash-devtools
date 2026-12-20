# Checkout UI design · F1.3 / C08

## Expected behavior

On first load, identify the synthetic Testnet replay and the local screenshot path. Show no inferred decision until a check runs. In the stale replay, show the independent 0.22 TAZ order beside the 0.15 TAZ QR before opening details. Keep recipient review ahead of replacement. Clear the mismatch on input edits and after a successful recheck. An unreadable image must remain unknown. Preserve offline operation, keyboard navigation and all three locales. No new data leaves the browser.

## Design decisions

The checkout verdict uses a status icon and a short sentence. When the amounts differ, the expected order and the decoded QR amount appear side by side before the repair action. The full comparison and scan measurements are expandable.

The cover pairs one QR illustration with a short headline.

## Three-second study plan

Show the stale result to a new checkout developer for three seconds. Hide it and ask which amount the buyer would see, whether to ship and what to do next. Record correct answers separately from browser timing.

## Visual system

| Token or component | Role |
|---|---|
| Midnight `--navy` #0C1728 | Header, selected check and step numbers |
| Scan gold `--gold` #FFBF24 | Shield, start example and primary action |
| `--gold-light` #FFCA42 | Selected language on the dark header |
| `--danger`, `--ok`, `--amber` | Block, pass and unknown, each accompanied by an icon and words |
| Ubuntu and `--mono` | Instructions and labels in Ubuntu, exact amounts and URIs in monospace |
| [CheckoutQr](../src/components/CheckoutQr.tsx) | The first example replays a cached QR. The amount pair uses the decoded comparison. Full fields and timing are expandable. |
| [Guard](../public/guard.svg) | The angular Z ends in two scan corners. The header, favicon, offline build and [cover](../evidence/screens/checkout-cover.jpg) share the same mark. |

The illustrative QR on the cover is decorative. Use the synthetic checkout in the app for the replay.

## Verification

2026-12-20 UTC · Local changes on base `9272719579b9cda4033d11deccf73e6f1a152397`. Offline HTML SHA-256 `fe59ad119610696dbfe3e153222fef57b45301e5861353e61579f811c239512e`. No submission commit was created.

Node 24.21.0, pnpm 10.33.1, Playwright 1.64.0, Chromium 156.0.8078.4. [Screens](../README.md#screens) captured from DevGuard.html at 1440 × 1080. Historical Compose captures are unchanged.

- `pnpm test` passed 128 checks outside the sandbox after a sandboxed CLI subprocess returned empty output and the run stalled.
- `pnpm run build` passed with Vite's size warning for the 636 kB JavaScript chunk.
- `pnpm run test:bundle` matched 30/30 Worker cases.
- `pnpm run test:browser` passed 65 checks after restoring the selected language color. The mobile-only case was skipped on desktop and passed on mobile. Dense QR p95 was 27 ms desktop and 33 ms mobile (20 checks each). At 256 KiB, local log p95 was 113.4 ms desktop and 112.6 ms mobile (100 checks each). These are Chromium viewport tests. The three-second comprehension study remains open.
