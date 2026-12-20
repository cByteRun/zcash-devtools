# ZecShield Guard · Privacy CI for Zcash Payments

Catch stale Zcash checkout QR codes before release. Compare what the buyer actually sees with an independent Testnet order. Guard also checks payment links and redacts recognized secrets in support logs locally.

[Functionality](.specs/FUNCTIONALITY.md#checkout-release-workflow) · [Usefulness and creativity](.specs/USEFULNESS-AND-CREATIVITY.md#benefit-and-measurement-by-action) · [Architecture](.specs/ARCHITECTURE.md) · [Traceability](.specs/TRACEABILITY.md) · [Privacy and security](.specs/PRIVACY-AND-SECURITY.md) · [Event brief](.specs/BRIEF.md)

## 1. Team

Daniil — author and project lead. No project implementation before the event was identified. Daniil supplied the research and problem definition. Codex materially assisted with the prototype implementation, documentation, and verification. Project code and original material are all rights reserved by the author. Third-party components retain their own terms. Dependencies are pinned in `pnpm-lock.yaml`, the font license is under `public/fonts/`, and test vector sources are under `tests/fixtures/`.

## 2. Project Description

**Category VI · Developer Tools & Infrastructure** · **Open for Business · Overpay**

Checkout developers need to know whether customers see payment terms for the active order. After an order change, the visible link can be correct while the displayed QR still requests the previous amount. Guard compares the displayed payload with the order and carries that check into release CI. If investigation starts from a support log, local redaction and payment checks help prepare the issue and reproduce the defect.

| Feature | What it provides |
|---|---|
| **F1 · Free preflight** | Rendered checkout QR comparison, local secret detection and redaction, address and ZIP-321 checks, QR generation, SDK, CLI, and CI. Server verification is optional and has a separate result. |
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

### Check in five minutes

With dependencies installed, start the app and open <http://localhost:5173>.

```sh
APP_ORIGIN=http://localhost:5173 pnpm run dev
```

1. In **Verify checkout QR**, select **Stale QR after order change**. Expect **Stop. QR belongs to different payment terms**. Review the expected recipient and amount, generate a replacement, and select **Check displayed QR**. Expect **Pass. QR matches the order**.
2. Open **Payment and log** and select **Critical Leak**. Expect **Stop. Keep this log private**. Open **Export a support log**, preview the file, and download it.
3. Select **Checkout bug**, create the redacted copy, and recheck. The duplicate amount still blocks the payment link. Keep the amount from the expected order and recheck the link.
4. For the paid path, start the gateway below. Select **Get an optional AI report**, review the codes and Testnet price, consent, then select **Get an optional AI report · 0.0005 TAZ**. Pay the **Pay for the AI report** QR once with 0.0005 TAZ using a funded Testnet wallet. Use **Check report payment** while waiting for confirmation and **Check report status** while Overpay prepares the report. The completed report includes its Overpay cost. Reopen it in the same browser with **Check existing report**.

The free checks are ready in five minutes. The paid steps require a synchronized zecd wallet, funded Testnet sender and Overpay credits. Synchronization and block confirmations take additional time.

#### Run the whole Testnet demo in one terminal

Install Node.js 24, pnpm, OpenSSL, and [zecd](https://zecd.org/quickstart.html). Install the project dependencies and prepare `.env.local` with the app settings below. The launcher selects Testnet and uses the local invoice gateway. Run it from the repository root.

```sh
bash scripts/run-testnet-demo.sh
```

If `zecd` is outside `PATH`, run `ZECD_BIN=/absolute/path/to/zecd bash scripts/run-testnet-demo.sh`. Open <http://localhost:5174> in a private browser window so an existing payment session stays separate. Set `GUARD_PORT` before launch to select another frontend port. Wallet RPC and gateway HTTPS use loopback ports 28442 and 28443. Press Ctrl+C in the launch terminal to stop all three services.

The first launch creates a dedicated Testnet receiver and private TLS and gateway credentials under the ignored `.env.testnet-stack/` directory. Keep that directory to preserve invoice allocation and recovery. The receiver stores its private keys locally. The gateway receives only the wallet RPC credentials and verifies payments there. When the wallet has synchronized, select **Payment and log → Critical Leak → Get an optional AI report** and follow the paid path above. The launcher opens no invoice and makes no payment.

#### Start the local Testnet invoice gateway manually

Use the persistent zecd receiver wallet associated with your gateway. Its private RPC must listen on loopback with authentication and transparent receiving enabled. Keep the same wallet and signing keys when reopening an existing order. For a new dedicated receiver, use this `zecd.toml` with an absolute path to a private persistent directory.

```toml
network = "test"
datadir = "/absolute/path/to/testnet-wallet"

[backend]
server = "testnet.fastz.cash:443"

[rpc]
bind = "127.0.0.1"
port = 18232
user = "zec"

[pools]
transparent = true
```

Set `ZECD_RPC_PASSWORD` in the daemon environment using your local secret store. Run `zecd --conf /path/to/zecd.toml init` once for a new wallet only. [zecd configuration](https://zecd.org/configuration.html) · [Recorded Testnet setup](evidence/2026-12-19-testnet-zecd.md)

**Terminal 1 · receiver wallet**

```sh
zecd --conf /path/to/zecd.toml
```

**Terminal 2 · loopback HTTPS gateway**

For a fresh setup, create a local certificate once and note the printed directory. Reuse that directory on restarts.

```sh
guard_tls_dir="$(mktemp -d)"
openssl req -x509 -newkey rsa:2048 -noenc -days 7 \
  -subj '/CN=127.0.0.1' -addext 'subjectAltName=IP:127.0.0.1' \
  -keyout "$guard_tls_dir/gateway.key" -out "$guard_tls_dir/gateway.crt"
printf '%s\n' "$guard_tls_dir"
```

Create `.env.testnet-gateway.local` with user-only permissions and fill in the values. Use two distinct random secrets of at least 32 characters. The gateway API key must match `PAYMENT_API_KEY` in the app's `.env.local`.

```dotenv
GATEWAY_TLS_CERT=/absolute/path/to/gateway.crt
GATEWAY_TLS_KEY=/absolute/path/to/gateway.key
PAYMENT_API_KEY=
ZECD_INVOICE_SIGNING_KEY=
ZECD_RPC_URL=http://127.0.0.1:18232
ZECD_RPC_USER=zec
ZECD_RPC_PASSWORD=
```

```sh
node --env-file=.env.testnet-gateway.local scripts/testnet-gateway.mjs
```

**Terminal 3 · Guard**

Copy `.env.example` to `.env.local` if it is missing. Configure these local values and fill in `PAYMENT_API_KEY`, `RECEIPT_SIGNING_KEY`, and `OVERPAY_API_KEY`. Keep the receipt signing key separate from the gateway keys.

```dotenv
APP_ORIGIN=http://localhost:5173
ENABLE_TESTNET_REPORTS=true
ENABLE_MAINNET_REPORTS=false
PAYMENT_API_URL=https://127.0.0.1:28443
PAYMENT_CONFIRMATIONS=2
OVERPAY_MODEL=~anthropic/claude-haiku-latest
OVERPAY_BUDGET_USD=0.25
```

```sh
pnpm run check:env
NODE_EXTRA_CA_CERTS=/absolute/path/to/gateway.crt pnpm run dev
```

Restart Vite if it was already running. From another terminal, run the following without credentials.

```sh
curl -sS -o /dev/null -w '%{http_code}\n' \
  --cacert /absolute/path/to/gateway.crt https://127.0.0.1:28443/invoices
curl -fsS http://localhost:5173/api/ai-report
```

Expect **401** from the gateway and `{"network":"test"}` from the app. These checks establish TLS, anonymous request rejection, and app configuration. The invoice UI checks live gateway and wallet access. If it says **Purchases are disabled**, check the gateway listener, trusted certificate, matching API keys, and wallet synchronization. If the report request itself fails, confirm that the browser URL matches `APP_ORIGIN` exactly.

### Browser

Start with the [three synthetic Testnet incidents](tests/fixtures/incidents.json).
They run locally in the web app and offline build.

| Select | Inspect | Next action |
|---|---|---|
| Critical Leak | Express request, fake viewing and spending keys, receipt email. | Preview and download the reduced support log. Create a redacted copy to review the remaining memo exposure. |
| Metadata Correlation | Two RPC methods share a client address within 2.5 seconds. | Review the timeline. In the online app, compare servers after a timeout. |
| Compatibility Fail | A planned Orchard withdrawal, a TEX recipient and raw Cyrillic memo text. | Review both findings, inspect wallet import evidence and correct the generator. |

After a check, follow the action beneath the result. Open the relevant tool
for the next step.

| Tool | Result |
|---|---|
| Export a support log | Preview or download a local text file with line numbers, known event labels, and redaction markers. Use the separate redacted working copy when you need to preserve the payment defect. |
| Wallet import coverage | Review the request features and versioned imports for exact matching cases. Record an untested route locally after comparing the wallet fields. |
| Get a fix | Use a free diagnosis-specific snippet and check the generated output again. |
| Get an optional AI report | Open a separate quote with the payment network, price, and finding codes before consenting. |
| Compare servers | For a detected timeout or sync error, compare allowed public lightwalletd targets. The comparison shows the public endpoints, observed heights, branches and server-side RPC times. It explains incomplete verification and ranks only verified responses. Set `TEST_REFERENCES` or `MAIN_REFERENCES` to two independently operated reference hostnames for the selected network. |

The Privacy Leak Score prioritizes review of detected signals. A score of
zero can coexist with an invalid payment or an unrecognized leak.
[Weights and limits](.specs/MATH-SPEC.md#incident-triage) ·
[Source review](.specs/USEFULNESS-AND-CREATIVITY.md#developer-tool-comparison)

Follow the [two-minute checkout incident walkthrough](.specs/USE-CASES.md#two-minute-checkout-incident-walkthrough) for a source-linked support log, ZIP-321 builder, TEX receiver inspection, independent server check, and Overpay consent.

Select **Checkout QR incident** under **Payment and log**. The synthetic
JSON log contains a fake viewing key, a padded memo, and a stale amount of
0.15 TAZ against an expected 0.22 TAZ. Create a redacted copy, review its
remaining metadata, and select **Send expected URI to Verify checkout QR**.
Add a PNG or JPEG crop of the checkout and check it against the order.
The logged renderer URI gives an initial diagnosis. The screenshot establishes
what the checkout rendered.

For a self-contained replay, select **Stale QR after order change** in the QR
tab. It immediately shows the mismatch for Order B. Select **Replay from
Order A** to see the passing state, then **Switch to Order B** to reproduce
the mismatch. The QR still holds the old amount and memo. Expand **Compare payment fields**, review the order's
recipient and amount, generate the corrected QR, and recheck before downloading.
The palette also includes a correct control, transparent memo, 513-byte memo,
padded Base64, a recipient/network mismatch, and a dense Unified Address QR.
[Research and case design](.specs/USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research)

For a merchant release check, capture the QR element with Playwright after
changing the order. Send its PNG screenshot to the CLI with a separate
Testnet reference fixture owned by the test.

```sh
pnpm --silent run audit:checkout-qr order.uri < checkout-qr.png
```

Exit 0 means the QR matches the order, 1 blocks invalid or mismatched payment
payloads, and 2 means the image or reference could not establish a result.
The order requires a positive Testnet amount. Scan quality is advisory.
CI should stop on either nonzero exit. The JSON includes verdict, reason, and
mismatched field names when available. The browser suite runs this gate on
PNG screenshots of the rendered example. Wallet import and settlement require
separate evidence.


Choose a network, paste a log, address, or URI, and select **Check**. Use synthetic keys and seed phrases in test inputs. If the checker finds a secret, create a redacted copy and review it for remaining metadata. For a duplicate amount, open the affected line and confirm the intended amount against your order or request source. The expanded finding shows the observed behavior of two versioned wallets. You can check the link separately and return to the redacted log. A passing standalone URI can be turned into a QR code locally. Review the recipient and amount before creating the QR code, then verify both in your wallet before paying.

The local checker recognizes Basic and Bearer credentials in HAR header records, Node.js header arrays and quoted Authorization fields. Review the redacted copy for remaining metadata before sharing.

For support tickets, expand the metadata findings and use **Review line** to select the matching transaction ID, network fields, or named payment timing and amount fields. Review those lines before sharing the copy. Key masking leaves those metadata values in the local copy for review. [Support-ticket evidence](.specs/USEFULNESS-AND-CREATIVITY.md#support-ticket-evidence-and-product-scope)

The example picker above the editor always offers eight synthetic Testnet examples and highlights the selected source. **Checkout bug** runs the mixed log with an expected order ready for rechecking. After masking the config value, the URI still blocks on the duplicate amount. **Wrong order amount** immediately compares a valid payment link with a different expected amount. **Walletd timeout** shows the gateway request ID warning from the pasted log. **ZGo login QR** masks a session memo and retains the missing-recipient error. **Invoice database error** highlights an address in an invoice failure, and **Walletd transaction scan** flags the transaction ID in a scan line. **Mixed checkout log** buries an invalid URI after line 100 and a fake viewing key near startup. **Mixed walletd log** interleaves successful health checks with scan and gateway failures. The picker links to source reports and describes which fields were invented. Selecting a case replaces the current editor contents and checks it locally. **Clear** resets the selection. [Checkout excerpt](tests/fixtures/checkout-support.txt) · [Expected order](tests/fixtures/checkout-order.txt) · [Walletd sync excerpt](tests/fixtures/walletd-sync-support.txt) · [Public artifacts and fixture provenance](.specs/USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc)

In the expanded duplicate-amount finding, select **Run Testnet example** to see the local checker evaluate the public W5 case and its single-amount control. The examples leave your input and verdict in place.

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
   For local Testnet testing, use an `APP_ORIGIN` that matches the browser URL exactly. For example, start the development server with `APP_ORIGIN=http://localhost:5173 pnpm run dev` and open that same URL. A different origin can show Testnet as available while order requests return HTTP 400.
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

See the candidate test counts, release digests, and open forward checks in the [release verification record](evidence/2026-12-19-release-verification.md).

The [Category VI demo](evidence/2026-12-20-category-vi-demo.mp4) shows the stale checkout QR and repair, followed by offline redaction and payment link correction. See the [December 20 validation record](evidence/2026-12-20-audit-remediation.md) for the build digest and test outcomes.

### Replay wallet, network and judge-preview checks

Generate the synthetic Testnet wallet replay kit with `node scripts/wallet-qr-fixtures.mjs /tmp/guard-wallet-qr`. It writes PNGs, exact URI files and a manifest with expected recipient, zatoshis and memo bytes. For each wallet build, start with a cleared Testnet send form. Scan the PNG in the wallet where the installed platform supports its scanner. Use the URI file for a separate paste check. W5 has an invalid duplicate amount. W7 is valid in isolation and differs from the intended W1 amount. These are public test vectors for import only. Use a dedicated payable invoice for payment and confirmation.

Measure both allowed Testnet gRPC targets from the machine being evaluated.

```sh
node --env-file-if-exists=.env.local scripts/measure-network.mjs \
  --network test --rounds 6 --interval-ms 5000 --location 'operator-confirmed region'
```

Record the output, build SHA, actual source region and reference operator configuration. RPC percentiles describe successful target RPC samples. Network readiness still depends on both independent references and a common-height hash.

When the Testnet preview is deployed, run `node scripts/verify-judge-preview.mjs https://YOUR-PREVIEW`. This checks anonymous page access, Testnet availability and rejection without consent. For paid acceptance, follow the payment walkthrough in section 5 with a funded Testnet wallet and record the confirmation threshold, inference cost and recovery of the same provider order. [December 20 replay](evidence/2026-12-20-wallet-network-payment-replay.md)

## 7. Project Limitations

If a Testnet report shows **Review required** after payment, keep the original browser session and select **Check report status**. If the gateway reports multiple outputs, save the payment details for the operator and stop sending payments.

After a verified full refund from an unavailable inference model, that check can try one backup model using the app's Overpay credits and your original Testnet payment.

Preflight validates indexed ZIP-321 recipients and accepts up to 256 KiB of input. Order comparison, the payment builder and PNG release checks cover a single recipient. Unlabeled BIP-39 scanning uses the English word list. It checks supported address structures and checksums. Its conclusions are limited to supported rules and do not establish ownership, anonymity, spend eligibility, or absence of unknown secrets. The app neither signs transactions nor recovers private shielded payment data. Finding codes can disclose the type of issue.

Recovery requires an active order cookie, up to 12 hours, and a reachable provider. The recorded local FT02 browser run used revision `fafb0cff70756274a44d4e3a5418ed4961a4a11b`. The run confirmed payment of 0.0005 TAZ, a billed inference cost of USD 0.000222, and reopening the existing report through a second local process. Public judge access, independent human review, wallet-native QR import, and operating profitability remain unverified. [FT02 browser evidence](evidence/2026-12-19-ft02-browser.md)
