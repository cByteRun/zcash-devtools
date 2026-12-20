# Checkout, wallet and paid acceptance · 2026-12-20 UTC

Application SHA `7c77bffe6b587adda28601d6ef7e9b5d3f8fa34d`. Review paths follow the [README walkthrough](../../README.md#check-in-five-minutes). All orders used in the automated checks are synthetic Testnet orders.

## P0 · Merchant checkout before and after repair

The reviewer asked for a synthetic order for this round. C08 runs a separate merchant page, updates the order link from A to B, and leaves the image at A. The expected Order B comes from a fixture outside that page. After the renderer is connected to the current link, the test captures a fresh PNG. On the clean Docker build, desktop and mobile Playwright checks both passed.

| Input | Exit | Observation |
|---|---:|---|
| Current checkout link | 0 | Matches Order B |
| Screenshot before renderer repair | 1 | ORDER_DIFFERS on amount and memo |
| Screenshot after renderer repair | 0 | ORDER_MATCHES, also accepted by the browser upload |
| Unreadable screenshot | 2 | UNREADABLE_QR |

For independent merchant acceptance, capture the same transition on an authorized Testnet checkout. Record the merchant build before and after, the screenshot digests and the separate order fixture. A deliberately injected regression is valid evidence of detection if its origin is recorded. Keep real customer data out of the repository. An independently operated merchant checkout remains pending. ZGo's published workflow establishes the relevance of order-driven QR generation. [ZGo order workflow](https://forum.zcashcommunity.com/t/zgo-the-zcash-register/41885) · [Reproduce C08](../../README.md#replay-the-checkout-release-gate)

## P0 · Testnet wallet camera

Generate the [camera fixtures](../../scripts/wallet-qr-fixtures.mjs) with `node scripts/wallet-qr-fixtures.mjs /tmp/guard-camera-review`. Display W7 and W1 one at a time on a separate screen and scan each with the wallet camera after clearing the send form. Use the Testnet network and record wallet name, version and build, platform, import route, prefilled recipient, amount and memo behavior. Compare exact payment fields locally. Record rejection, missing fields or unreadable images as observed. Do not send these sample payments.

The CLI decoded both freshly generated images against W1. W7 contained 0.01 TAZ and returned exit 1 with ORDER_DIFFERS on amount. W1 contained 0.0005 TAZ and returned exit 0 with ORDER_MATCHES. Physical camera observations are pending. Earlier wallet observations cover their documented link and clipboard routes. [Versioned wallet evidence](../forward/2026-12-20-wallet-network-payment-replay.md#wallet-import)

## P1 · Paid Overpay report

The same Compose image was restarted with the local Overpay key using the ignored environment file. The endpoint advertised Testnet. In Chrome, the purchase action stayed disabled before consent. After consent, the real handler responded HTTP 200 with PENDING and displayed the payment QR. That verification invoice was left unpaid.

Use your own browser session for the [paid walkthrough](../../OPERATIONS.md#paid-testnet-walkthrough). Record the amount and independently observed confirmations before checking the report. Record every final billed attempt, report completion and the same report reopened with the original browser session after restart. Keep addresses, session cookies and provider credentials out of public evidence. A funded wallet operator is needed for the new transfer. Payment, billed inference and paid recovery on this SHA remain pending. [Earlier paid run](../forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result)

## P1 · Clean installation

An empty directory received `git archive HEAD` from the application SHA. Docker Engine 29.8.1 and Compose 5.5.1 ran on the existing Linux host. The archive contained neither installed dependencies nor local environment files. The empty Overpay key was set explicitly for the default review.

```sh
export OVERPAY_API_KEY=
docker compose -p guard-clean-review build --no-cache --pull
docker compose -p guard-clean-review up -d --wait --wait-timeout 240
```

The image rebuilt with fresh dependency installation and registry resolution. The base image blobs could be cached by the daemon. The new volume reached healthy and published port 5174 on loopback. Chrome 155.0.8059.39 followed all four README steps and reached **Payment link passed**. Two C08 cases passed directly against port 5174 using the [Playwright configuration](2026-12-20-compose.md#docker-observations). A separate machine and independent operator remain pending.

### Report session follow-up

Working tree based on `7c77bff`, with the F2.1 session-message fix. Node 24.21.0, pnpm 10.33.1 and Chrome 155.0.8059.39. `pnpm test`, `pnpm run build` and `pnpm run test:bundle` passed. The C16 browser selection passed 14 checks across desktop and mobile. Standalone SHA-256 `a4ac2bdd3aed255000c54a4444e4621d828f4810fee619ac8cf16f6dc5c352bb`.

Compose rebuilt and reached healthy using the same project and volume. A headless browser with an intentionally invalid receipt received HTTP 403 and showed the specific session recovery message while retaining the cookie. A fresh browser session used Critical Leak and consent, received HTTP 200 PENDING, and displayed the real payment QR. The test invoice remained unpaid.

### Next-day report recovery

Working tree based on `7c77bff` with the paid-session lifetime change. On Node 24.21.0 and pnpm 10.33.1, `pnpm test`, `pnpm run build` and `pnpm run test:bundle` passed. The C16 Chrome selection passed 14 checks. Standalone SHA-256 `a4ac2bdd3aed255000c54a4444e4621d828f4810fee619ac8cf16f6dc5c352bb`. The lifetime change lives in the server.

An isolated Headless Chrome 155.0.8059.39 run on port 4186 used the production UI, the real API handler and a synthetic signed paid receipt with a controlled provider response. It opened the report, stopped the serving process, started a fresh process with the same signing key and advanced the server clock by one day. The original browser session reopened the same advice and USD 0.000222 cost without a payment QR. The harness allowed only GET for the existing provider order. No live order or payment was made. The active Compose stack on port 5174 stayed up for the participant's payment.

### New Testnet payment · provider failure

On December 20, the participant reported a confirmed 0.0005 TAZ payment from a Testnet wallet and the application verified payment. The participant requested recovery in the same browser. A read-only Overpay account check confirmed the following final states. All attempts used the application's Overpay credits. The refund column describes inference authorization, while the Testnet payment remained confirmed.

| UTC | Model | Fulfillment | Inference capture |
|---|---|---|---:|
| 12:01:50 | Claude Haiku | upstream_unavailable, refunded | USD 0 |
| 12:04:05 | GPT-5 mini | upstream_unavailable, refunded | USD 0 |
| 12:05:56 | Gemini Flash | upstream_unavailable, refunded | USD 0 |

The first two attempts ran before the final recovery step was added. Compose rebuilt on the same volume and the third request used the already paid invoice. No report was generated. The historical successful inference remains separate. The updated code passed 128 tests, 30 bundle comparisons and 14 C16 Chrome checks. Standalone digest `83eb044e4cb2fd63b12df20a7251a2752a562976430edfdcef6c72fa1e4aad19`, working tree based on `7c77bff`.
