# Wallet, RPC and paid-session replay · December 20, 2026 UTC

Source baseline `2695841d762ca03d0a5398194e7d4b8620b3680d`. The wallet used the public Testnet fixtures, a copy of the earlier isolated Testnet profile, Linux x86-64 on WSL2, and a virtual X display. YWallet's maintainer marks its Zcash route retired and points to Zkool. The downloaded Zkool 6.40.1 build 416 Debian asset had SHA-256 `0181d9d3f107b922cf3c05333311f80e0b032caac9421f0b3b9cda1d83e5a1b4`, matching the release. The generated W1–W7 manifest had SHA-256 `d3ced445121b914bdb39901ad1807771f2ed319af9e2265558c5de3788fd54eb` before replay. [YWallet notice](https://github.com/hhanh00/zwallet) · [Zkool release](https://github.com/hhanh00/zkool2/releases/tag/zkool-v6.40.1)

## Wallet import

| Case | Zkool 6.40.1 (416), Testnet Linux, clipboard into Recipient |
|---|---|
| W1 | Expected transparent recipient and 50,000 zatoshis displayed. |
| W2 | Query recipient resolved to the same exact address and 50,000 zatoshis. |
| W3 | Expected Sapling recipient, 50,000 zatoshis and memo `Hi` displayed. The observation ends at form import. |
| W4 | Expected TEX recipient and 50,000 zatoshis displayed. Funding eligibility was unobserved. |
| W5 | Address field kept the full URI. Amount stayed blank. |
| W6 | Both expected recipients appeared in the queue with 50,000 and 70,000 zatoshis. The queue did not display the second recipient's memo. [Capture](../wallets/2026-12-20-zkool-w6.png) |
| W7 | Expected recipient and 1,000,000 zatoshis displayed. The valid URI did not tell the wallet that the amount differed from W1. The Guard release gate rejects the W7 QR against the W1 order. [Capture](../wallets/2026-12-20-zkool-w7.png) |

The **QR Scanner** button opened a blank scanner view. The wallet logged
`MissingPluginException` for the Linux `mobile_scanner` channel. The separate
file action returned `InvalidBooleanValue(78)` for W1 PNG. Desktop camera
startup failed, so wallet-native QR interpretation remains unobserved.
The isolated wallet showed zero balance. Valar rejected the transparent
address with HTTP 400 and rate-limited the dedicated post-quantum Testnet
address with HTTP 429. Jack n Rose returned HTTP 400 for the transparent
address. None returned a funding transaction. This replay ended before
signing or broadcast. [File-action capture](../wallets/2026-12-20-zkool-png-file.png) · [Valar faucet protocol](https://zakura.com/bonsai-testnet/) · [Jack n Rose faucet](https://forum.zcashcommunity.com/t/working-taz-faucet-for-test-coins/60231)

C08 independently decodes all seven generated PNGs and compares their exact
URI bytes. The PNG release gate passes W1/W2 and blocks W5/W7. Zingo PC
3.1.1 build 210 retains its separate historical desktop-link observations,
including the different W5 behavior. [Earlier wallet checkpoint](2026-12-19-category-vi-checkpoint.md)

## RPC

Six rounds from local WSL2, with five seconds between completed rounds, on
Node 24.21.0. Both paths used the existing GET handler and operator-configured
Testnet references. The run records two distinct references, neither equal
to the two measured targets. The egress region was unverified.

| Target | RPC samples | p50 | p95 | Readiness |
|---|---:|---:|---:|---|
| testnet.zec.rocks | 6 | 314 ms | 352 ms | 6 × INSUFFICIENT_DATA |
| testnet.fastz.cash | 6 | 574 ms | 739 ms | 6 × INSUFFICIENT_DATA |

Timing covers the target pair GetLightdInfo and GetLatestBlock. The raw
rows record UTC, target height, branch and total handler time. Target
reachability was observed, while reference-based readiness stayed incomplete.
[Raw observations](2026-12-20-ft01c-wsl-testnet.json)

## Payment and judge access

The preview smoke tool passed locally on an anonymous loopback request:
the page and report availability returned 200, the selected network was
Testnet, and a synthetic request with consent false returned 400 without a
session cookie. The public HTTPS check is pending deployment.

Two fresh Node processes used the still-active signed receipt from the prior
paid Testnet run to call the current handler with `action=read`. Both got
HTTP 200 / COMPLETE with the same provider order and the same billed cost.
The second also compared the returned guidance with the recorded advice,
which matched exactly. Reads fetch the existing Overpay order. No new
payment or inference order was made. The prior run records 0.0005 TAZ and
USD 0.000222 inference. [Original paid run](2026-12-19-ft02-browser.md)

Only public fixture URIs, cropped fixture fields and aggregate network
observations are retained here. There are no payment session cookies,
wallet keys, private reports or transaction identifiers in this replay.

## Candidate verification

Build tools were Node 24.21.0 and pnpm 10.33.1. `pnpm test` passed 125 tests.
`pnpm run build` passed with a Vite bundle-size warning. The standalone
SHA-256 is `d7f3fe23f08694e869b2403cf981e19784d19479bee0d98722a3552823ff941b`.
`pnpm run test:bundle` matched 30 Worker corpus entries. Worker p95 at
256 KiB was 3.76 ms. CLI child processes and Chrome needed permissions
outside the workspace sandbox.
`CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` passed 48/48
on Chrome 155.0.8059.39. Browser p95 at 256 KiB was 129.5 ms desktop and
129.8 ms mobile, with 100 runs each. `pnpm run test:checkout` passed with
no mismatched fields. `pnpm run check:env` reported Testnet configuration.
