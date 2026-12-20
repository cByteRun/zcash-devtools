# Functionality · 30% and Use of Zcash · 25%

Guard checks the QR a buyer sees against a trusted Testnet order. The browser also checks support logs and payment links offline. [Rule map](TRACEABILITY.md) · [Browser acceptance](USE-CASES.md) · [Recorded runs](../evidence/README.md)

## Checkout release workflow

| Check | Try it | Expected decision |
|---|---|---|
| Displayed QR | **Verify checkout QR → Stale QR after order change**. Replay Order A, then switch to B. | A passes. B expects 0.22 TAZ while the image still requests 0.15 TAZ and the old memo. Block release for a potential 0.07 TAZ shortfall. |
| Repair | Review recipient and amount, then select **Generate corrected QR**. | Guard decodes the replacement automatically. A match enables **Download corrected QR**. For a real fix, capture the updated checkout and recheck against the original order. An unreadable image yields UNKNOWN. Density and contrast warnings are advisory. |
| Logged incident | **Payment and log → Checkout QR incident**. Mask the fake key and review the remaining metadata. | The malformed memo and amount mismatch remain visible. Transfer the expected URI, verify it against the order and supply an independent screenshot. |
| Support ticket | **Checkout bug → Create redacted copy**. Select the affected line, confirm the amount externally and recheck the isolated link. | The duplicate survives masking. A corrected link can pass. Review the recipient and amount before encoding the unchanged URI. |
| Wallet import | Compare W5 with W1 in the duplicate-amount detail. | W5 blocks and W1 passes. Recorded imports apply only to the named build, platform and route. |
| Regression | Run the [generator and PNG checks](../OPERATIONS.md#ci-and-typescript) with an independent fixture. | A passing generator can still leave a stale image. Stop release on any nonzero exit. Network status and paid advice cannot approve release. |

## F1 · Preflight before publication

| Flow | Expected behavior |
|---|---|
| F1.1 | Detect supported secret patterns and create a redacted copy, including populated walletd `VK` assignments in config excerpts and supported ZGo session markers in text or ZIP-321 memos. Preserve the original and repeat the audit on the copy. |
| F1.2 | Flag addresses, transaction IDs, memo, invoice IDs and supported gateway request IDs in logs. Surface the transaction ID in a walletd scan and the address in a recognized BTCPay database detail for manual review. Flag transparent and Unified Addresses that occur in one record as possible co-disclosure. |
| F1.3 | Check ZIP-321 parameters, amounts, memos and network per recipient. Keep the intended recipient, amount and memo with the order or its owner. Offer versioned W5/W1 import evidence and a strict single-URI command for checkout CI. Unsupported scope yields UNKNOWN. |
| F1.4 | Check the address structure, network, and applicable TEX or NU8 restriction. Address validity cannot determine transaction inputs. |
| F1.5 | Ask for network-check consent. Show verified agreement, a proven conflict, or insufficient observations separately from the local result. Request transaction status only for an independently consented, manually entered transaction ID. |

The local verdict precedence is BLOCK, UNKNOWN, WARN, then PASS. A secret takes priority over an invalid URI. Redacting a secret does not fix a duplicate amount. Errors, size limits, and unsupported data must remain visible. [M00–M05](MATH-SPEC.md)

## F2 · Invoice and Recovery

**Recorded example.** Open **Payment and log → Critical Leak → Get an optional AI report → View example AI report**. The bundled [December 19 response](../evidence/forward/2026-12-19-ft02-browser.md#paid-browser-run--local-result) shows a past Testnet result. Opening it creates no order and incurs no new inference charge.

**Live order.** Follow the [paid Testnet setup](../OPERATIONS.md#paid-testnet-walkthrough).

1. Preview the exact codes and priorities, server-selected network, price, and session terms. Get explicit consent before sending codes.
2. Display the provider-issued invoice as a checked ZIP-321 URI and QR. Wait for an independently confirmed payment. Expired or disputed orders require the corresponding status and recovery path.
3. Retry the same provider request for a confirmed invoice. Keep local findings intact when AI fails. On Testnet, **Try backup model** can advance to the next [backup model](ARCHITECTURE.md#api-contracts) only after a verified full refund of an eligible failed attempt.
4. Show each finding’s assigned priority, impact, fix, and regression test. Show the payment network, amount, and provider usage cost. The user applies and verifies any advice.
5. Allow free repeat reading in the active session. Closing an order clears browser access. If a paid session is lost, direct the user to reconciliation before making another payment. [M06–M07](MATH-SPEC.md#m06) · [C16](capacity-tests.md) · [FT02](forward-tests.md#ft02)

## Sourced checkout incident walkthrough

| Synthetic Testnet example | Expected result |
|---|---|
| Seed and checkout error | Mask the mnemonic and fake viewing key. The duplicate amount remains on line 5. |
| Indexed payment and memo | Validate indexed recipients. Show the Sapling restriction after NU8 and no recorded imports for this exact request. Building and order comparison cover one recipient. |
| TEX withdrawal | Show a transparent P2PKH receiver and explain the funding constraint. |
| Unexpected walletd height | The pasted log stays local. **Check network** requires consent for a separate observation. |

[Two-minute walkthrough](USE-CASES.md#two-minute-checkout-incident-walkthrough) · [Sources](USEFULNESS-AND-CREATIVITY.md#checkout-incident-source-review--2026-12-19-utc)

### Incident triage

The three [synthetic incidents](../tests/fixtures/incidents.json) demonstrate
secret masking, residual memo exposure, two linked RPC lookups and a TEX
memo failure. The user can preview a reduced support download, filter wallet
evidence, inspect Express or Node.js repair snippets and explicitly compare
public servers online. The fastest verified response is informational.
The user controls wallet configuration. [Scoring](MATH-SPEC.md#incident-triage)
