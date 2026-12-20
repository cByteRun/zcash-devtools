# ZecShield Guard evidence

[Watch the demo (2:45)](demo-studio.mp4) · [English subtitles](demo-studio.srt) · [Latest local replay](verification/2026-12-20-judge-replay.md) · [Run the examples](../README.md#check-in-five-minutes) · [Review the test plan](../.specs/forward-tests.md)

## Checkout and privacy

| Question | Captures | Verification |
|---|---|---|
| Does the displayed QR match the active order? | [Stale](screens/compose-stale.png) → [Corrected](screens/compose-fixed.png) | [Docker and Chrome replay](verification/2026-12-20-compose.md) |
| Does the payment defect survive redaction? | [Secret warning](screens/compose-private.png) → [Duplicate amount](screens/compose-redacted.png) | [Synthetic log](../tests/fixtures/checkout-support.txt) |
| Is the next action visible on mobile? | [Entry](verification/2026-12-20-mobile-entry.png) → [Verdict](verification/2026-12-20-mobile-verdict.png) | [Browser acceptance](../.specs/capacity-tests.md) |

[Clean Docker rebuild, checkout replay, wallet camera inputs and invoice readiness](verification/2026-12-20-external-acceptance.md)

## Forward tests

Each record identifies its original build or baseline. The full forward window remains open.

| Series | Scope | Supporting data |
|---|---|---|
| FT01a–b | [Local cases and two wallet builds](forward/2026-12-19-category-vi-checkpoint.md) | [Checkpoint corpus](../tests/fixtures/ft01-checkpoint.json) · W5 [Zingo PC](wallets/2026-12-19-zingo-w5.png) and [Zkool](wallets/2026-12-19-zkool-w5.png) |
| FT01b | [Zkool clipboard replay](forward/2026-12-20-wallet-network-payment-replay.md#wallet-import) | [W6](wallets/2026-12-20-zkool-w6.png) · [W7](wallets/2026-12-20-zkool-w7.png) · [PNG import failure](wallets/2026-12-20-zkool-png-file.png) |
| FT01c | [Testnet timing and incomplete readiness](forward/2026-12-20-wallet-network-payment-replay.md#rpc) | [Twelve observations](forward/2026-12-20-ft01c-wsl-testnet.json) |
| FT02 | [Paid Testnet report and recovery](forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) | [Sanitized events and cost](forward/2026-12-19-ft02-result.json) · [Receiver setup](forward/2026-12-19-testnet-zecd.md) · [Later unpaid invoice](forward/2026-12-20-ft02-readiness.md) |

## Earlier verification

- [Browser audit](verification/2026-12-19-judge-browser-audit.md) · [Release candidate](verification/2026-12-19-release-verification.md) · [Audit fixes and demo](verification/2026-12-20-audit-remediation.md)
- [Node Worker timing](verification/57b5002-worker.json) was committed in `57b50022484e03e293802d14101601d9b62e6ee3`. Use the [README replay](verification/2026-12-20-readme.md) for browser measurements on `fac738d`.
