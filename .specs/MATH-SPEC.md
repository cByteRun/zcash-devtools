# MATH SPEC · ZecShield Guard Rules v1

Timing, lag, and freshness thresholds are project parameters. Formats are defined by the linked ZIPs. [Traceability](TRACEABILITY.md) · [Historical Worker measurements at 57b5002](../evidence/verification/57b5002-worker.json)

## M00

Aggregate local F1.1–F1.4 in the order BLOCK → UNKNOWN → WARN → PASS. Include all reasons. Within a status, prioritize by rule, then source position. Secret exposure precedes a URI error. Keep distinct payment findings by code, line, and reason. Repeated metadata findings retain their first position. M06 receives unique codes. Input edits invalidate stale results by run ID. Blank input does not start a scan. Reject UTF-8 input larger than 262,144 bytes. Unrecognized input or Worker failure yields UNKNOWN. M05 is separate and never overrides the local verdict. The protected preview shows up to 100 lines. Let N be the number of input lines. The scan considers all N within the byte limit, including when N exceeds the preview. Line numbers in findings refer to the entire input.

For 100 runs at a given input size, p95 is the 95th element of the sorted one-based series. Target ≤ 3,000 ms from click to rendered result. Keep failures in the evidence and measure RPC, payment, and inference separately.

## M01

**F1.1 · I01.** Scan logs, JSON text, and environment fragments locally for supported spending and viewing key formats, WIF, and seed or mnemonic fields. Use synthetic test inputs. A recognized sensitive pattern or populated secret field yields BLOCK / SECRET_PATTERN. For optional entropy analysis, H = −Σ pᵢ log₂ pᵢ, where pᵢ is the relative count of each observed byte. Empty input has H = 0. AAAA and ABAB yield 0 and 1 bit per byte. Entropy alone does not trigger BLOCK.

Recognize the uppercase walletd Compose alias `VK` only at the start of a line after optional indentation and an optional `export` or YAML list marker. Require a same-line assignment with `:` or `=` and a populated scalar. Use the regular secret-field redaction rules for its value. Inline mentions, lowercase names, and empty assignments do not trigger this alias.

Scan supported decoded memo text up to 512 bytes. Redact the whole encoded field if it contains a secret. Merge overlapping source spans and substitute `[REDACTED_ZEC_KEY]` from left to right in a copy. For complete quoted fields, replace the raw value span between delimiters, including any escaped characters. Check the remaining copy for recognized patterns revealed by one decoding pass. A compound, incomplete, or ambiguously encoded secret can require masking the whole input. A secret-bearing memo remains invalid until the user removes or replaces its redacted value. Redaction is idempotent. Unknown formats and nested or binary encodings may evade detection.

Recognize a case-insensitive `ZGO::` marker with a word boundary, followed immediately by a 36-character hexadecimal UUID in 8-4-4-4-12 form. Accept literal or percent-encoded colons and require end of input, whitespace, supported delimiters or an encoded space after the UUID. Mask the UUID span in direct text and the entire field in a supported ZIP-321 memo. Retain the existing BLOCK / SECRET_PATTERN code. Bare UUIDs and incomplete markers do not qualify. This is a conservative publication rule for a reported login format. It does not establish session validity.

## M02

**F1.2 · I02.** Build sets T and U of transparent and Unified Addresses per record. If both are nonempty, add WARN / ADDRESS_COEXPOSURE. Keep records separate. Address, txid, nonempty memo, or sensitive URL parameters in a log can yield WARN / LOG_METADATA. Named order ID, order reference and invoice ID fields, and nonempty ZIP-321 labels, yield a review finding with the line and category. Values stay out of the finding. A standalone address is outside this metadata rule. Co-occurrence establishes possible disclosure only.

Order and invoice names allow an underscore, hyphen, or no separator between words, including JSON `invoiceId`. A populated `fly-request-id` is a separate gateway-correlation category. Keep the first finding per category and omit the values from findings. A logged HTTP 504 is historical context. M05 requires its own observation.

