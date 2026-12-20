# Local Testnet Run with zecd

December 19, 2026 UTC. The working tree was not pinned to a Git SHA. The run used Node 24.21.0, the local application with both API handlers, and a dedicated local HTTPS test gateway. Standalone HTML SHA-256 was `de12fbdf20ed28c96b8799a5716d87f34ef0429b073a38ee0a2d39ff70bd5b2b`.

- `zecd --testnet --server testnet.fastz.cash:443 chain-info` on v0.11.0-rc1 reported `chain=test`, branch ID `42e13092`, and height 4,763,341. The archive matched the release’s published SHA-256.
- `npm run check:env` accepted the local Testnet settings. The application trusted the private gateway certificate through `NODE_EXTRA_CA_CERTS`.
- POST `/api/ai-report` with one consented synthetic code created a 50,000-zatoshi invoice. The prepayment check returned PENDING.
- Fauzec reported confirmation at height 4,755,553, but the synchronized wallet at the selected node did not show the output. Valar returned HTTP 429. A CLI faucet rejected payment over a branch ID mismatch. A Jack n Rose payment arrived in the sender wallet at height 4,763,371.
- `sendtoaddress` returned `-6` because of the wallet spending threshold. After checking there was no outgoing output, `z_sendmany` with two required input confirmations sent 50,000 zatoshis once to the invoice.
- `npm test` passed 61 cases. The build succeeded, the bundled Worker matched 30 vectors, and the Chromium run passed 8 cases after correcting the inline classic Worker for the standalone build.

The first payment was included at height 4,763,375. The recipient received 0.0005 TAZ and the sender paid a 0.00025 TAZ transaction fee. The application returned PAID after two confirmations. Overpay accepted the order, but `openai/gpt-5-mini` returned `upstream_unavailable`. The final charge was $0 and the $0.25 reserve was released. The run identified the actual `data` response wrapper, which was covered by an adapter fix and tests. Retrying the same key recovered the existing order. Reading the terminal provider failure surfaced REVIEW.

A second independent Testnet invoice confirmed. Gemini Flash also returned `upstream_unavailable`, charging $0 and releasing its $0.25 reserve. A standalone Claude Haiku diagnostic without a new TAZ invoice succeeded for $0.000007 against a $0.05 limit. Claude Haiku was then selected for an independent end-to-end run.

The successful F2.1 run used `~anthropic/claude-haiku-latest`. The CLI wallet paid 0.0005 TAZ. The recipient observed inclusion at height 4,763,393 and required two confirmations. The API progressed through PENDING, RETRYABLE while the node snapshot changed, GENERATING, and COMPLETE. Final `usage.cost` was $0.00026. A repeat read returned identical data. On a separately started application instance, replaying check with the earlier receipt, which did not contain the provider order ID, recovered the same order. Reading then returned the same result and cost. The payment had four confirmations at the final check.

This run used synthetic F1 codes with actual Testnet and Overpay calls through the server API. The frozen FT02 window and a judge-accessible HTTPS deployment remain open.
