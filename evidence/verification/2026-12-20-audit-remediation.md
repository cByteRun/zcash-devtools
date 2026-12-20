# Audit remediation · December 20, 2026 UTC

Baseline commit `a99a2a14b3df6e046d23d692b371482165e1717b`. The baseline
secret scanner returned zero masks for the synthetic HAR case and left
the suffix after the escaped slash in the JSON case. The candidate standalone
build SHA-256 is
`5131aece4a8303d7581fb160e20a5279afc15f432250bbf41a40ecd1b162c0df`.

| Verification | Observed outcome |
|---|---|
| `pnpm test` | 124/124 on Node 24.21.0 and pnpm 10.33.1. Exact redaction and rechecks passed. CLI tests passed with child-process permissions. |
| `pnpm run build` | TypeScript, Vite and standalone build passed. Vite warned about a minified chunk larger than 500 kB. |
| `pnpm run test:bundle` | 30/30 Worker corpus matches. Worker p95 at 256 KiB was 3.02 ms. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | Chrome 155.0.8059.39, 24 desktop and 24 mobile cases passed. At 256 KiB, browser p95 was 122.6 ms desktop and 131.0 ms mobile. |
| C01 | Both audit credentials were fully masked. A separate duplicate-amount URI stayed blocked. Browser request capture recorded zero diagnostic requests during the case. |
| C08 | The old rendered QR failed the release gate after switching orders. The regenerated QR passed. |
| Testnet launcher, zecd 0.11.0-rc1 | Availability returned Testnet. The real local handler created an unpaid invoice with HTTP 200 and a session, then read it back as PENDING. No new payment or inference was performed. |

The [archived Category VI demo](https://github.com/cByteRun/zcash-devtools/blob/62d2c34aa9534508072eb71105739ac1d02bb89a/evidence/demo.mp4) is 68.67 seconds,
1440 × 980, H.264 with AAC English synthetic narration. It uses six
screens captured from the standalone build. It shows the rendered QR
mismatch and repair, full credential masking, and the corrected payment
link. Its SHA-256 is
`a6e9470d2cae88e1893f533a9f267dd0ace7bb89ba9b4b51a824398f60d3d4f5`.

The [historical paid Testnet run](../forward/2026-12-19-ft02-browser.md) records a
payment, billed inference and recovery on two local processes. The current
candidate has no fresh paid FT02 result or verified external judge URL.
Independent wallet imports, developer measurements and RPC measurements
from Kazakhstan remain open. The [submission form](https://buildz.cash/submit)
was checked on December 20, 2026 UTC and requires a Telegram demo post,
judge-accessible GitHub repository and exact commit.