Recognize a walletd `Scan tx id:` value of exactly 64 hexadecimal digits as transaction metadata. Recognize a PostgreSQL `DETAIL: Key ("Address", "PaymentMethodId")=(…)` duplicate detail ending in `already exists` for `ZEC-CHAIN` or `BTC-CHAIN`. Require a locally recognized address or, for BTC-CHAIN, a 40-hex address-derived key. This yields WARN / LOG_METADATA with the first affected line and a constant invoice database category. These checks report visible fields without estimating linkage, allocation failures or settlement.

## M03

The rendered checkout gate decodes a QR from local pixels and checks a strict
single-recipient Testnet URI with a positive amount against an independent
order. Its tuple contains the validated Zcash scheme, decoded network,
recipient (case-normalized for Bech32 formats, exact for Base58), integer
zatoshis, decoded memo bytes, and percent-decoded label and message. Parameter
ordering is immaterial. Absence is distinct from an empty field. A supplied
checkout memo must contain 1–512 bytes. An empty ZIP-321 memo is valid in
generic preflight and yields EMPTY_CHECKOUT_MEMO in the checkout gate. A literal
plus in a label or message stays a plus. Unknown optional parameters are
outside the comparison. Any differing field or invalid observed checkout
blocks. Unreadable images and unavailable references yield UNKNOWN when the
observed checkout is otherwise valid. The raster check accepts up to 8 MiB and
16,777,216 pixels. The browser accepts PNG/JPEG and the CLI accepts PNG. After the user reviews
the recipient and amount, replacement generation encodes the validated
reference URI. Download requires PASS on a fresh decode of that image.

Parse decimal digits as integer zatoshis without floating-point rounding.
The displayed delta is observed minus expected in zatoshis. Its magnitude
is potential underpayment or overpayment per order. Both amounts must be
available. No payment or estimated loss enters this calculation. In diagnostic
mode M03 can retain validated non-memo fields alongside a rejected memo to
show amount and recipient drift. Those partial fields cannot establish PASS.

