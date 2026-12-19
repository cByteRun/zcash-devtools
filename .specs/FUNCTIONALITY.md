# Functionality · 30% and Use of Zcash · 25%

| Feature | Input and user action | Observable outcome |
|---|---|---|
| F1 · Preflight | Paste a log, address, or payment URI and choose a diagnostic network. | The browser shows a deterministic status, one reason, and one next action. Optional network observations have a separate result. |
| F2 · AI Incident Report | Review the selected codes, consent, and pay the server-issued invoice. | After verified payment, receive prioritized consequences, fixes, regression checks, and inference cost. Reopen the report in the active session. |

## F1 · Preflight before publication

| Flow | Expected behavior |
|---|---|
| F1.1 | Detect supported secret patterns and create a redacted copy. Preserve the original and repeat the audit on the copy. |
| F1.2 | Flag addresses, transaction IDs, memo, and other supported metadata in logs. Flag transparent and Unified Addresses that occur in one record as possible co-disclosure. |
| F1.3 | Check ZIP-321 parameters, sums, memo, and network. Keep amount and recipient decisions with the user. Unsupported scope yields UNKNOWN. |
| F1.4 | Check the address structure, network, and applicable TEX or NU8 restriction. Address validity cannot determine transaction inputs. |
| F1.5 | Ask for network-check consent. Show verified agreement, a proven conflict, or insufficient observations separately from the local result. Request transaction status only for an independently consented, manually entered transaction ID. |

The local verdict precedence is BLOCK, UNKNOWN, WARN, then PASS. A secret takes priority over an invalid URI. Redacting a secret does not fix a duplicate amount. Errors, size limits, and unsupported data must remain visible. [M00–M05](MATH-SPEC.md)

## F2 · Invoice and Recovery

1. Preview the exact codes and priorities, server-selected network, price, and session terms. Get explicit consent before sending codes.
2. Display the provider-issued invoice as a checked ZIP-321 URI and QR. Wait for an independently confirmed payment. Expired or disputed orders require the corresponding status and recovery path.
3. Generate once per confirmed invoice under the provider’s idempotency contract. Keep local findings intact when AI fails. A retry must safely reuse the same order.
4. Show each finding’s assigned priority, impact, fix, and regression test. Show the payment network, amount, and provider usage cost. The user applies and verifies any advice.
5. Allow free repeat reading in the active session. Closing an order clears browser access. If a paid session is lost, direct the user to reconciliation before making another payment. [M06–M07](MATH-SPEC.md#m06) · [C16](capacity-tests.md) · [FT02](forward-tests.md#ft02)
