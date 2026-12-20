# ZecShield Guard · Operator guide

[Five-minute check](README.md#check-in-five-minutes) · [Browser](#browser) · [CI and TypeScript](#ci-and-typescript) · [Deployment](#payments-and-deployment) · [Replay](#replay-wallet-network-and-judge-preview-checks)

## Quick review

After [host installation](README.md#4-installation), run `pnpm dev` and open <http://localhost:5173>. Vite includes the API handlers. The Testnet wallet and gateway require a separate launch. For offline checks, build and open [the standalone file](README.md#quick-review-and-offline-checks).

## Docker Testnet walkthrough

For the pnpm launcher, use Bash, Node.js 24 and pnpm 10.33.1. With Docker Compose alone, use [the direct commands](README.md#run-the-whole-testnet-demo-in-one-terminal). From the repository root, start Docker and run the following in one terminal. The first build needs internet access. Leave port 5174 free.

```sh
pnpm run demo -d
docker compose ps
```

Open **<http://localhost:5174>** and follow the [four browser steps](README.md#check-in-five-minutes). The container runs the built UI, both API handlers, zecd and the HTTPS gateway. Compose returns control to the same shell while services start.

| What you see | What to do |
|---|---|
| Page loads, health is still `starting` | Run the free QR and log checks immediately. Wallet synchronization can take longer. |
| Page stays unavailable or the container exits | Check `docker compose logs --tail=40 guard` locally. Check port 5174 and outbound access to the image registries and Testnet backend. Keep logs private. |
| `{"network":null}` at [report availability](http://localhost:5174/api/ai-report) | Expected with default settings. The free walkthrough is complete once the corrected link passes. |
| `healthy` | Run `docker compose exec -T guard node scripts/demo-health.mjs` to see the synchronized height. The probe also checks the page, report configuration and anonymous HTTPS rejection. |

Stop with `pnpm run demo:down`. The named `testnet` volume keeps the receiver, private keys, initialization log and gateway credentials. Reuse the same project and volume for recovery. Deleting the volume destroys that local state. Only the app port is published on host loopback. The receiver contacts `testnet.fastz.cash:443` to synchronize.

If Docker reports that port 5174 is already allocated, run `docker ps --filter publish=5174` and `docker compose ls` to identify the project using it. Compose cleanup is scoped to the selected project. If you started with `docker compose -p PROJECT up`, stop it with `docker compose -p PROJECT down --remove-orphans`. If you set `COMPOSE_PROJECT_NAME` for startup, use the same value for `pnpm run demo:down`.

To leave the other project running, use `GUARD_DEMO_PORT=5175 pnpm run demo -d` and open <http://localhost:5175>.

## Paid Testnet walkthrough

For a review without spending credits, see the [recorded payment, inference cost and recovery](evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result). A new paid run requires a funded Testnet sender and Overpay credits.

Set `OVERPAY_API_KEY` in the private ignored root `.env.local` file and run `pnpm run demo -d --wait` in the same project. The launcher reads only the Overpay key from that file. An exported shell value takes precedence. Compose can also read the key from the root `.env` when the shell and `.env.local` supply no value. Check for `healthy` and [report availability](http://localhost:5174/api/ai-report) of `{"network":"test"}`. Availability describes configuration. The invoice request checks live access. The container generates local gateway and signing keys, requires two confirmations and sets a USD 0.25 inference budget.

At <http://localhost:5174>, open **Payment and log → Critical Leak**. Select **Get an optional AI report**, review the codes and Testnet price, consent, then select **Get an optional AI report · 0.0005 TAZ**. Pay the **Pay for the AI report** QR once with 0.0005 TAZ using a funded Testnet wallet. Use **Check report payment** while waiting for confirmation and **Check report status** while Overpay prepares the report. The completed report includes its Overpay cost. Reopen it in the same browser with **Check existing report**.

To reopen yesterday's report after a restart, reuse the same browser, Compose project and volume, and Overpay account. Open **Check existing report**. Once Overpay creates an order, the signed browser session lasts 30 days from invoice issue. An earlier 12-hour browser cookie must still be present when the updated server first reads the order to refresh its expiry. Save delivered advice locally for access after the browser session expires.

Select **Payment and log → Critical Leak → Get an optional AI report**, then expand **View example AI report** to see the recorded December 19 Testnet response and its measured inference cost without creating a new order. [Paid-run evidence](evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result)

If **This server cannot reopen the report session** appears after switching Compose projects or payment networks, reopen the original deployment with its original volume and network if you already paid. If you never paid, open <http://localhost:5174> in a private window, select **Critical Leak** and create an invoice after consent. If **Another report order is active** appears, select **Check existing report** to resume the active invoice or report.

If a Testnet report shows **Review required** after payment, keep the original browser session and select **Check report status**. If the gateway reports multiple outputs, save the payment details for the operator and stop sending payments.

If **Try backup model** appears after a fully refunded upstream failure, the next attempt uses the original Testnet invoice and the same approved findings. The default sequence tries GPT-5 mini, then Gemini Flash only after another eligible full refund. [Recovery conditions](.specs/MATH-SPEC.md#m07)

## Native development

<details>
<summary>Optional host launcher for developers working outside Docker</summary>

### Run the whole Testnet demo in one terminal

Follow the [host installation](README.md#4-installation) and install OpenSSL. Prepare a private `.env.local` from [.env.example](.env.example) with distinct random `PAYMENT_API_KEY` and `RECEIPT_SIGNING_KEY` values of at least 32 characters each, `OVERPAY_API_KEY`, `PAYMENT_CONFIRMATIONS=2`, `OVERPAY_MODEL=~anthropic/claude-haiku-latest` and `OVERPAY_BUDGET_USD=0.25`. The launcher selects Testnet and uses the local invoice gateway. Run it from the repository root.

```sh
pnpm run dev:testnet
```

The launcher checks `PATH`, Cargo's install directories, `~/.local/bin`, common system binary directories, and release builds in a `zecd` checkout inside or next to this repository. A single executable is selected automatically. If several are found, choose a number. For a custom location or a non-interactive launch with multiple copies, use `ZECD_BIN=/absolute/path/to/zecd pnpm run dev:testnet`.

On Linux, download the release archive for your CPU (`amd64` or `arm64`), verify it against the release's `SHA256SUMS`, and put the extracted executable at `~/.local/bin/zecd`. Guard's recorded Testnet run used `v0.11.0-rc1`. For a source build, follow the upstream Cargo instructions. Cargo normally installs to `~/.cargo/bin`, and `cargo build --release --bin zecd` produces `target/release/zecd` inside the zecd checkout. Installation references checked on 2026-12-20 UTC. [Release used for the Testnet run](https://github.com/zecrocks/zecd/releases/tag/v0.11.0-rc1) · [Testnet evidence](evidence/forward/2026-12-19-testnet-zecd.md) · [zecd installation](https://zecd.org/quickstart.html#install) · [Cargo install locations](https://doc.rust-lang.org/cargo/commands/cargo-install.html)

Open <http://localhost:5174> in a private browser window so an existing payment session stays separate. Set `GUARD_PORT` before launch to select another frontend port. Wallet RPC and gateway HTTPS use loopback ports 28442 and 28443. Press Ctrl+C in the launch terminal to stop all three services.

The first launch creates a dedicated Testnet receiver and private TLS and gateway credentials under the ignored `.env.testnet-stack/` directory. Keep that directory to preserve invoice allocation and recovery. The receiver stores its private keys locally. The gateway receives only the wallet RPC credentials and verifies payments there. When the wallet has synchronized, select **Payment and log → Critical Leak → Get an optional AI report** and follow the paid walkthrough above. The launcher opens no invoice and makes no payment.

The [launcher](scripts/run-testnet-demo.sh) configures all three processes together. See the [gateway implementation](scripts/testnet-gateway.mjs) for the private RPC and TLS settings.

</details>

## Browser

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
recipient and amount, then select **Generate corrected QR**. The automatic
recheck unlocks **Download corrected QR** on a match.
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

The example picker above the editor offers synthetic Testnet examples and highlights the selected source. **Checkout bug** runs the mixed log with an expected order ready for rechecking. After masking the config value, the URI still blocks on the duplicate amount. **Wrong order amount** immediately compares a valid payment link with a different expected amount. **Walletd timeout** shows the gateway request ID warning from the pasted log. **ZGo login QR** masks a session memo and retains the missing-recipient error. **Invoice database error** highlights an address in an invoice failure, and **Walletd transaction scan** flags the transaction ID in a scan line. **Mixed checkout log** buries an invalid URI after line 100 and a fake viewing key near startup. **Mixed walletd log** interleaves successful health checks with scan and gateway failures. The picker links to source reports and describes which fields were invented. Selecting a case replaces the current editor contents and checks it locally. **Clear** resets the selection. [Checkout excerpt](tests/fixtures/checkout-support.txt) · [Expected order](tests/fixtures/checkout-order.txt) · [Walletd sync excerpt](tests/fixtures/walletd-sync-support.txt) · [Public artifacts and fixture provenance](.specs/USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc)

In the expanded duplicate-amount finding, select **Run Testnet example** to see the local checker evaluate the public W5 case and its single-amount control. The examples leave your input and verdict in place.

After a standalone payment link passes, open **Compare with expected order** and paste a reference URI from the order record or test fixture. The browser compares recipient, network, integer amount, memo, label and message with the same comparator as release CI. If a reference is supplied, correct mismatches and rerun before copying the link or creating its QR. For a payment the wallet already submitted, **Payment already submitted?** opens a separate transaction lookup that asks for the ID and explicit consent.

## CI and TypeScript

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

The command validates the successful generator output and compares the recipient, network, integer amount, memo bytes, label and message with the reference. Any nonzero exit blocks the job. Both links stay local and the JSON reports mismatches by field name.

The [checkout study](.specs/USEFULNESS-AND-CREATIVITY.md#checkout-study-kit) includes runnable paired Testnet tasks, a baseline inspector and an outcome scorer.

The SDK exports `inspectPayment(text, network)` and `compareWallets(uri, network, left, right)`. Network values are `main` and `test`. Wallet profiles accept Boolean capabilities for ZIP321, Transparent, Unified, Sapling, TEX, and memo. A missing capability returns `null`. The comparison uses supplied declarations. [TypeScript SDK](src/engine/sdk.ts)

## Payments and deployment

1. Copy `.env.example` to `.env.local`. Set `APP_ORIGIN`, a dedicated random `RECEIPT_SIGNING_KEY`, the Overpay model and API key, a cost limit, and the invoice gateway settings. Wallet secrets are unnecessary. [Invoice gateway contract](.specs/TRACEABILITY.md#invoice-gateway)
2. Enable only `ENABLE_TESTNET_REPORTS=true` for Testnet, run `pnpm run check:env`, and restart Vite. The check validates local configuration. Configure independent reference nodes for full network verification.
   For local Testnet testing, use an `APP_ORIGIN` that matches the browser URL exactly. For example, start the development server with `APP_ORIGIN=http://localhost:5173 pnpm run dev` and open that same URL. A different origin can show Testnet as available while order requests return HTTP 400.
3. For Vercel, select the repository root, Vite preset, Node 24, `pnpm run build`, and `dist`. Use automatic package-manager detection with `pnpm-lock.yaml`. Set `ENABLE_EXPERIMENTAL_COREPACK=1` to use the exact pnpm version pinned in `package.json`. Both `api/` handlers require the Functions runtime. Use separate Preview and Production credentials.
4. Verify HTTPS, request and credit limits, disputed payments, and recovery before accepting real payments. A separate Mainnet environment can use `ENABLE_MAINNET_REPORTS=true` and a price of 0.0005 ZEC. Keep the network associated with an existing invoice fixed. [FT02](.specs/forward-tests.md#ft02)

[Mixed checkout research and study plan](.specs/USEFULNESS-AND-CREATIVITY.md#mixed-checkout-logs-and-excerpt-size--december-19-2026-utc)
## Replay wallet, network and judge-preview checks

Generate the synthetic Testnet wallet replay kit with `node scripts/wallet-qr-fixtures.mjs /tmp/guard-wallet-qr`. It writes PNGs, exact URI files and a manifest with expected recipient, zatoshis and memo bytes. For each wallet build, start with a cleared Testnet send form. Scan the PNG in the wallet where the installed platform supports its scanner. Use the URI file for a separate paste check. W5 has an invalid duplicate amount. W7 is valid in isolation and differs from the intended W1 amount. These are public test vectors for import only. Use a dedicated payable invoice for payment and confirmation.

Measure both allowed Testnet gRPC targets from the machine being evaluated.

```sh
node --env-file-if-exists=.env.local scripts/measure-network.mjs \
  --network test --rounds 6 --interval-ms 5000 --location 'operator-confirmed region'
```

Record the output, build SHA, actual source region and reference operator configuration. RPC percentiles describe successful target RPC samples. Network readiness still depends on both independent references and a common-height hash.

When the Testnet preview is deployed, run `node scripts/verify-judge-preview.mjs https://YOUR-PREVIEW`. This checks anonymous page access, Testnet availability and rejection without consent. For paid acceptance, follow the [paid walkthrough](#paid-testnet-walkthrough) with a funded Testnet wallet and record the confirmation threshold, inference cost and recovery of the same provider order. [December 20 replay](evidence/forward/2026-12-20-wallet-network-payment-replay.md)
