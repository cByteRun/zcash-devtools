# Privacy and Security · 15%

| Boundary | Data received | Access and retention |
|---|---|---|
| Browser and Worker | Input, redacted copy, network selection, local findings | Kept within the tab. Reloading clears the working input. A copied or displayed QR includes the full payment URI. |
| Vercel network handler | IP and public network context. A manual txid only with separate consent. | Only the selected node receives a transaction lookup. HTTPS fallback receives public network context. |
| Invoice provider | Network, amount, invoice and payment observations | Provider handles allocation and may retain order and payment records. |
| Vercel report handler | Approved code/priority pairs and signed order-session cookie | Strict JSON, Origin, size, and session checks. Cookie is HttpOnly, Secure, SameSite=Strict, and limited to 12 hours. |
| Overpay | Fixed instruction, approved code/priority pairs, model, budget, and opaque idempotency key | Order and inference records are subject to provider terms. No original input, txid, or wallet secrets are sent. |

## Browser and network

F1.1–F1.4 work offline once loaded. Use C01 and G01–G30 to inspect requests, results, and redaction. Protect the original even after masking a copy. A supported-rule PASS leaves unknown formats and other privacy risks outside its guarantees. Co-occurrence of addresses does not identify an owner.

Network calls use fixed allowed targets. GET uses public context. POST accepts an explicit one-time consent and a separately entered txid. Do not forward it to fallbacks or use it as proof of invoice payment. Retain the original gRPC error and fallback source. [C13–C15](capacity-tests.md)

## Payment and inference

The server independently verifies provider invoice state and exclusive allocation. Accept one exact, confirmed output. Handle ambiguous records, expired sessions, and provider failures with reconciliation. A stable order key, model, prompt version, and budget preserve retry semantics across instances. Browser access removal clears the order cookie. Provider retention and on-chain records remain outside that control.

Validate request Origin and content type before provider calls. Keep keys out of the client build, URLs, and logs. Validate the exact output schema and render advice as text. Code and priority must match the paid request. Reject invalid or unsafe responses. An unavailable provider leaves the local verdict available. [C16](capacity-tests.md)

## Residual risks and release evidence

Codes can reveal an error type. URLs and QR codes can expose payment details to observers. Providers may observe IPs, retain order records, or return incomplete payment snapshots. Session loss can require operator reconciliation, and users should check wallet history before another payment. A compromised runtime or wallet is outside the guarantees of local scanning.

Use isolated Preview credentials, verify build boundaries and logs, validate provider allocation across instances, and run FT02 before exposing paid operations to judges. Testnet evidence is distinct from Mainnet readiness. [Traceability](TRACEABILITY.md) · [Forward tests](forward-tests.md) · [Browser use cases](USE-CASES.md)
