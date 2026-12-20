# Functionality · 30% and Use of Zcash · 25%

| Feature | Input and user action | Observable outcome |
|---|---|---|
| F1 · Preflight | Paste a log, address, or payment URI and choose a diagnostic network. | The browser shows a deterministic status, one reason, and one next action. Optional network observations have a separate result. |
| F2 · AI Incident Report | Review the selected codes, consent, and pay the server-issued invoice. | After verified payment, receive prioritized consequences, fixes, regression checks, and inference cost. Reopen the report in the active session. |

## Checkout release workflow

The checkout integrator decides whether the application emits a passing ZIP-321 link for a synthetic order. A support artifact can trigger the investigation. The browser leads with the first fix, then shows the recorded wallet import pair and a local release command under the duplicate-amount finding. The current release check verifies the emitted link on the selected network. The optional local order comparison checks exact recipient, amount and memo against a separate passing reference URI. Checkout fields such as order identifiers and payment labels are reviewable disclosures in logs. [F1.3 decisions and acceptance](TRACEABILITY.md#checkout-release-decision-trace) · [Category VI scope](USEFULNESS-AND-CREATIVITY.md#category-vi-scope-decision--checkout-release-checks)

| Step | User action | Current completion condition |
|---|---|---|
| Inspect support artifact | Check locally, create a redacted copy if needed, and recheck. | A remaining payment defect stays visible. The original stays local. |
| Correct payment request | Select the affected line and confirm the intended amount against the order. Recheck the corrected link. | The local result describes supported checks. A passing QR encodes the reviewed URI unchanged. |
| Inspect wallet evidence | Open duplicate-amount details and compare W5 and W1 for each recorded build and entry path. | The displayed outcome is scoped to form import. |
| Block recurrence | Copy the public regression control, then run the strict single-URI check on a successful generator's output. | W5 returns exit 1, W1 returns exit 0. For the producer, any nonzero exit fails the check. |
| Investigate additional findings | Optionally check an endpoint or request paid guidance. | F1.5 has its own status. F2 uses consented codes and verified payment. Neither supplies release approval. |

## F1 · Preflight before publication

| Flow | Expected behavior |
|---|---|
| F1.1 | Detect supported secret patterns and create a redacted copy, including populated walletd `VK` assignments in config excerpts and supported ZGo session markers in text or ZIP-321 memos. Preserve the original and repeat the audit on the copy. |
| F1.2 | Flag addresses, transaction IDs, memo, invoice IDs and supported gateway request IDs in logs. Surface the transaction ID in a walletd scan and the address in a recognized BTCPay database detail for manual review. Flag transparent and Unified Addresses that occur in one record as possible co-disclosure. |
| F1.3 | Check ZIP-321 parameters, sums, memo, and network. Keep the intended recipient, amount and memo with the order or its owner. Offer versioned W5/W1 import evidence and a strict single-URI command for checkout CI. Unsupported scope yields UNKNOWN. |
| F1.4 | Check the address structure, network, and applicable TEX or NU8 restriction. Address validity cannot determine transaction inputs. |
| F1.5 | Ask for network-check consent. Show verified agreement, a proven conflict, or insufficient observations separately from the local result. Request transaction status only for an independently consented, manually entered transaction ID. |

The local verdict precedence is BLOCK, UNKNOWN, WARN, then PASS. A secret takes priority over an invalid URI. Redacting a secret does not fix a duplicate amount. Errors, size limits, and unsupported data must remain visible. [M00–M05](MATH-SPEC.md)

## F2 · Invoice and Recovery

1. Preview the exact codes and priorities, server-selected network, price, and session terms. Get explicit consent before sending codes.
2. Display the provider-issued invoice as a checked ZIP-321 URI and QR. Wait for an independently confirmed payment. Expired or disputed orders require the corresponding status and recovery path.
3. Generate once per confirmed invoice under the provider’s idempotency contract. Keep local findings intact when AI fails. A retry must safely reuse the same order.
4. Show each finding’s assigned priority, impact, fix, and regression test. Show the payment network, amount, and provider usage cost. The user applies and verifies any advice.
5. Allow free repeat reading in the active session. Closing an order clears browser access. If a paid session is lost, direct the user to reconciliation before making another payment. [M06–M07](MATH-SPEC.md#m06) · [C16](capacity-tests.md) · [FT02](forward-tests.md#ft02)

### Checkout QR release workflow

Open **Verify checkout QR** and select **Stale QR after order change**.
The initial result blocks for Order B. Select **Replay from Order A** to
see PASS, then **Switch to Order B**. The order changes to 0.22 TAZ while the
QR keeps 0.15 TAZ and the previous memo. Each selection rechecks automatically. Inspect the
field diff and 0.07 TAZ potential underpayment. Review the expected recipient
and amount, generate a replacement, and recheck before downloading its PNG.
For a separate checkout, provide a cropped screenshot and an independent
Testnet order URI. A matching payload can carry an advisory pixel-density or
contrast warning. Missing raster evidence yields UNKNOWN.

Select **Checkout QR incident** in **Payment and log** for a structured
synthetic checkout log. The redacted working copy preserves malformed memo
and amount drift. Transfer the expected URI to the QR form and verify it
against the original order before adding a screenshot. Download the working
copy only after reviewing its residual metadata.

## Sourced checkout incident walkthrough

The **Seed and checkout error** preset exercises local masking before an amount
repair. The **Indexed payment and memo** preset shows the current unsupported
scope and import evidence needed for each wallet. The empty editor can build a
single-recipient URI, which takes the same validation path as pasted input.
The **TEX withdrawal** preset opens receiver details and a transparent funding
warning. **Unexpected walletd height** is a static log example. **Check network**
requests an independent server result after consent. **Overpay AI analysis**
previews approved codes and priorities before enabling the purchase action.
[Walkthrough and acceptance](USE-CASES.md#two-minute-checkout-incident-walkthrough)

### Incident triage

The three [synthetic incidents](../tests/fixtures/incidents.json) demonstrate
secret masking, residual memo exposure, two linked RPC lookups and a TEX
memo failure. The user can preview a reduced support download, filter wallet
evidence, inspect Express or Node.js repair snippets and explicitly compare
public servers online. The fastest verified response is informational.
The user controls wallet configuration. [Scoring](MATH-SPEC.md#incident-triage)
