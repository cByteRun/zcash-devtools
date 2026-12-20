# Release candidate verification · December 19, 2026 UTC

Build SHA `da432402d0a525a22610b49967d13c36876e56fd`. Node 24.21.0, pnpm 10.33.1 and Chrome 155.0.8059.39.

## F1.1 and independent log formats

C01 covered five variants with expected masked copies and three controls. The CLI returned exit 1 for a credential-bearing record and omitted both credential values. Desktop and mobile blocked a mixed log, masked both secret types, preserved the duplicate-amount block and made zero diagnostic requests. The test mnemonic was a public English vector.

A loopback HTTP request using curl 8.18.0 produced three inputs from real implementations. Guard blocked and fully masked the synthetic Authorization value in curl verbose output, Node `rawHeaders` serialized as JSON and Node `headersDistinct` serialized with `util.inspect`. The three redacted inputs produced zero secret matches on recheck. A request without the header produced no secret block. These observations use synthetic data and an automated reviewer. Independent labels on sanitized records from external projects remain pending. [Node HTTP format](https://nodejs.org/docs/latest-v24.x/api/http.html#messagerawheaders)

## Wallet import

The prior W1–W5 observations apply to Zingo PC 3.1.1 (210) and Zkool 6.40.1 (416). The current candidate replayed the Guard W1/W5 controls in Chrome and CLI. YWallet 1.15.3 Linux x86-64 matched its published AppImage SHA-256 `43b56d023e9d90c4bbb5eddf51a0bb2515dffccc0723b211b223bcd36ab8b148` and reached initialization in an isolated Xvfb profile. No W1–W5 review-screen outcome was collected for it. The temporary process, binary and profile were removed.

The npm registry returned 404 for `ywallet`, `zwallet`, `@hhanh00/ywallet` and `@hhanh00/zwallet`. The vendor lists AppImage and Flatpak for Linux. The toolkit's `@zcashlabs/zcash.js` is a separate SDK and its package metadata exposes no CLI. [YWallet release](https://github.com/hhanh00/zwallet/releases/tag/v1.15.3) · [YWallet publishing](https://github.com/hhanh00/zwallet/blob/main/publish.md) · [ZcashLabs SDK](https://github.com/zcashlabs/zcashjs) · [Prior wallet observations](../forward/2026-12-19-category-vi-checkpoint.md)

A separately maintained npm package, `@z-labs/zip321@0.1.1`, was installed in a temporary directory with pnpm and lifecycle scripts disabled. Its lockfile SHA-256 was `9af1ba0ac3f2cc874458c00f6e4c542359f3f1282f6c2772cb88ba0d2d954b79`. Its parser returned the exact public recipient and 50,000 zatoshis for W1–W4, preserved the decoded memo on W3 and rejected the duplicate on W5. Guard returned PASS, PASS, WARN, WARN and BLOCK respectively. This check covers URI fields. Wallet UI import, network acceptance and spending require the corresponding wallet tests. [Registry package](https://www.npmjs.com/package/@z-labs/zip321/v/0.1.1)

## Overpay and payment invariants

Both local instances advertised Testnet and the existing Overpay key returned HTTP 200 for a read-only order request. The configured order authorization cap was USD 0.25. These checks issued no order or charge. C16 exercised absent and invalid allocations, confirmation gating, stable idempotency, recovery, paid reads, and cost retention. A changed code set could not replace an active invoice. Reading a confirmed invoice returned PAID with zero inference calls. A later check started one order and repeated reads returned the same billed cost.

The historical FT02 paid 0.0005 TAZ, recorded USD 0.000222 of inference usage and reopened the same report on a second local process. A new paid observation on this candidate and a judge-accessible HTTPS deployment remain pending. [Historical FT02](../forward/2026-12-19-ft02-browser.md)

## Release and demo

| Check | Observed |
|---|---|
| `pnpm test` | 122/122 |
| `pnpm run test:checkout` | PASS for the pinned Testnet order |
| `pnpm run build` | Exit 0. Vite reported a 506.20 kB main JavaScript chunk |
| `pnpm run test:bundle` | 30/30 golden comparisons. Worker p95 at 256 KiB was 2.95 ms |
| `CHROME_PATH=/usr/bin/google-chrome pnpm run test:browser` | 46/46. Browser p95 at 256 KiB was 124.9 ms desktop and 140.2 ms mobile, 100 runs per viewport |

Two fresh extractions of the same `git archive` produced byte-identical standalone HTML and all six `dist/` files. The rebuilds reused the installed dependencies from the same pnpm installation.

- Source archive SHA-256 `a809570fa5e83985f619003047ace04f503b26de6efec38869fe82d536e2f020`
- Standalone HTML SHA-256 `97eeda50ecf61e4333f8e160a2f7681dd769f452bb12a9aa04704a771df503e8`
- Local 64-second demo SHA-256 `76edd7fc956a1cf6b16aba1b8e05ed2a42d6b60348ea132d49fc7162a1aa8218`

The demo shows frames captured in the candidate browser and identifies the historical paid observation in its closing slate. The organizer FAQ and submission form were checked on December 19 UTC. They require a judge-accessible GitHub repository, a full commit SHA and a Telegram submission post linking a video of up to three minutes. Public upload and submission remain pending. [Organizer FAQ](https://buildz.cash/#faqs) · [Submission form](https://buildz.cash/submit)

## RPC

Direct read-only gRPC from the available host at 23:52:47 UTC returned 305 ms and height 3,694,863 for `zec.rocks`, and 334 ms and height 4,764,024 for `testnet.zec.rocks`. Both reported branch `42e13092` and `INSUFFICIENT_DATA`. The separate browser demo showed Testnet height 4,764,031, the same branch and a 634 ms API response with incomplete verification. No transaction ID was sent.

The Category VI brief lists deployment in Kazakhstan as a project idea, and the developer toolkit links Testnet tools. No usable Kazakhstan probe or judge Preview was supplied. The regional and frozen FT01c samples remain pending. [Category VI](https://buildz.cash/category/developer-tools-infrastructure) · [FT01c plan](../../.specs/forward-tests.md#ft01)
