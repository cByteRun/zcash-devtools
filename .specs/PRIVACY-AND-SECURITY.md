# Privacy and Security · 15%

| Boundary | Data received | Access and retention |
|---|---|---|
| Browser and Worker | Input, screenshot, decoded fields, redacted copy, network selection, local findings | Kept within the tab. Reloading clears the working input. A copied or displayed QR includes the full payment URI. |
| [Network handler](../api/network.ts) | IP and public network context. A manual txid only with separate consent. | Only the selected node receives a transaction lookup. HTTPS fallback receives public network context. |
| Invoice provider | Network, amount, invoice and payment observations | Provider handles allocation and may retain order and payment records. |
| [Report handler](../api/ai-report.ts) | Approved code/priority pairs and signed order-session cookie | Strict JSON, Origin, size, and session checks. Cookie is HttpOnly, Secure, SameSite=Strict, and limited to 12 hours before attaching a verified provider order and 30 days after attachment, both measured from invoice issue. |
| Overpay | Fixed instruction, approved code/priority pairs, model, budget, and opaque idempotency key | Order and inference records are subject to provider terms. No original input, txid, or wallet secrets are sent. |

The [Docker demonstration](../OPERATIONS.md#docker-testnet-walkthrough) stores the Testnet receiver, private keys, gateway credentials and initialization log in a named volume. Stopping the container preserves that state. Anyone with access to that volume can read sensitive files. The standalone HTML needs no wallet or server.

## Browser and network

F1.1–F1.4 work offline once loaded. Use C01 and G01–G30 to inspect requests, results, and redaction. Protect the original even after masking a copy. A supported-rule PASS leaves unknown formats and other privacy risks outside its guarantees. Co-occurrence of addresses does not identify an owner.

Network calls use fixed allowed targets. GET uses public context. POST accepts an explicit one-time consent and a separately entered txid. Do not forward it to fallbacks or use it as proof of invoice payment. Retain the original gRPC error and fallback source. [C13–C15](capacity-tests.md)

## Payment and inference

The server independently verifies provider invoice state and exclusive allocation. Accept one exact, confirmed output. Handle ambiguous records, expired sessions, and provider failures with reconciliation. A stable order key, model, prompt version, and budget preserve retry semantics across instances. Browser access removal clears the order cookie. Provider retention and on-chain records remain outside that control.

On Testnet, **Try backup model** can send the same approved findings to Overpay for up to two additional attempts. Each requires a verified full refund and zero captured and settled charges for the preceding eligible failure. [Conditions and costs](MATH-SPEC.md#m07)
The original report consent covers the same inference service and findings.
Provider records follow the same retention and browser access removal rules.
Server diagnostics record status codes and failure stages without raw payloads.

Validate request Origin and content type before provider calls. Keep keys out of the client build, URLs, and logs. Validate the exact output schema and render advice as text. Code and priority must match the paid request. Reject invalid or unsafe responses. An unavailable provider leaves the local verdict available. [C16](capacity-tests.md)

## Residual risks and release evidence

Codes can reveal an error type. URLs and QR codes can expose payment details to observers. Providers may observe IPs, retain order records, or return incomplete payment snapshots. Session loss can require operator reconciliation, and users should check wallet history before another payment. A compromised runtime or wallet is outside the guarantees of local scanning.

Use isolated Preview credentials, verify build boundaries and logs, validate provider allocation across instances, and run FT02 before exposing paid operations to judges. Testnet evidence is distinct from Mainnet readiness. [Traceability](TRACEABILITY.md) · [Forward tests](forward-tests.md) · [Browser use cases](USE-CASES.md)

## Checkout release artifacts

The browser shows bundled public W5/W1 evidence. Running the examples evaluates fixed public URIs locally and keeps the outcomes in transient component state, which clears with the active finding. The strict CLI receives the generator output on local stdin and emits a compact result without the source. Use synthetic orders in CI. If the integrator saves a local output file, the integrator controls retention and can verify deletion by checking the file and any attached job artifacts. The optional order comparator reads an independently prepared local reference URI. Output contains mismatched field names. The study stores synthetic support artifacts and order links in a facilitator-selected local directory and publishes coded outcomes only. Delete temporary files after scoring and verify their absence from the directory, CI artifacts and published rows. F1.5 and F2 retain their own consent boundaries. [Runtime flow](ARCHITECTURE.md#runtime-data-flows) · [Checkout release decision trace](TRACEABILITY.md#checkout-release-decision-trace)

Contextual support-ticket warnings report a fixed category and the first matching
line. Transaction IDs, IPs, heights, timestamps and amounts remain in the local
copy for review. The rule uses visible named fields and does not infer links
between records. The local check adds no recipient or retention. The existing
paid-report consent preview continues to use the shared LOG_METADATA code.

### Public-format support fixtures

The app bundles synthetic replacements for a reported ZGo session memo and
walletd identifiers. The BTCPay database fixture uses a public Testnet address.
Original source values are absent from the fixtures. The ZGo rule masks a
supported session marker conservatively because the maintainer describes a
persistent login after activation. It does not check a session's activation.
Address and transaction findings expose only their category and line in the
tab. The developer reviews the editable copy before sharing.
[Provenance and boundaries](USEFULNESS-AND-CREATIVITY.md#public-checkout-and-support-artifacts--december-19-2026-utc)

### Checkout QR screenshot

The browser decodes a local screenshot or the synthetic checkout image in
memory. The expected URI and decoded payload stay in the browser. The
screenshot CLI keeps inputs on the local runner and emits a verdict, reason,
and mismatched field names. The sample CI uses synthetic Testnet orders and
does not publish the screenshot. Test runners can retain debug traces or
screenshots according to their own configuration.

The checkout presets and builder remain browser-local. Named RPC address and
timestamp fields receive a same-record review warning. They are retained in the
copy for manual review. Clearing the editor removes the active input and its
recoverable copy from the app state. Any downloaded copy is managed outside
the app. The source links open only through an explicit navigation. The
network and report flows continue to use their separate consent controls.

### Incident correlation and export review

IP, transaction ID, height and timestamp enter the local worker only through
user-supplied text or synthetic fixtures. The worker discards its per-client
map when it finishes. The UI receives line numbers, method order and a time
difference alongside the local working copy. Shared addresses and proxy
logs can link unrelated requests. No identity or ownership is inferred.
The download is opt-in. It preserves line numbers, fixed event tokens and
mask categories. Repeated IP aliases can reveal co-occurrence inside a file.
The browser revokes the blob URL after download. Clear the input to remove
the preview, delete the downloaded file separately and verify its absence
in the downloads directory. No application-side export history is stored.

Compare public servers sends two GET requests with the network and fixed IDs.
The API host sees the browser network connection. Targets see the API host.
Operator and provider access-log retention and deletion remain outside the
app's control. Transaction lookup requires its own manual entry and consent.
The paid report receives the existing approved codes and priorities only.

### Checkout image and log handoff

Checkout images, decoded terms and expected URI are processed in browser
memory. The explicit handoff changes the local form and carries only the
expected URI. The CLI writes finding codes, field names and image measurements
to its process output. No consent for a remote request applies to this flow.
Use **Clear checkout check** and clear the log editor to remove the active
local inputs, or reload to discard the session. Confirm that both inputs and
results are empty. Downloads are deliberate actions. Delete any exported PNG
or redacted working log from the download destination and any copies attached
to tickets. A working log may still include order metadata.
