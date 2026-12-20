<div align="center">
  <img src="public/guard.svg" width="68" alt="">
  <h1>ZecShield Guard</h1>
  <p><strong>Privacy CI for Zcash payments</strong></p>
  <p>Does the QR your buyer scans still match the order? Can you share the bug report safely?</p>
  <p><a href="evidence/demo.mp4"><strong>▶ Watch the demo</strong></a> · <a href="#check-in-five-minutes">5-minute check</a> · <a href="#screens">Screens</a> · <a href="#for-judges">For judges</a> · <a href="#forward-tests">Forward tests</a> · <a href="evidence/README.md">Evidence</a></p>
</div>

[Zcash Build Weekend](https://buildz.cash/) · [Category VI · Developer Tools & Infrastructure](https://buildz.cash/category/developer-tools-infrastructure) asks developers to tackle wallet compatibility and privacy risks outside the blockchain.

**A valid payment request can still be wrong for this order.** A merchant updates a cart from **0.15 to 0.22 TAZ**. The link updates, the QR stays behind, and the buyer could pay **0.07 TAZ too little**. Guard reads the pixels on screen, compares them with an independent order and blocks the release. This synthetic Testnet regression draws on [ZGo’s order-to-QR workflow](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885).

**The same incident can expose customer data.** A [ZIP-321](https://zips.z.cash/zip-0321) QR can reveal the recipient, amount and memo to anyone with the screenshot. A support log can also contain a viewing key. Guard masks recognized secrets locally and keeps the broken payment request reproducible.

## Check in five minutes

Choose one command path from the repository root. The examples below use synthetic Testnet data. **Do not pay the sample QRs.**

**Full local stack with Docker Compose.** With Docker running and internet access, run

```sh
docker compose up --build
```

Open <http://localhost:5174> when Vite prints the local URL. Docker installs the dependencies, starts the app and both API handlers, and runs the private HTTPS gateway and Testnet receiver. The first image download and wallet sync can take extra time. The examples work without credentials. [Enable paid reports and check readiness](OPERATIONS.md#docker-testnet-walkthrough)

**Free browser checks with Node.js 24 and pnpm 10.33.1.** This path works without Docker or a wallet.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm run dev
```

Open <http://localhost:5173>. Follow the same checks in either setup. Use **EN / RU / KZ** in the header to switch between English, Russian, and Kazakh.

| Try | What to look for |
|---|---|
| **Verify checkout QR → Stale QR after order change** | Open **Compare payment fields**. The recipient matches. The amount and memo still belong to Order A. |
| **Review the visible recipient and amount → Generate corrected QR** | Guard decodes the replacement automatically. **Pass. QR matches the order** unlocks **Download corrected QR**. |
| **Payment and log → Checkout bug → Create redacted copy** | **Keep this log private** changes to **Duplicate amount**. Select **Check payment link separately**, retain only `amount=0.0005` from the [order](tests/fixtures/checkout-order.txt) and check again. The link passes. |

### Replay the checkout release gate

After building, run the browser regression that captures fresh PNGs from a
separate synthetic checkout page and feeds both to the same CLI used in CI.

```sh
pnpm run build
pnpm run test:browser --project=desktop --grep 'a valid checkout link can hide a stale rendered QR'
```

The test updates the payment link to Order B while the renderer still displays
Order A. Against an independent Order B fixture, the link-only check exits
`0` and the stale PNG exits `1` with `ORDER_DIFFERS`. The test reconnects the
renderer to the current payment link, takes a fresh screenshot, and checks
that the PNG exits `0` with `ORDER_MATCHES`. Uploading the same fresh image
in Guard passes. An unreadable PNG exits `2` with `UNREADABLE_QR`. See the
[recorded C08 run](.specs/capacity-tests.md#c08--replacement-qr-and-checkout-renderer-replay--2026-12-20-utc).

Wallet Devtools overlaps with Guard in payment request diagnostics and
privacy-aware logging. Guard adds a regression check for the pixels shown
to the buyer and an offline path to redact the related support log.
The release replay uses synthetic Testnet orders. Independent checkout and
manual-baseline measurements are tracked in the
[study plan](.specs/USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research).

## Screens

| 1 · Stale QR blocks release | 2 · Corrected QR passes |
|---|---|
| ![Order B expects 0.22 TAZ and ORDER-1042. The QR encodes 0.15 TAZ and ORDER-1041.](evidence/screens/stale.png) | ![The regenerated QR matches the expected order after rechecking.](evidence/screens/fixed.png) |
| **3 · A fake viewing key blocks sharing** | **4 · Masking reveals the payment defect** |
| ![Checkout bug flags the secret and offers a redacted copy.](evidence/screens/private.png) | ![The working copy retains the two amounts on line one.](evidence/screens/redacted.png) |

## For judges

| [Scoring area](.specs/BRIEF.md#how-are-the-projects-scored) | What to verify | Implementation and evidence |
|---|---|---|
| Functionality · 30% | Run the link check and the PNG gate on separate captures from a synthetic checkout before and after renderer repair. | [QR comparison](src/engine/checkoutQr.ts) · [Browser to CLI](tests/browser.spec.ts) |
| Use of Zcash · 25% | Inspect ZIP-321 fields, memo limits, network and TEX restrictions. | [Rules](src/engine/compatEngine.ts) · [Wallet observations](src/engine/walletObservations.json) |
| Usefulness and creativity · 20% | Turn a support incident into a release test that still catches a stale image when the link is correct. | [Tool comparison](.specs/USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research) · [Study kit](.specs/USEFULNESS-AND-CREATIVITY.md#checkout-study-kit) |
| Privacy and security · 15% | Recheck a masked copy offline and review remaining identifiers before sharing. | [Masking](src/engine/localMasker.ts) · [Data access and retention](.specs/PRIVACY-AND-SECURITY.md) |
| Code and documentation · 10% | Trace a rule through the Worker, SDK, CLI and CI. | [Architecture](.specs/ARCHITECTURE.md) · [Rule map](.specs/TRACEABILITY.md) · [CI](.github/workflows/privacy-ci.yml) |

## 1. Team

**Daniil** · author and project lead. Research, problem definition and prototype. No pre-event implementation was identified. Codex substantially assisted with code, documentation and verification. Original work © Daniil, all rights reserved. Third-party terms apply to [dependencies](pnpm-lock.yaml), [fonts](public/fonts/) and [test vectors](tests/fixtures/).

## 2. Project Description

**F1 · Free preflight.** Checkout engineers can check an existing screenshot without instrumenting a wallet. Support engineers can export a reduced log or keep a separate working copy to reproduce the fault. The [SDK](src/engine/sdk.ts) and [PNG CLI](scripts/checkout-qr.mjs) let teams repeat the checks before shipping.

**Why compare wallets?** In [Testnet case W5](evidence/forward/2026-12-19-category-vi-checkpoint.md), the same invalid link contained two amounts. [Zingo PC 3.1.1 (210)](evidence/wallets/2026-12-19-zingo-w5.png) opened the first amount via desktop link. [Zkool 6.40.1 (416)](evidence/wallets/2026-12-19-zkool-w5.png) left the amount blank on paste. Guard blocks the ambiguity at the source. These observations cover those import routes only.

**F2 · Optional AI incident report.** For [Open for Business](https://buildz.cash/challenge/overpay), a verified Testnet payment unlocks prioritized consequences, fixes and regression steps. The report shows actual inference cost and leaves the local verdict intact.

## 3. Zcash Integration

| Boundary | What happens |
|---|---|
| Browser | [jsQR and qrcode](package.json) decode and generate images locally. Guard compares recipient, network, integer amount, memo bytes, label and message. [ZIP-320](https://zips.z.cash/zip-0320) TEX checks flag transparent input requirements. Logs, images and redacted copies stay on the device. |
| [Network API](api/network.ts) | Optional lightwalletd checks compare public node data against independent references. Incomplete evidence stays unknown. A manually entered transaction ID goes through the handler to the selected node only after separate consent. |
| [Report API](api/ai-report.ts) | Review price, network and findings before consent. The zecd gateway verifies the invoice. [Overpay](lib/overpay.ts) receives a fixed prompt and approved codes and priorities as diagnostic content. Codes can reveal the issue type. Providers may retain records. |

## 4. Installation

The [quickstart](#check-in-five-minutes) installs the pinned React, TypeScript and Vite project. For offline use, run `pnpm run build` and open the generated **DevGuard.html**. It blocks network requests.

## 5. Running the Project

Run `pnpm run dev` for the browser. For CI, capture the QR element after changing the order. Supply a separate, trusted Testnet order fixture.

```sh
pnpm --silent run audit:checkout-qr order.uri < checkout-qr.png
```

Exit **0** means match, **1** blocks an invalid or mismatched payment, **2** means inconclusive. Stop release on either nonzero result. [CLI, SDK and deployment guide](OPERATIONS.md#ci-and-typescript)

### Run the whole Testnet demo in one terminal

Use `docker compose up --build` or its shortcut `pnpm run demo`. The container includes zecd and OpenSSL. Invoicing defaults to disabled. [Docker setup and optional paid walkthrough](OPERATIONS.md#docker-testnet-walkthrough)

For a native installation, follow the [Testnet setup](OPERATIONS.md#run-the-whole-testnet-demo-in-one-terminal) for OpenSSL, zecd and server-only [.env.local settings](.env.example). From the repository root, run the launcher.

```sh
pnpm run dev:testnet
```

The launcher finds zecd automatically and offers a choice if it finds several copies. It starts the Testnet receiver, the local HTTPS invoice gateway and the Vite app in one terminal. Open <http://localhost:5174>. Press Ctrl+C to stop all three services. Completing the paid flow also requires a funded Testnet sender and Overpay credits. [Paid walkthrough](OPERATIONS.md#paid-testnet-walkthrough)

## 6. Testing

```sh
pnpm test
pnpm run test:checkout
pnpm run build
pnpm run test:bundle
pnpm exec playwright install chromium
pnpm run test:browser
```

Expect the generator to match its order, all 30 bundled Worker cases to match the [fixed corpus](tests/fixtures/golden.json), and the browser to reject the stale QR before accepting the repair. [128 tests passed · 53 browser checks passed, 1 skipped · build digest](evidence/verification/2026-12-20-readme.md) · [Capacity tests](.specs/capacity-tests.md) · [Use cases](.specs/USE-CASES.md)

### Forward tests

The [full forward plan](.specs/forward-tests.md) remains open. These checkpoints use their own dated builds.

| Check | Observed result | Still open |
|---|---|---|
| [FT01a–b · Local](evidence/forward/2026-12-19-category-vi-checkpoint.md) | 30/30 matched the pre-labelled cases, including 10 detected synthetic secrets. | Independent labels and wallet-native camera scans. |
| [FT01c · Network](evidence/forward/2026-12-20-wallet-network-payment-replay.md#rpc) | Both Testnet nodes responded in six rounds each. All 12 checks returned `INSUFFICIENT_DATA`. | Scheduled observations with complete references. |
| [FT02 · Paid report](evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) | **0.0005 TAZ** paid, **USD 0.000222** billed by Overpay. A second local process reopened the same report without a new inference order. | Public HTTPS acceptance and independent review. TAZ has no cash value. |

## 7. Project Limitations

- A match depends on a trusted reference. QR comparison covers one Testnet recipient with a positive amount. Wallet import, funding eligibility and settlement require separate checks.
- Local input is limited to 256 KiB. Unknown secrets and identifying metadata can survive masking. Review every export.
- Paid recovery requires a reachable provider and the original session cookie for up to 12 hours. Mainnet readiness, commercial viability and time savings remain unverified.