For decoded QR version V, the module count is 4V + 17. Divide the shortest
decoded symbol edge in image pixels by that count. Sample each of the three
finder centers and the adjacent light ring two modules toward the next
finder. Compute luminance as 0.2126R + 0.7152G + 0.0722B. For each pair use
Weber contrast (L_high − L_low) / L_high (0 if both luminances are 0), and
report the median. Warn when module size is below 3 px or available contrast
is below 0.6. These are project heuristics for one raster. Physical-size,
camera, lighting, error-correction and checkout rendering tests require
separate observations. An unreadable image has no quality estimate.
[DENSO WAVE module guidance](https://www.qrcode.com/en/howto/cell.html)

Browser timing covers file decode, pixel extraction and local comparison
after the check action. Paired triage time savings require a measured manual
baseline using the same tasks. Preserve separate raw durations and compare
median paired differences.

The automated Testnet invocation allows 30 seconds for the generator and bounds captured stdout to the existing 256 KiB limit, with one extra byte to detect overflow. A producer error or nonzero exit yields UNKNOWN and exit 2. A successful producer is subject to the same strict single-URI and reference checks below.

**F1.3 · I03.** Treat a case-insensitive literal `undefined` recipient as missing and yield BLOCK / INVALID_URI before validating a following memo for that recipient. Preserve parameter pairs for duplicate detection. Validate the scheme, escaping, indices, and addresses. An index with parameters but without a recipient, duplicate amount for one index, unknown required `req-*`, or `req-asset` and `amount` for one index yields BLOCK / INVALID_URI. Unknown optional fields are allowed. Validate every indexed recipient on the selected network. Unsupported assets yield UNKNOWN / UNSUPPORTED_SCOPE. The order comparator accepts a single unindexed recipient.

- For a supplied amount, require integer digits and an optional fraction of one to eight digits. Zatoshis = BigInt(integer) × 100,000,000 + BigInt(fraction right-padded to eight digits). The maximum is 2,100,000,000,000,000 zatoshis. An omitted amount is distinct from zero. Example: 0.0005 is 50,000, while 0.123456789 is invalid.
- Memo requires unpadded base64url, at most 512 decoded bytes, and a compatible recipient at the same index. Failure yields BLOCK / INVALID_MEMO, including a transparent recipient in an otherwise unsupported multi-recipient request.
- Run M04 on the recipient. Keep unsupported and damaged encodings distinct. Show the recipient and exact entered amount, or an unspecified amount, before creating the local QR. Encode the unchanged payment URI. [ZIP-321](https://zips.z.cash/zip-0321)

The W5 browser example evaluates two public URIs on Testnet through M00. The duplicate case expects BLOCK with INVALID_URI. The single-amount case expects PASS with zero findings. M03 thresholds and the active verdict are independent of this demonstration.

With `--require-uri`, the stdin CLI first trims the UTF-8 document and requires one nonempty `zcash:` URI without internal whitespace. A shape failure yields exit 2 and UNKNOWN / EXPECTED_URI. The existing 256 KiB limit and invalid UTF-8 input path still apply. After the shape check, M03 and the existing local secret checks determine the verdict. Combined with `--strict`, only PASS yields exit 0.

### Release compatibility evidence

For the duplicate-amount support export, generate the public reproducer from the fixed W5 fixture. Its input is the finding category only. Preserve the public recipient and both amounts. The adjacent W5/W1 regression script uses the same public Testnet cases. Neither download includes values from the working copy.

For the public W5 duplicate, W1 is the single-amount control. It preserves the public recipient and the intended 50,000 zatoshis. In the browser, display the two observed import outcomes for each pinned wallet and entry path. The static evidence contributes no finding to M00 and provides no verdict on the checked input.

For optional `--expect-uri=order.uri`, freeze the reference URI independently of the generator. Derive the expected tuple E from the reference, which must also pass supported rules on the selected network. For a supported single URI with a passing strict verdict, extract A = (recipient text, amount in integer zatoshis, decoded memo bytes) with M03 and M04. Distinguish absent amount from 0 and absent memo from an empty decoded memo. Require exact equality in each field. Normalize Bech32 case and preserve Base58 case. Include the network and percent-decoded label and message. Preserve recipient identity and distinguish absent from empty text. A mismatch yields BLOCK, exit 1 and the mismatched field names. A passing producer with an unreadable, malformed or unsupported reference yields UNKNOWN / EXPECTED_ORDER and exit 2. A match yields PASS and exit 0. Both inputs are limited to 256 KiB of UTF-8 and both tuples stay local. The order option requires strict single-URI mode.

The browser runs the same tuple comparison after a passing local payment request. It displays only the differing field names in the comparison verdict. If the developer supplies a reference, only a successful comparison enables the QR and copy actions. Editing either input invalidates the comparison. M05 transaction inclusion does not change the M03 result.

For the next evidence expansion, key each observation by fixture ID, wallet build, platform, network, entry path, and stage. At import, compare the observed tuple with the independently frozen tuple (recipient, integer zatoshis, decoded memo bytes), preserving absent fields. A required route matches only if all fields match and the wallet presents the expected import state. A rejection or fully observed field mismatch is a failure. An absent or ambiguous observation is UNKNOWN. Aggregate required routes by failing on any known failure, yielding UNKNOWN when a required row is missing or ambiguous, and passing only when all required rows match. Keep public negative-fixture behavior and strict CLI expectations separate. A wallet can accept an invalid negative fixture while the producer check correctly rejects it. Keep signing, broadcast and chain confirmation separate stages, and report import scope on any import result. This expanded route aggregation is planned.

## M04

**F1.4 · I04.** Prefixes select a decoder. Verify the network independently. A mismatch yields BLOCK / WRONG_NETWORK.

| Format | Rule |
|---|---|
| TEX | Verify Bech32m, HRP `tex` or `textest`, bit conversion, and 20 payload bytes. Invalid encoding yields INVALID_BECH32M. Valid TEX yields WARN / TRANSPARENT_INPUTS_REQUIRED because the funding inputs are unknown. [ZIP-320](https://zips.z.cash/zip-0320) |
| Transparent | Verify Base58Check and the network-specific type. |
| Sapling | Verify Bech32 and network. At or after NU8, a direct Sapling recipient yields WARN / NU8_SAPLING_DEPRECATED. Show uncertainty when the epoch is unknown. |
| Unified Address | Apply the supported ZIP-316 decoder. A prefix alone cannot determine the payment pool. Valid formats outside coverage yield UNKNOWN. [ZIP-316](https://zips.z.cash/zip-0316) |

After activation, Σ Sapling spends − Σ Sapling outputs ≥ 0. An address or URI supplies neither total. Offline checks use a configured epoch profile. [ZIP-219](https://zips.z.cash/zip-0219)

## M05

**F1.5 · I05.** ZIP-280 was Draft in the December 19, 2026 snapshot. Pin the profile revision and compare with network implementation before release. The NU7 branch is `77190ad9` from Mainnet 3,543,405 and Testnet 4,465,026 to NU8. Earlier heights are outside the configured profile. [Network profile](../config/networks.json) · [ZIP-259](https://zips.z.cash/zip-0259) · [ZIP-280](https://zips.z.cash/zip-0280)

| Network | chainName | First NU8 height | NU8 branch ID |
|---|---|---:|---|
| Mainnet | main | 3,685,000 | 42e13092 |
| Testnet | test | 4,726,000 | 42e13092 |

1. Fetch GetLightdInfo and GetLatestBlock from the target and two references run by independent operators. Each RPC has a 3,000 ms deadline. Repeat the concurrent target or reference read once when both calls return different heights. Use a positive matching height from a single read pair. RPC_TIMEOUT and RPC_ERROR produce UNKNOWN. Reject missing or contradictory observations as INSUFFICIENT_DATA.
2. A proven target-network mismatch yields BLOCK. Heights must be positive integers. Reference age over 60 s, wrong reference network, lack of independent operators, or absolute reference spread over two blocks yields UNKNOWN. Query GetBlock at the minimum height across the target and both references. Disagreeing reference hashes yield UNKNOWN. A target hash that differs from two agreeing references yields BLOCK / HASH_MISMATCH.
3. Normalize branch IDs to eight hexadecimal digits without `0x`. Compare at the height applicable to the node’s reported field. Unknown activation semantics or an unconfigured profile yield UNKNOWN. A proven branch mismatch yields BLOCK / BRANCH_MISMATCH.
4. Lag = minimum reference height − target height. Lag over 10 blocks yields WARN / LAGGING. A target more than two blocks ahead of both references yields UNKNOWN. PASS requires every other check to complete. With references at 100 and 102, the lag threshold accepts height 90 and warns at 89.

An HTTPS fallback supplies only a labeled observation. Keep transport, source, observation time, and original gRPC failure. A fallback height cannot replace the target height in the full check.

POST accepts an independently consented, manually entered 64-hex-character transaction ID. Validate it before sending 32 bytes in the protocol wire order to the selected node. For GetTransaction, height 0 means MEMPOOL, 2⁶⁴ − 1 means OFF_CHAIN, and a positive ordinary height within the observed tip means MINED. Empty, conflicting, or unavailable responses yield UNKNOWN. Treat this as one node’s observation. Keep it out of M00, F2, and payment verification. [GetTransaction](https://github.com/zcash/lightwallet-protocol/blob/main/walletrpc/service.proto)

## M06

An invalid, expired or unverifiable receipt returns REVIEW with `session_invalid`. A verified receipt for a different configured network returns REVIEW with `session_network`. Both stop invoice creation and preserve the existing browser receipt.

**F2.1 · I06–I07.** The server selects the payment network independently of the diagnostic network. Price is 0.0005 TAZ or ZEC, equal to 50,000 zatoshis. Each invoice has a unique recipient. Display the QR only when its URI agrees with the approved network, recipient, and amount.

The provider must establish one exclusive, active output for the exact amount, attributed to the invoice network and recipient, first included before expiry, with at least k confirmations. With inclusion height b and active tip h ≥ b, confirmations = h − b + 1. k is a positive provider setting. Handle overpayment, multiple partial outputs, and conflicting or reorg observations through REVIEW. Underpayment never authorizes inference.

Send unique allowed code/priority pairs with a fixed instruction. BLOCK maps to P0, WARN to P1, UNKNOWN to P2. Pass outcomes, input, positions, hashes, payment data, and client identifiers are excluded. The response must reproduce each code and priority and contain impact, fix, and regression test.

An observation with more than one output for the matched invoice returns `multiple_outputs`, including when each output equals 50,000 zatoshis. An explicit status check after report review can resume an eligible invoice using the original invoice and idempotency key.

The signed invoice session binds network, invoice, codes, prompt version, model, and budget. Its lifetime is 12 hours from issue before a provider order is attached and 30 days from issue once a verified payment has an attached provider order. Reading does not extend either deadline. For every retry use the same Overpay account, request body, and stable opaque idempotency key. An English receipt is version 2. Legacy version 1 retains its original prompt for safe recovery. HTTP 409 waits. HTTP 422, expiry, or unresolved outcomes require REVIEW. Reading an existing order does not create a new inference purchase. Testnet backup attempts use separate stable keys for GPT-5 mini and Gemini Flash. Each step requires a fully refunded upstream rejection with zero settled and captured amount, so prior charges add zero to the final cost. [Overpay Orders](https://overpay.com/docs/reference/orders)

## M07

On Testnet, at most two operator-funded backup attempts are eligible. After each matching `upstream_unavailable` rejection, require a full refund, zero captured and settled cents, and refunded and authorized cents equal to the signed budget. The sequence advances to GPT-5 mini and then Gemini Flash. Starting on GPT-5 mini leaves only Gemini Flash. Starting on Gemini Flash leaves no backup. Each fully refunded attempt contributes zero to the total. Record the final observed cost. [Selection](../api/ai-report.ts) · [Refund validation](../lib/overpay.ts)

**F2.1 · I08.** Record final decimal USD usage cost per attempt. C = total final cost across attempts, including charged errors. Unknown cost leaves the total incomplete. When a delivered order reports valid usage and its advice fails validation, preserve the reported cost in REVIEW with the same order and without advice. Reconcile provider errors and refunds against the provider ledger. Reserves and startup credits are excluded. For verified Mainnet revenue, R = received ZEC × USD/ZEC rate at confirmation. Proceeds after inference are R − C. Margin is 100 × (R − C) / R if R > 0 and all values are known. TAZ and simulations have no revenue. A synthetic $0.10 receipt and $0.015 + $0.005 in costs yield $0.08 and 80%. [Overpay Inference](https://overpay.com/docs/services/inference)

M02 recognizes a 64-hex TXID on a `CommitTransaction:` record or in a
`txid` field. It also recognizes named client IP, remote address, block range
and start/end height fields with an address-like value prefix, and named
payment amount/time fields with a digit-leading value. These are heuristics
for review. Each warning category retains its first line and emits fixed text.

The checkout study measures a separate absolute amount error in zatoshis
as |submitted − intended| when a single valid decimal parses. Otherwise the
measurement is unknown. The exposure count is the number of five fixture
classes with remaining values. These measures do not change M02 or M03 verdicts.

## Checkout incident rule refinements

- **M01** adds the ZIP-316 Revision 0 UFVK markers `uview1` and `uviewtest1`, case-insensitive, followed by at least four alphanumeric characters. A match is a sensitive pattern. Cryptographic validity is outside this rule.
- **M02** adds one review category for a single line containing a recognized lightwalletd method (`GetBlockRange` or `GetLatestBlock`), a named address field (`client_ip`, `remote_addr`, `x-forwarded-for`, or `x-real-ip`), and an ISO-style timestamp prefix through seconds. No time windows or joins across records are evaluated.
- **M03** checks a composed single-recipient URI through the same validator. The builder percent-encodes the label and encodes UTF-8 memo bytes as unpadded Base64URL. M03 still applies the 512-byte decoded limit and recipient constraints.
- **M04** exposes validated receiver type names. UA typecodes 0, 1, 2 and 3 map to transparent P2PKH, transparent P2SH, Sapling and Orchard. Standalone TEX reports the underlying transparent P2PKH receiver and retains the transparent-funding warning.

## Incident triage

**M01.** In addition to populated secret fields, redact xprv/tprv tokens
with at least 29 alphanumeric characters after the prefix. For an ASCII
token of length >32 separated by horizontal whitespace from seed, mnemonic,
ufvk or spending_key, require Shannon entropy H > 4.2 bits per character.
The existing named-field and prefix rules retain short and malformed
secrets for masking. A plain 64-digit hex txid has at most 4 bits per
character. For supported key markers up to 4096 characters check Bech32
or Bech32m and the expected HRP. Checksum evidence describes encoding only.

**M02.** PLS = min(100, 100K + 45P + 30M + 25C). Each indicator is binary
across the input. K denotes one or more recognized sensitive spans. P
requires an explicit source_pool or from_pool of Orchard or Sapling and a
decoded transparent or TEX destination on the same line. M detects a
supported email, international phone pattern or labeled personal field in
a plaintext or Base64URL memo. C requires two timestamped records with a
matching normalized client IP, GetTransaction with a 64-hex ID and GetTreeState
with a numeric height. Sort by event time and retain the first pair with
0 ≤ Δt < 5000 ms. The 25-point weight is a product choice. Capping and
deduplication prevent longer logs from inflating the same signal. The
heuristic estimates review priority. M00 still computes the verdict from
findings. Neither ownership nor a completed transfer follows from this score.

**M03/M04.** A TEX recipient can produce a funding warning alongside an
invalid memo. Encoding alone cannot make a transparent recipient accept
a memo. Only exact W1/W5 Testnet fixtures receive recorded import results.

**M05.** Compare the elapsed milliseconds for GetLightdInfo and GetLatestBlock
run together for each allowed target, including a retry when needed. Display the reported height, branch and timing even if reference verification is incomplete. Rank only complete passing M05 results
with valid timing and height. Recommend the minimum measured time, with the
default target first on ties. Expire comparison rows 60 seconds after request start. RPC timing includes transport and processing at the API host.

M01 also recognizes English BIP-39 candidates of 12, 15, 18, 21 or 24
whitespace-separated words using the published word list and checksum.
HTTP Authorization and Proxy-Authorization fields mask Basic and Bearer
credential values. Both rules yield SECRET_PATTERN and reuse local masking.

For structured M01 records, count the same BIP-39 word lengths and apply the
same checksum as for plain text. A word boundary can follow literal
whitespace, JSON escaped newline, tab or carriage return, their supported
Unicode escapes, or the matching quote-comma-quote sequence of a word list.
Mask from the start of the first word through the end of the last word.
Mask only the Basic or Bearer credential span in a recognized header
scalar, raw pair or quoted value array. Recognize Authorization and
Proxy-Authorization, including the underscore and optional HTTP prefix
used in configuration and access-log fields. Empty, absent and masked
values produce no new finding.

For a HAR header object, pair the decoded `name` and
`value` from the same object in either order. Nested properties belong to their own object. Numeric, boolean and nested extension fields leave the pair intact. Match Authorization and
Proxy-Authorization case-insensitively. In a quoted Basic or Bearer header,
replace the entire credential through the closing quote, keeping trailing
literal whitespace. Escape sequences inside the credential occupy source
characters within that span. If the scheme itself requires decoding, replace
the string contents and keep the quotes. An exact redaction marker is
idempotent. Unquoted credentials keep the token boundary and may include
escaped slashes and Unicode escapes.
