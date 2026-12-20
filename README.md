<div align="center">
  <a href="evidence/demo-studio.mp4"><img src="evidence/screens/checkout-cover.jpg" width="100%" alt="ZecShield Guard demo. Valid link. Wrong QR. Order 0.22 TAZ, QR 0.15 TAZ."></a>
  <h1><img src="public/guard.svg" width="32" alt=""> ZecShield Guard</h1>
  <p><strong>Privacy CI for Zcash payments</strong></p>
  <p><a href="evidence/demo-studio.mp4"><strong>▶ Watch the demo · 2:45</strong></a> &nbsp; · &nbsp; <a href="evidence/demo-studio.srt">English subtitles</a> &nbsp; · &nbsp; <a href="#check-in-five-minutes">Run locally</a> &nbsp; · &nbsp; <a href="#for-judges">For judges</a> &nbsp; · &nbsp; <a href="#screens">Screens</a></p>
  <p><a href="https://buildz.cash/">Zcash Build Weekend</a> · <a href="https://buildz.cash/category/developer-tools-infrastructure">Category VI · Developer Tools &amp; Infrastructure</a> · <a href="https://buildz.cash/challenge/overpay">Open for Business</a></p>
</div>

**Does the QR your buyer scans still match the order?** A checkout can update its payment link and keep displaying an old QR. Guard decodes the screenshot locally, compares it with the order and tells the developer which fields changed.

| Synthetic Testnet checkout | Amount | Memo | Release decision |
|---|---:|---|---|
| Current order and payment link | 0.22 TAZ | `ORDER-1042` | Link passes |
| QR still on screen | 0.15 TAZ | `ORDER-1041` | **Stop** · wrong amount and memo |
| Fresh capture after repair | 0.22 TAZ | `ORDER-1042` | **Pass** · matches the order |

