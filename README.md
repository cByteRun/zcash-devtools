# ZecShield Guard · Privacy CI for Zcash Payments

Catch ambiguous Zcash checkout links before release. Check a payment request or support log locally, review recorded wallet import behavior, and require a passing ZIP-321 link from your checkout generator in CI. The browser, SDK, CLI, and CI share the same deterministic engine.

[Functionality](.specs/FUNCTIONALITY.md#checkout-release-workflow) · [Usefulness and creativity](.specs/USEFULNESS-AND-CREATIVITY.md#benefit-and-measurement-by-action) · [Architecture](.specs/ARCHITECTURE.md) · [Traceability](.specs/TRACEABILITY.md) · [Privacy and security](.specs/PRIVACY-AND-SECURITY.md) · [Event brief](.specs/BRIEF.md)

## 1. Team

Daniil — author and project lead. No project implementation before the event was identified. Daniil supplied the research and problem definition. Codex materially assisted with the prototype implementation, documentation, and verification. Project code and original material are all rights reserved by the author. Third-party components retain their own terms. Dependencies are pinned in `pnpm-lock.yaml`, the font license is under `public/fonts/`, and test vector sources are under `tests/fixtures/`.

## 2. Project Description

**Category VI · Developer Tools & Infrastructure** · **Open for Business · Overpay**

Wallet, payment service, Web3, and agent developers need to know why a payment request fails and what they can safely attach to a public issue. A log can contain both a viewing key and an invalid payment amount. Redaction hides the key, and a second check identifies the amount error that remains.

| Feature | What it provides |
|---|---|
| **F1 · Free preflight** | Local secret detection, redaction, address and ZIP-321 checks, QR generation, SDK, CLI, and CI. Server verification is optional and has a separate result. |
| **F2 · Paid incident report** | A preview of the codes sent, independent payment verification, prioritized Overpay guidance, regression checks, and the inference cost. Invoicing is disabled by default. |

## 3. Zcash Integration

[ZIP-321](https://zips.z.cash/zip-0321) defines the payment request format. Anyone with the URI or QR code can read its address, amount, and memo. [ZIP-320](https://zips.z.cash/zip-0320) defines TEX and its funding restrictions. The recipient address alone cannot establish whether a transaction can use the required inputs.

Diagnostic input stays in the browser. A manually entered transaction ID can be sent to the selected node through Vercel only after separate consent. The model receives a fixed instruction and the approved finding codes and priorities. The payment gateway handles its own invoice. Overpay inference is paid separately using operator credits. [Overpay orders](https://overpay.com/docs/reference/orders)

## 4. Installation

Install Node.js 24 and pnpm 10.33.1, then run the following from the repository root.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run build
```

Open the generated `DevGuard.html` for offline checks. The standalone file blocks network requests. For the web app, run `pnpm run dev` and open <http://localhost:5173>.

## 5. Running the Project

### Browser

Choose a network, paste a log, address, or URI, and select **Check**. Use synthetic keys and seed phrases in test inputs. If the checker finds a secret, create a redacted copy and review it for remaining metadata. For a duplicate amount, open the affected line and confirm the intended amount against your order or request source. The expanded finding shows the observed behavior of two versioned wallets. You can check the link separately and return to the redacted log. A passing standalone URI can be turned into a QR code locally. Review the recipient and amount before creating the QR code, then verify both in your wallet before paying.

For support tickets, expand the metadata findings and use **Review line** to select the matching transaction ID, network fields, or named payment timing and amount fields. Review those lines before sharing the copy. Key masking leaves those metadata values in the local copy for review. [Support-ticket evidence](.specs/USEFULNESS-AND-CREATIVITY.md#support-ticket-evidence-and-product-scope)

The example picker above the editor always offers eight synthetic Testnet examples and highlights the selected source. **Checkout bug** runs the mixed log with an expected order ready for rechecking. After masking the config value, the URI still blocks on the duplicate amount. **Wrong order amount** immediately compares a valid payment link with a different expected amount. **Walletd timeout** shows the gateway request ID warning from the pasted log. **ZGo login QR** masks a session memo and retains the missing-recipient error. **Invoice database error** highlights an address in an invoice failure, and **Walletd transaction scan** flags the transaction ID in a scan line. **Mixed checkout log** buries an invalid URI after line 100 and a fake viewing key near startup. **Mixed walletd log** interleaves successful health checks with scan and gateway failures. The picker links to source reports and describes which fields were invented. Selecting a case replaces the current editor contents and checks it locally. **Clear** resets the selection. [Checkout excerpt](tests/fixtures/checkout-support.txt) · [Expected order](tests/fixtures/checkout-order.txt) · [Walletd sync excerpt](tests/fixtures/walletd-sync-support.txt) · [Public artifacts and fixture provenance](.specs/USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc)

In the expanded duplicate-amount finding, use **Copy CI regression check** to capture the public W5 failure and its passing correction. Run the script from this repository root using a POSIX shell and Node 24+. The preview contains public Testnet fixtures.

After a standalone payment link passes, open **Compare with expected order** and paste a reference URI from the order record or test fixture. The browser compares recipient, integer amount and memo with the same comparator as release CI. If a reference is supplied, correct mismatches and rerun before copying the link or creating its QR. For a payment the wallet already submitted, **Payment already submitted?** opens a separate transaction lookup that asks for the ID and explicit consent.

### CI and TypeScript

Send one UTF-8 document through stdin. Keep sensitive files local and outside version control.

```sh
node scripts/privacy-ci.mjs --strict < payment.uri
node scripts/privacy-ci.mjs --testnet < application.log
```

JSON includes the verdict, network, codes, priorities, and line numbers where available. Exit 0 means PASS or an allowed WARN. Exit 1 means BLOCK or WARN in strict mode. Exit 2 means UNKNOWN or an input error. The GitHub Actions workflow checks the build, the fixed corpus, and any `payments/*.uri` or `payments/*.log` files. Run checks for confidential inputs on your own device. [GitHub Actions workflow](.github/workflows/privacy-ci.yml)


The CI workflow runs `pnpm run test:checkout` against the repository's Testnet generator and independent order fixture. For another generator, pass the expected URI file and the command that emits the Testnet link for that synthetic order.

```sh
pnpm run audit:checkout order.uri -- node checkout-generator.mjs
```

The command validates the successful generator output and compares the recipient, integer amount and memo bytes with the reference. Any nonzero exit blocks the job. Both links stay local and the JSON reports mismatches by field name.

The [checkout study](.specs/USEFULNESS-AND-CREATIVITY.md#checkout-study-kit) includes runnable paired Testnet tasks, a baseline inspector and an outcome scorer.

The SDK exports `inspectPayment(text, network)` and `compareWallets(uri, network, left, right)`. Network values are `main` and `test`. Wallet profiles accept Boolean capabilities for ZIP321, Transparent, Unified, Sapling, TEX, and memo. A missing capability returns `null`. The comparison uses supplied declarations. [TypeScript SDK](src/engine/sdk.ts)

### Payments and deployment

1. Copy `.env.example` to `.env.local`. Set `APP_ORIGIN`, a dedicated random `RECEIPT_SIGNING_KEY`, the Overpay model and API key, a cost limit, and the invoice gateway settings. Wallet secrets are unnecessary. [Invoice gateway contract](.specs/TRACEABILITY.md#invoice-gateway)
2. Enable only `ENABLE_TESTNET_REPORTS=true` for Testnet, run `pnpm run check:env`, and restart Vite. The check validates local configuration. Configure independent reference nodes for full network verification.
3. For Vercel, select the repository root, Vite preset, Node 24, `pnpm run build`, and `dist`. Use automatic package-manager detection with `pnpm-lock.yaml`. Set `ENABLE_EXPERIMENTAL_COREPACK=1` to use the exact pnpm version pinned in `package.json`. Both `api/` handlers require the Functions runtime. Use separate Preview and Production credentials.
4. Verify HTTPS, request and credit limits, disputed payments, and recovery before accepting real payments. A separate Mainnet environment can use `ENABLE_MAINNET_REPORTS=true` and a price of 0.0005 ZEC. Keep the network associated with an existing invoice fixed. [FT02](.specs/forward-tests.md#ft02)

[Mixed checkout research and study plan](.specs/USEFULNESS-AND-CREATIVITY.md#mixed-checkout-logs-and-excerpt-size--december-19-2026-utc)

## 6. Testing

```sh
pnpm test
pnpm run test:checkout
pnpm run build
pnpm run test:bundle
pnpm exec playwright install chromium
pnpm run test:browser
```

Set `CHROME_PATH` to use an existing Chrome executable. The 30 fixed cases cover SDK, CLI, and the bundled Worker. The Worker timing report measures Node execution. Browser acceptance, live RPC, payment, and inference have their own evidence. [Fixed corpus](tests/fixtures/golden.json) · [Worker timing](evidence/worker.json) · [Use cases](.specs/USE-CASES.md) · [Capacity tests](.specs/capacity-tests.md) · [Forward tests](.specs/forward-tests.md) · [FT02 paid browser run](evidence/2026-12-19-ft02-browser.md) · [Category VI checkpoint and two-wallet results](evidence/2026-12-19-category-vi-checkpoint.md)

In the browser walkthrough, the mixed log blocks before and after redaction for different reasons. Fixing the duplicate amount yields a passing payment link and enables a QR after recipient and amount review. [Judge walkthrough and responsive browser audit](evidence/2026-12-19-judge-browser-audit.md)

## 7. Project Limitations

Preflight supports one recipient and up to 256 KiB of input. It checks supported address structures and checksums. Its conclusions are limited to supported rules and do not establish ownership, anonymity, spend eligibility, or absence of unknown secrets. The app neither signs transactions nor recovers private shielded payment data. Finding codes can disclose the type of issue.

Recovery requires an active order cookie, up to 12 hours, and a reachable provider. The recorded local FT02 browser run used revision `fafb0cff70756274a44d4e3a5418ed4961a4a11b`. The run confirmed payment of 0.0005 TAZ, a billed inference cost of USD 0.000222, and reopening the existing report through a second local process. Public judge access, independent human review, wallet-native QR import, and operating profitability remain unverified. [FT02 browser evidence](evidence/2026-12-19-ft02-browser.md)
