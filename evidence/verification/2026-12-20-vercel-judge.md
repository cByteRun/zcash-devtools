# Public Vercel judge walkthrough · 2026-12-20 UTC

Build and submission SHA `2d83e8ef4fba483e702c63edac48828404107049`. Vercel production deployment `dpl_2ZVV5h8i4jXgenwZNEKn2vVJh5BM` reached READY using Node.js 24. The public entry point is [zcash-devtools.vercel.app](https://zcash-devtools.vercel.app). The upload came from `git archive` with no local environment files.

| Anonymous check | Observed result |
|---|---|
| Public homepage | HTTP 200 with no login redirect |
| Fresh Chrome contexts at 1440 × 945 and 375 × 815 | Stale QR blocked, corrected QR passed, masking revealed the duplicate amount, the corrected link passed, and the recorded Overpay report showed USD 0.000222 |
| GET `/api/ai-report` | HTTP 200 and `{"network":null}`. Live invoicing is disabled on this deployment. |
| GET `/api/network?network=test&serverId=zecrocks` | HTTP 200. Testnet lightwalletd responded at height 4766007. Guard returned `INSUFFICIENT_DATA` with `REFERENCES_NOT_CONFIGURED`. |
| GitHub submission revision | Commit and README returned HTTP 200. The video range request returned HTTP 206. |

The initial invocation failures exposed missing server files in the Vercel package and a TypeScript parameter property unsupported by Node's type stripping. The final deployment packs the local dependencies of both handlers and loads the exception class with native Node.js TypeScript support.

Local checks used Node.js 24.21.0 and pnpm 10.33.1. `pnpm test` passed 128 tests. `pnpm run build` passed with a Vite chunk size warning. `pnpm run test:bundle` matched all 30 Worker cases.