The recipient is identical throughout. A buyer could underpay by **0.07 TAZ** and reference the previous order. We reproduced this failure in a [synthetic merchant checkout](#replay-the-checkout-release-gate) inspired by [ZGo’s order workflow](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885).

**Can support share the bug without sharing a viewing key?** Guard masks known secrets in a local copy. For a duplicate amount, it also exports a synthetic example and a runnable regression test that leave the original log on the device.

## Check in five minutes

From the repository root, choose **one** route. Both run the same free examples without a wallet balance, API key or payment. Allow extra time for installation and the first Docker build.

**Quick review** · Node.js 24 and pnpm 10.33.1 · [localhost:5173](http://localhost:5173)

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm dev
```

**Full Testnet stack** · Docker Compose, Bash, Node.js 24 and pnpm · [localhost:5174](http://localhost:5174)

```sh
pnpm run demo -d
```

Vite serves the UI and both API handlers. Docker adds the Testnet receiver and payment gateway. Paid reports are off by default. Stop Vite with Ctrl+C or Docker with `pnpm run demo:down`. [Docker-only and offline options](#5-running-the-project)

### Try two synthetic incidents

Use **EN** for the labels below. **RU** and **KZ** are also available. Do not pay the sample QRs.

| Step | Action | Expected result |
|---|---|---|
| 1 | In **Verify checkout QR**, select **Stale QR after order change**. Compare the two amounts, then open **Compare payment fields** for the memo. | **Stop. QR belongs to different payment terms**. The recipient matches, but Order B expects 0.22 TAZ and ORDER-1042. The QR still contains 0.15 TAZ and ORDER-1041. |
| 2 | Review the recipient and 0.22 TAZ, then select **Generate corrected QR**. | Guard decodes the replacement automatically. **Pass. QR matches the order** unlocks **Download corrected QR**. |
| 3 | Switch to **Payment and log → Checkout bug**. Select **Create redacted copy**. | **Stop. Keep this log private** changes to **Stop. Duplicate amount**. The copy masks the fake key and preserves the broken link. |
| 4 | Select **Check payment link separately**. Delete only `&amount=0.01`, keeping `?amount=0.0005` from the [reference order](tests/fixtures/checkout-order.txt). Select **Check payment link**. | **Payment link passed format checks**. Review remaining log identifiers before sharing the copy. |

**Share a test case** · After step 3, open **Export a support log → Download synthetic reproducer**. Select **Download regression script** for the [three public test cases](tests/fixtures/w5-regression.sh). Run the bundled copy from the repository root with Bash after host installation. Expect two blocks and one pass.

```sh
bash tests/fixtures/w5-regression.sh
```

## For judges

Open the [public Vercel demo](https://zcash-devtools.vercel.app) and follow the [two synthetic incidents](#try-two-synthetic-incidents). Use the recorded Overpay example to review a paid report without a wallet or payment.

| [Official criterion](.specs/BRIEF.md#how-are-the-projects-scored) | What the reviewer can verify | Evidence |
|---|---|---|
| **Functionality · 30%** | A current link passes while a stale PNG blocks. An unreadable PNG stays inconclusive. | [Replay the test](#replay-the-checkout-release-gate) · [Failure cases](.specs/FUNCTIONALITY.md) |
| **Use of Zcash · 25%** | Two wallet builds handled the same malformed ZIP-321 request differently. Inspect the exact import routes and TEX checks. | [Wallet captures](#why-block-duplicate-amounts) · [Rules](src/engine/compatEngine.ts) |
| **Usefulness and creativity · 20%** | Catch an error invisible to a link check. Give support a reproducible case without copying customer data. | [Tool comparison](.specs/USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research) · [Pilot and changes](.specs/USEFULNESS-AND-CREATIVITY.md#benefit-and-measurement-by-action) |
| **Privacy and security · 15%** | Repeat both checks offline. Inspect the separate permissions for transaction lookup and AI diagnostics. | [Data access](#3-zcash-integration) · [Residual risks](.specs/PRIVACY-AND-SECURITY.md) |
| **Code and documentation · 10%** | Trace a rule to its implementation, tests and observed result. | [Architecture](.specs/ARCHITECTURE.md) · [Rule map](.specs/TRACEABILITY.md) · [CI](.github/workflows/privacy-ci.yml) |

[Local verification · `163819b`](evidence/verification/2026-12-20-judge-replay.md) · **128 tests passed** · **30/30 Worker cases matched** · **65 browser checks passed**, one mobile-only check skipped on desktop.

> **Open for Business · Overpay**
>
> In a [recorded Testnet run](evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result), a **0.0005 TAZ** payment unlocked a report costing **USD 0.000222** in inference. A second process reopened the same order. TAZ has no cash value. [View the example](#optional-ai-incident-report) · [Run a new paid test](OPERATIONS.md#paid-testnet-walkthrough)

## Screens

<details>
<summary>View four screenshots from the offline build</summary>

| 1 · Stale QR blocks release | 2 · Corrected QR passes |
|---|---|
| ![Order B expects 0.22 TAZ. The QR encodes 0.15 TAZ.](evidence/screens/ui-stale.png) | ![The regenerated QR matches the expected order after rechecking.](evidence/screens/ui-fixed.png) |
| **3 · A fake viewing key blocks sharing** | **4 · Masking reveals the payment defect** |
| ![Checkout bug flags the secret and offers a redacted copy.](evidence/screens/ui-private.png) | ![After masking, Guard flags a duplicate amount.](evidence/screens/ui-redacted.png) |

[Capture details](.specs/UI-DESIGN.md#verification) · [Evidence index](evidence/README.md). The cover QR is decorative.

</details>

## 1. Team

**Daniil** · author and project lead responsible for research, product design and implementation.

- **Event work.** The prototype includes the checkout comparison, local redaction, CI checks and Testnet report flow. No pre-event implementation was identified.
- **AI assistance.** Codex substantially assisted with code, design, documentation and verification. The [cover illustration](.specs/UI-DESIGN.md) was AI-generated.
- **Reuse and rights.** Original work © Daniil, all rights reserved. Third-party terms apply to [dependencies](pnpm-lock.yaml), the [Ubuntu font](public/fonts/LICENSE.txt) and [test vectors](tests/fixtures/).

## 2. Project Description

| User | Decision | What Guard provides |
|---|---|---|
| Checkout developer | Can I ship this change? | Compare the rendered QR with an independent order. Fix the renderer and capture a fresh PNG for [CI](scripts/checkout-qr.mjs). |
| Support engineer | What can I share? | Keep a redacted working copy for investigation. Inspect a reduced export or share a fixed public example for duplicate amounts. |
| Wallet integrator | Can I reproduce this import problem? | Check the request with the [TypeScript SDK](src/engine/sdk.ts) and compare observations for the exact wallet build and entry route. |

### Why block duplicate amounts?

The same malformed ZIP-321 request produced two different send forms. The [Testnet observations](evidence/forward/2026-12-19-category-vi-checkpoint.md#use-of-zcash--wallet-observations) cover these builds and import routes only. No funds were sent.

| Request | Guard | Zingo PC 3.1.1 (210) · desktop link | Zkool 6.40.1 (416) · paste |
|---|---|---|---|
| W5 · two amounts | **Block** | [First amount filled](evidence/wallets/2026-12-19-zingo-w5.png) | [Amount blank](evidence/wallets/2026-12-19-zkool-w5.png) |
| W1 · one amount | **Pass** | 0.0005 TAZ | 0.00050000 TAZ |

### Optional AI incident report

For [Open for Business](https://buildz.cash/challenge/overpay), a verified Testnet payment unlocks prioritized consequences, fixes and regression steps. The report shows actual inference cost and leaves the local verdict intact. To inspect the recorded response without spending credits, select **Payment and log → Critical Leak → Get an optional AI report → View example AI report** in the web app.

## 3. Zcash Integration

A shielded payment cannot protect a screenshot or support ticket shared outside the wallet. A [ZIP-321](https://zips.z.cash/zip-0321) request can expose a recipient, amount and memo before anyone sends funds. Guard checks those artifacts before publication.

| Boundary | What happens |
|---|---|
| Browser | [jsQR and qrcode](package.json) decode and generate images locally. Guard compares recipient, network, integer amount, memo bytes, label and message. [ZIP-320](https://zips.z.cash/zip-0320) TEX checks flag transparent input requirements. Logs, images and redacted copies stay on the device. |
| [Network API](api/network.ts) | Optional lightwalletd checks compare public node data against independent references. Incomplete evidence stays unknown. A manually entered transaction ID goes through the handler to the selected node only after separate consent. |
| [Report API](api/ai-report.ts) | Review price, network and findings before consent. The zecd gateway verifies the invoice. [Overpay](lib/overpay.ts) receives a fixed prompt and approved codes and priorities as diagnostic content. Codes can reveal the issue type. Providers may retain records. |

## 4. Installation

For the quick review and automated tests, use Node.js 24 and pnpm 10.33.1. From the repository root, install the [locked dependencies](pnpm-lock.yaml).

```sh
pnpm install --frozen-lockfile --ignore-scripts
```

For Docker, start the Docker engine with Compose installed. The [image](Dockerfile) installs its own dependencies. Both installation routes need internet access.

## 5. Running the Project

### Quick review and offline checks

Run `pnpm dev` and open <http://localhost:5173>. [Vite](vite.config.ts) serves React and registers both Node handlers. It loads local environment settings. It starts no receiver or gateway. If 5173 is busy, use `APP_ORIGIN=http://localhost:5176 pnpm dev --port 5176` and open <http://localhost:5176>.

For a browser session **without a server**, run `pnpm run build` and open `DevGuard.html` from the repository root. The standalone file blocks network connections. The [four steps](#check-in-five-minutes) work offline.

### Run the whole Testnet demo in one terminal

```sh
pnpm run demo -d
docker compose ps
```

Open <http://localhost:5174> once the page responds. The free checks work while zecd syncs. Omit `-d` to follow logs in the foreground. The Bash launcher forwards `OVERPAY_API_KEY` from the shell or private `.env.local`. Compose can also read `.env`. On a clean checkout, [report availability](http://localhost:5174/api/ai-report) returns `{"network":null}`.

With Docker alone, use `docker compose up --build -d` directly. This skips the launcher's `.env.local` lookup. Stop with `pnpm run demo:down` or `docker compose down --remove-orphans`. Both preserve the private Testnet volume, including receiver keys. [Ports and health checks](OPERATIONS.md#docker-testnet-walkthrough) · [Optional paid setup](OPERATIONS.md#paid-testnet-walkthrough) · [Native zecd launcher](OPERATIONS.md#native-development)

## 6. Testing

For manual acceptance, use the [four browser steps](#check-in-five-minutes). For automated tests, use the [host installation](#4-installation) and leave port 4173 free. Playwright starts its own preview. With Chrome installed, you can set `CHROME_PATH` to its executable and skip the Chromium download.

```sh
pnpm test
pnpm run test:checkout
pnpm run build
pnpm run test:bundle
pnpm exec playwright install chromium
pnpm run test:browser
```

Expect the generator to match its order, all 30 bundled Worker cases to match the [fixed corpus](tests/fixtures/golden.json), and the browser to reject the stale QR before accepting the repair. [Latest local results and build digest](evidence/verification/2026-12-20-judge-replay.md) · [Capacity tests](.specs/capacity-tests.md) · [Use cases](.specs/USE-CASES.md)

### Replay the checkout release gate

After building and setting up Chrome or Chromium, run this single browser regression. It captures PNGs from a separate synthetic checkout and passes them to the CLI.

```sh
pnpm run test:browser --project=desktop --grep 'a valid checkout link can hide a stale rendered QR'
```

The reference is Order B from a fixture outside the checkout. The test changes the link, repairs the renderer and takes a fresh capture.

| Input | CLI exit | Expected result |
|---|---:|---|
| Current payment link | 0 | Matches Order B |
| Stale PNG | 1 | `ORDER_DIFFERS` on amount and memo |
| Fresh PNG after repair | 0 | `ORDER_MATCHES` and browser upload passes |
| Unreadable PNG | 2 | `UNREADABLE_QR` |

To check your own Testnet checkout, supply a trusted order URI and a PNG crop of the rendered QR. Block release on either nonzero exit.

```sh
pnpm --silent run audit:checkout-qr order.uri < checkout-qr.png
```

[CLI and TypeScript SDK](OPERATIONS.md#ci-and-typescript) · [Recorded C08 replay](evidence/verification/2026-12-20-external-acceptance.md)

**What the comparison establishes.** The [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/59218) also covers payment diagnostics and privacy-aware logging. The [ZEC Invoice Preflight proposal](https://github.com/ZcashCommunityGrants/zcashcommunitygrants/issues/410) covers request validation and QR generation. Guard checks the displayed image after the order changes. An independent merchant replay and [timed comparison](.specs/USEFULNESS-AND-CREATIVITY.md#checkout-study-kit) remain open.

### Forward tests

The [full forward plan](.specs/forward-tests.md) remains open. These checkpoints use their own dated builds.

| Check | Observed result | Still open |
|---|---|---|
| [FT01a–b · Local](evidence/forward/2026-12-19-category-vi-checkpoint.md) | 30/30 matched the pre-labelled cases, including 10 detected synthetic secrets. | Independent labels and wallet-native camera scans. |
| [FT01c · Network](evidence/forward/2026-12-20-wallet-network-payment-replay.md#rpc) | Both Testnet nodes responded in six rounds each. All 12 checks returned `INSUFFICIENT_DATA`. | Scheduled observations with complete references. |
| [FT02 · Paid report](evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) | **0.0005 TAZ** paid, eight confirmations observed, **USD 0.000222** billed by Overpay. A second local process reopened the same report without a new inference order. | Public HTTPS acceptance and independent review. TAZ has no cash value. |

## 7. Project Limitations

- A match depends on a trusted reference. QR comparison covers one Testnet recipient with a positive amount. Wallet import, funding eligibility and settlement require separate checks.
- Log and URI input is limited to 256 KiB. Unknown secrets and identifying metadata can survive masking. Review every export.
- Paid recovery requires a reachable provider and the original session cookie and persisted signing key. An unpaid invoice session lasts 12 hours from issue. Once Overpay creates an order, the session can reopen it for 30 days from invoice issue. Mainnet readiness, commercial viability and time savings remain unverified.

## Documentation map

| Document | What it covers |
|---|---|
| [Functionality](.specs/FUNCTIONALITY.md) | Checkout checks, log redaction, paid reports and failure cases |
| [Usefulness and creativity](.specs/USEFULNESS-AND-CREATIVITY.md) | User tasks, comparisons with other tools and pilot findings |
| [Privacy and security](.specs/PRIVACY-AND-SECURITY.md) | What stays local, what leaves the device, consent and remaining risks |
| [Math spec](.specs/MATH-SPEC.md) | Formulas, units, thresholds and exceptions for rules M00–M07 |
| [Architecture](.specs/ARCHITECTURE.md) | Modules, data flows and API contracts |
| [Traceability](.specs/TRACEABILITY.md) | How each rule maps to code and tests |
| [UI design](.specs/UI-DESIGN.md) | Checkout screen, design decisions and usability study plan |
| [Use cases](.specs/USE-CASES.md) | Browser acceptance scenarios and recorded outcomes |
| [Capacity tests](.specs/capacity-tests.md) | C01–C16 inputs, expected results and verification records |
| [Forward tests](.specs/forward-tests.md) | FT01 and FT02 plans, checkpoints and open questions |
| [Evidence index](evidence/README.md) | Screenshots, wallet observations and dated test runs |
| [Operations](OPERATIONS.md) | Testnet setup, CLI, TypeScript SDK, CI and deployment |
| [Event brief](.specs/BRIEF.md) | Official rules, scoring criteria and submission requirements |
| [Contributor guide](AGENTS.md) | Project scope, implementation rules and verification workflow |
