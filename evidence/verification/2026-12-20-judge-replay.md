# Judge walkthrough replay · 2026-12-20 UTC

Application and video revision `163819bf0745c1069f22cbdd928da404f2e62105`. The documentation edits describing this run came later. Node.js 24.21.0, pnpm 10.33.1, Google Chrome 155.0.8059.39 and Docker Compose v5.5.1. The host used installed dependencies.

## Browser walkthrough

The [four steps](../../README.md#check-in-five-minutes) passed in fresh headless Chrome pages on all three routes. The stale QR blocked, its replacement passed, masking the fake key exposed the duplicate amount, and removing the extra amount produced a passing link.

| Route | Observed |
|---|---|
| `APP_ORIGIN=http://localhost:5176 pnpm dev --port 5176` | Port 5173 was occupied. The Vite handler on 5176 reported Testnet with the existing local configuration. |
| `COMPOSE_PROJECT_NAME=guardreview163819b OVERPAY_API_KEY='' pnpm run demo -d` | Healthy on 5174 with a separate volume. GET `/api/ai-report` returned `{"network":null}`. Stopped with `COMPOSE_PROJECT_NAME=guardreview163819b pnpm run demo:down`. |
| `pnpm run build` then open `DevGuard.html` | The same examples passed from a file URL. |

## Automated checks

| Command | Observed |
|---|---|
| `pnpm test` | 128 passed on the host. |
| `pnpm run test:checkout` | PASS with no mismatched fields on the host. |
| `bash tests/fixtures/w5-regression.sh` | On the host, duplicate amount and wrong order amount returned BLOCK (1), then the single correct amount returned PASS (0). The sandbox blocked the child Node process. |
| `pnpm run build` | Passed with a Vite warning about a minified chunk over 500 kB. |
| `pnpm run test:bundle` | 30/30 Worker cases matched. Node Worker p95 was 3.24 ms at 256 KiB. |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 65 passed. The mobile-only layout case skipped desktop and passed on the mobile project. At 256 KiB, browser p95 was 139.0 ms desktop and 150.9 ms mobile viewport over 100 runs each. |

The restricted sandbox blocked port binding, stalled Vitest and returned `CHECK_FAILED` for the generator. The host reruns above completed. Standalone HTML SHA-256 `fe59ad119610696dbfe3e153222fef57b45301e5861353e61579f811c239512e`.

The [current video](../demo-studio.mp4) has a 1920 × 1080 H.264 stream and 165 seconds of AAC audio according to ffprobe. [English subtitles](../demo-studio.srt) end at 164.965 seconds. No new invoice, payment or inference was requested. The [paid browser result](../forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) belongs to its original revision.
