<div align="center">
  <img src="evidence/screens/checkout-cover.jpg" width="100%" alt="ZecShield Guard — Valid link. Wrong QR. Order 0.22 TAZ, QR 0.15 TAZ. Check the pixels before you ship.">
  <h1>ZecShield Guard</h1>
  <p><strong>Privacy CI for Zcash payments</strong> · Compare checkout pixels with the order and redact the support log locally.</p>
  <p><a href="evidence/demo.mp4"><strong>▶ Watch the demo</strong></a> · <a href="#check-in-five-minutes">5-minute check</a> · <a href="#screens">Screens</a> · <a href="#for-judges">For judges</a> · <a href="#forward-tests">Forward tests</a> · <a href="evidence/README.md">Evidence</a></p>
</div>

[Zcash Build Weekend](https://buildz.cash/) · [Category VI · Developer Tools & Infrastructure](https://buildz.cash/category/developer-tools-infrastructure) asks developers to tackle wallet compatibility and privacy risks outside the blockchain.

**A valid payment request can still be wrong for this order.** A merchant updates a cart from **0.15 to 0.22 TAZ**. The link updates, the QR stays behind, and the buyer could pay **0.07 TAZ too little**. Guard reads the pixels on screen, compares them with an independent order and blocks the release. This synthetic Testnet regression draws on [ZGo’s order-to-QR workflow](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885).

**The same incident can expose customer data.** A [ZIP-321](https://zips.z.cash/zip-0321) QR can reveal the recipient, amount and memo to anyone with the screenshot. A support log can also contain a viewing key. Guard masks recognized secrets locally and keeps the broken payment request reproducible.

## Check in five minutes

**One terminal, Docker Compose and a browser.** From the repository root with internet access and port 5174 free, run

```sh
docker compose up --build -d
```

Open **<http://localhost:5174>** once the page responds. Allow extra time for the first image build. The five-minute walkthrough starts when the page loads. The receiver syncs in the background. You can complete both checks with the default settings, without credentials or funds. All examples are synthetic Testnet data. **Do not pay the sample QRs.**

Use **EN** for the labels below. **RU** and **KZ** are also available.

| Step | Action | Expected result |
|---|---|---|
| 1 | In **Verify checkout QR**, select **Stale QR after order change**. Compare the two amounts, then open **Compare payment fields** for the memo. | **Stop. QR belongs to different payment terms**. The recipient matches, but Order B expects 0.22 TAZ and ORDER-1042. The QR still contains 0.15 TAZ and ORDER-1041. |
| 2 | Review the recipient and 0.22 TAZ, then select **Generate corrected QR**. | Guard decodes the replacement automatically. **Pass. QR matches the order** unlocks **Download corrected QR**. For a real release, fix the merchant renderer and check a fresh screenshot. |
| 3 | Switch to **Payment and log → Checkout bug**. Select **Create redacted copy**. | **Stop. Keep this log private** changes to **Stop. Duplicate amount**. The copy masks the fake key and preserves the broken link. |
| 4 | Select **Check payment link separately**. Delete only `&amount=0.01`, keeping `?amount=0.0005` from the [reference order](tests/fixtures/checkout-order.txt). Select **Check payment link**. | **Payment link passed**. Review remaining log identifiers before sharing the copy. |

Run `docker compose down --remove-orphans` when finished. It preserves the private Testnet volume. [pnpm commands and port troubleshooting](OPERATIONS.md#docker-testnet-walkthrough) · [Headless Chrome results](evidence/verification/2026-12-20-compose.md)

## Screens

The [offline build](.specs/UI-DESIGN.md#verification) runs both synthetic Testnet examples locally. The cover QR is an illustration.

| 1 · Stale QR blocks release | 2 · Corrected QR passes |
|---|---|
| ![Order B expects 0.22 TAZ. The QR encodes 0.15 TAZ.](evidence/screens/ui-stale.png) | ![The regenerated QR matches the expected order after rechecking.](evidence/screens/ui-fixed.png) |
| **3 · A fake viewing key blocks sharing** | **4 · Masking reveals the payment defect** |
| ![Checkout bug flags the secret and offers a redacted copy.](evidence/screens/ui-private.png) | ![After masking, Guard flags a duplicate amount.](evidence/screens/ui-redacted.png) |

## For judges

| [Scoring area](.specs/BRIEF.md#how-are-the-projects-scored) | What to verify | Implementation and evidence |
|---|---|---|
| Functionality · 30% | Run the link check and the PNG gate on separate captures from a synthetic checkout before and after renderer repair. | [QR comparison](src/engine/checkoutQr.ts) · [Browser to CLI](tests/browser.spec.ts) |
| Use of Zcash · 25% | Inspect ZIP-321 fields, memo limits, network and TEX restrictions. | [Rules](src/engine/compatEngine.ts) · [Wallet observations](src/engine/walletObservations.json) |
| Usefulness and creativity · 20% | Turn a support incident into a release test that still catches a stale image when the link is correct. | [Tool comparison](.specs/USEFULNESS-AND-CREATIVITY.md#rendered-qr-case-research) · [Study kit](.specs/USEFULNESS-AND-CREATIVITY.md#checkout-study-kit) |
| Privacy and security · 15% | Recheck a masked copy offline and review remaining identifiers before sharing. | [Masking](src/engine/localMasker.ts) · [Data access and retention](.specs/PRIVACY-AND-SECURITY.md) |
| Code and documentation · 10% | Trace a rule through the Worker, SDK, CLI and CI. | [Architecture](.specs/ARCHITECTURE.md) · [Rule map](.specs/TRACEABILITY.md) · [CI](.github/workflows/privacy-ci.yml) |

## 1. Team

**Daniil** · author and project lead. Research, problem definition and prototype. No pre-event implementation was identified. Codex substantially assisted with code, design, documentation and verification. The cover uses an AI-generated QR illustration. [UI design](.specs/UI-DESIGN.md) Original work © Daniil, all rights reserved. Third-party terms apply to [dependencies](pnpm-lock.yaml), [fonts](public/fonts/) and [test vectors](tests/fixtures/).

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

The [Docker quickstart](#check-in-five-minutes) installs the app, Node.js, pnpm, OpenSSL and zecd in the image. For local development or automated tests on the host, use Node.js 24 and pnpm 10.33.1 and run `pnpm install --frozen-lockfile --ignore-scripts`.

## 5. Running the Project

### Run the whole Testnet demo in one terminal

Follow the [four steps above](#check-in-five-minutes). Docker starts the built UI, both API handlers, HTTPS gateway and Testnet receiver together. Paid reports default to disabled. [Optional Overpay setup](OPERATIONS.md#paid-testnet-walkthrough)

For UI development, run `pnpm run dev` on the prepared host and open <http://localhost:5173>. For offline checks, run `pnpm run build` and open **DevGuard.html**.

For CI, capture the QR element after changing the order. Supply a separate, trusted Testnet order fixture.

```sh
pnpm --silent run audit:checkout-qr order.uri < checkout-qr.png
```

Exit **0** means match, **1** blocks an invalid or mismatched payment, **2** means inconclusive. Stop release on either nonzero result. [CLI and SDK](OPERATIONS.md#ci-and-typescript)

## 6. Testing

For manual acceptance, use the [Docker walkthrough](#check-in-five-minutes). For automated tests, use the [host installation](#4-installation) and leave port 4173 free. Playwright starts its own preview. With Chrome installed, you can set `CHROME_PATH` to its executable and skip the Chromium download.

```sh
pnpm test
pnpm run test:checkout
pnpm run build
pnpm run test:bundle
pnpm exec playwright install chromium
pnpm run test:browser
```

Expect the generator to match its order, all 30 bundled Worker cases to match the [fixed corpus](tests/fixtures/golden.json), and the browser to reject the stale QR before accepting the repair. [128 tests passed · 63 browser checks passed, 1 skipped · build digest](evidence/verification/2026-12-20-compose.md) · [Capacity tests](.specs/capacity-tests.md) · [Use cases](.specs/USE-CASES.md)

### Replay the checkout release gate

After the host setup in [Testing](#6-testing), run the browser regression that captures fresh PNGs from a
separate synthetic checkout page and feeds both to the same CLI used in CI.

```sh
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

### Checkout acceptance beyond the demo

The clean Docker rebuild passed the four browser steps. A separate synthetic merchant page also passed the before-and-after C08 replay on both viewports. A live Testnet invoice reached PENDING on the tested SHA. The independent merchant run, physical wallet scan, repeat paid run and second-machine launch have their own acceptance steps. [Results and reproduction](evidence/verification/2026-12-20-external-acceptance.md)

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
- Paid recovery requires a reachable provider and the original session cookie and persisted signing key. An unpaid invoice session lasts 12 hours from issue. Once Overpay creates an order, the session can reopen it for 30 days from invoice issue. Mainnet readiness, commercial viability and time savings remain unverified.
