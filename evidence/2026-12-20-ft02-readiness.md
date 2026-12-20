# FT02 Testnet invoice readiness · December 20, 2026 UTC

Application build `da432402d0a525a22610b49967d13c36876e56fd`, zecd 0.11.0-rc1, existing persistent Testnet receiver and local HTTPS gateway. Local browser origins used ports 5174 and 5175.

| UTC | Observation |
|---|---|
| 00:00:23 | Both local app instances advertised Testnet. zecd reported blocks and headers 4,764,040 and `initialblockdownload=true`. The gateway requires the flag to be false before issuing an invoice. |
| 00:00:35 | Blocks and headers advanced to 4,764,041 and zecd reported `initialblockdownload=false`. The app accepted a consented synthetic `SECRET_PATTERN/P0` request and returned HTTP 200, `PENDING`, a valid Testnet recipient, and a session cookie. The invoice was valid until 00:30:35 UTC. |

The readiness invoice was left unpaid. This observation covers the issuance path and precedes the new payer's separate browser session. Payment eligibility, new inference usage and recovery for the payer's order remain pending. The recorded artifact excludes the recipient, invoice identifier, and cookie. [Historical paid run](2026-12-19-ft02-browser.md) · [zecd synchronization semantics](https://zecd.org/rpc/blockchain.html#getblockchaininfo)
