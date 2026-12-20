# Zcash Build Weekend · Rules and Sources

This reference reflects the event information captured on December 19, 2026. Check the original sources for changes. [Home and FAQ](https://buildz.cash/) · [Category VI](https://buildz.cash/category/developer-tools-infrastructure) · [Open for Business](https://buildz.cash/challenge/overpay) · [Submission form](https://buildz.cash/submit)

On December 20, 2026 UTC, the [FAQ](https://buildz.cash/), [Category VI](https://buildz.cash/category/developer-tools-infrastructure) and [submission form](https://buildz.cash/submit) were checked again for the review. The five weights, tie-break order and deadline below still applied. The FAQ and form still differ on how to enter both a category and a challenge.

## Schedule and registration

| Event | UTC+5 |
|---|---|
| Online kickoff in [Telegram](https://t.me/zcashkz) | Saturday, December 19, 2026, 11:00 |
| Video and form deadline | Sunday, December 20, 2026, 23:59 |
| Results | Review expected to take a week, followed by announcements on the site and Telegram. Exact date unannounced in this snapshot. |

## Participant FAQ

- Participation is free for students, graduates, and developers aged 16 and older. No ZEC purchase or payment to the organizers is required. Community managers, judges, payout approvers and signers, organizer employees, their immediate family, and their project teammates are ineligible for prizes.
- Remote participation is allowed. Enter individually or in a team of up to four. Each member registers separately in Luma and retains the registration email for the form. Submission requires a Kazakhstan phone number. [Luma registration](https://luma.com/embed/event/evt-be1RhNGinpKbPaJ/simple)
- Organizers speak English, with Russian-language assistance available. The rules allow submissions in any language. Campus invitations are accepted year-round, subject to availability. [Campus](https://buildz.cash/campus)
- Work may start early. Judges assess the submitted project, including prior work. In README, identify prior contributions, new work, reused material, and substantial AI-generated code. Preserve licenses and be prepared to explain the code.
- Submit a working prototype that uses Zcash meaningfully or contributes to its ecosystem. A single useful, demonstrated feature is sufficient. SDKs, APIs, wallets, templates, and AI are allowed. Existing open-source projects are eligible.
- Multiple projects may be submitted. Pick the primary category by the product purpose and include it in README. A project may combine ideas from several areas.

## Submission

1. Provide a GitHub repository that judges can access, a root README.md, and the full Git SHA to review. The form can select or accept a SHA manually. The submission is fixed after the deadline.
2. Record up to three minutes of screen video with readable text and clear audio. Show the user action, the complete workflow, Zcash’s role, and the observed result.
3. Publish the video in the [Submission topic](https://t.me/zcashkz/595) and copy the post link.
4. Provide the post, name, Luma email, Kazakhstan phone number (+7 0, +7 6, or +7 7), university or organization, up to three teammate emails, category, GitHub URL, and SHA. [Submission form](https://buildz.cash/submit)
5. For a category plus challenge, the FAQ describes two submissions with identical video, repository, and SHA. The form has both selectors and says to submit once per team. Designate one submitter and confirm both entries with the organizers if guidance conflicts. [Telegram](https://t.me/zcashkz) · [Support](mailto:support@zcash.me)

### Required README structure

| Section | What judges need |
|---|---|
| 1. Team | Names and roles |
| 2. Project Description | Problem, intended user, and workflow |
| 3. Zcash Integration | Contribution, protocols, libraries, private data, and access |
| 4. Installation | Runtime, dependencies, and installation steps |
| 5. Running the Project | Configuration and commands |
| 6. Testing | Reproduction steps and expected results |
| 7. Project Limitations | Remaining work and known issues |

Use “Not applicable” with a reason where appropriate. Share team contact details through the form. Keep passwords, recovery phrases, and keys out of public materials. Explain the protocol and application protections independently.

## Judges

| Judge | Organization or project |
|---|---|
| Adrian Brink | Anoma |
| Blake Benthall | Overpay.com |
| Edickson González | Zingo Labs |
| iBek Esengulov | Unstoppable |
| Jack Gilcrest | Mach 34 |
| Julian Abraham | ZcashMe |
| Mark Henderson | Shielded Labs |
| Miguel Saldana | justshield.me |
| Samuel Akinosho | Project Tachyon |
| Tom Zarebczan | Odysee, co-founder |
| Tommi Niemi | Rotko Networks |

## How are the projects scored?

Judges give each area a score from 0 to 5. Judges consider what your project aims to do. More code or more complex technology does not automatically mean a higher score. A small project that works can score well.

Score | Functionality (30%) | Use of Zcash (25%) | Usefulness and creativity (20%) | Privacy and security (15%) | Code and documentation (10%)
--- | --- | --- | --- | --- | ---
0 | No working feature or contribution can be tested. | No useful use of Zcash or contribution to its ecosystem. | No clear problem, user, or benefit is identified. | Relevant risks and data handling are not addressed. | Code or instructions are missing, so the work cannot be reviewed.
1 | Most core features do not work. | Zcash is mentioned, but its planned role is not implemented. | An idea is described, but its benefit is unclear. | Major risks are ignored, or privacy claims are misleading. | Code is difficult to follow and setup instructions are mostly missing.
2 | Part of the core flow works, but major gaps remain. | Some integration or contribution works, but important parts are missing. | The problem is clear, but the solution shows limited benefit. | Some risks are identified, but important protections or explanations are missing. | Some code and instructions are clear, but major gaps prevent reliable setup or testing.
3 | The core feature or contribution works as described within the project's scope. | Zcash has a working, useful role, or the project makes a clear contribution to its ecosystem. | The project shows a useful solution, a new application, or a clear improvement. | Relevant risks, data access, protections, and limitations are explained and reasonably addressed. | Code is understandable, and judges can follow the instructions to run and test it.
4 | Core flows work reliably, with only minor problems. | The integration or contribution is well implemented and clearly supports the project's purpose. | The project shows a strong benefit and a thoughtful new idea or improvement. | Protections are well implemented, trust assumptions are clear, and important risks are tested. | Code is well organized, instructions are complete, and useful tests or checks are included.
5 | The implementation is very reliable for its scope, with clear evidence that important failure cases are handled. | The integration or contribution is excellent, well tested, and clearly valuable to Zcash users or developers. | The project shows exceptional practical value, originality, or improvement, supported by convincing examples or evidence. | Protections are carefully tested, claims match the implementation, and remaining risks are clearly documented. | Code is easy to maintain, setup and tests are reproducible, and documentation makes the work easy to review and extend.

## How is the final score calculated?

For each area, divide the score by 5 and multiply it by the weight. Add the results for a final score out of 100.

Area | Score | Calculation | Points
--- | --- | --- | ---
Functionality (30%) | 4 | 4 / 5 x 30 | 24
Use of Zcash (25%) | 3 | 3 / 5 x 25 | 15
Usefulness and creativity (20%) | 4 | 4 / 5 x 20 | 16
Privacy and security (15%) | 3 | 3 / 5 x 15 | 9
Code and documentation (10%) | 4 | 4 / 5 x 10 | 8
Total | — | — | 72 / 100

Ties are broken by Use of Zcash, then Functionality. The example illustrates the calculation.

## Prizes

Figures are USD amounts paid in ZEC per project. The snapshot gives no conversion date or rate.

| Competition | First | Second | Third | Total |
|---|---:|---:|---:|---:|
| I Payments, Finance & Commerce | 400 | 200 | 100 | 700 |
| II Identity, Access & Communication | 350 | 200 | 100 | 650 |
| III Records & Verification | 350 | 200 | 100 | 650 |
| IV Governance & Coordination | 350 | 200 | 100 | 650 |
| V Games & Entertainment | 350 | 200 | 100 | 650 |
| VI Developer Tools & Infrastructure | 400 | 200 | 100 | 700 |
| Unstoppable Open-Source | 200 | 100 | 50 | 350 |
| Integrating Zcash Names into Zingo | 400 | 200 | 100 | 700 |
| Open for Business | 400 | 200 | 100 | 700 |

The FAQ totals the first eight rows at $5,050. The headline includes Overpay, for $5,750 in ZEC plus $1,000 in credits. A project may win in both its category and a challenge.

First, second, and third place require scores of at least 80, 70, and 60, respectively, and the corresponding rank. Places may remain vacant. The FAQ allocates unclaimed awards proportionally among winners in that category, then redistributes empty-category pools among other winners. A sole category winner receives the category pool. If there are no winners, organizers decide. Check the separate Overpay terms.

## Category VI · Developer Tools & Infrastructure

The track covers integration across wallets, nodes, indexers, and SDKs, incompatible implementations, network upgrades, and off-chain disclosure. A payment URI and QR generator is an example starter project.

| Area | Examples |
|---|---|
| Wallets | Address and payment format comparison, WalletConnect examples, ZIP-321 wallet tests |
| Tooling | Docker-based integration environment, FROST signing request exchange |
| Infrastructure | A Kazakhstan node and light-wallet service, server availability, latency, and synchronization |
| Privacy | Log and request diagnostics, secret detection in source, logs, and support requests |
| Support | Backup and recovery, Kazakh and Russian localization, upgrade checks |

## Wallets and funds

The FAQ identifies Testnet support for Zingo, Zkool, Zingo PC, Testnet Vizor builds, Noir Wallet for Chrome, and desktop Brave Wallet. Also listed are Zodl, Edge, Unstoppable, Cake Wallet, and Zillions. Verify the specific build and network. Mainnet and Testnet are allowed. Use simulation or TAZ for experimental fund-handling code. TAZ has no monetary value. Real-money gambling is outside the event scope.

## Open for Business · Overpay

- Show a working AI service with a useful purpose, Zcash payment acceptance, and real Overpay Inference API use. Testnet payment qualifies. A sale to a real customer can strengthen an entry.
- The sponsor values services whose revenue covers inference costs. The snapshot gives no published score bonus. Marketplace sales are invitation-only.
- Startup credits of $50 are limited to one per person, GitHub account, email address, and Overpay account. GitHub accounts must be at least 30 days old. Credits are available through December 20 UTC while supplies last, do not expire, and cannot be cashed out. Set a spending limit.
- First, second, and third also receive $500, $300, and $200 in Overpay credits, respectively. Winners must provide a Zcash address to the sponsor within 30 days of the result announcement.

## Developer Resources

- [Integration walkthrough](https://forum.zcashcommunity.com/t/56647)
- [Wallet adapter](https://github.com/NoirWallet/zcash-wallet-adapter)
- [WalletConnect proposal discussion](https://forum.zcashcommunity.com/t/59982)
- [ZIP-320](https://zips.z.cash/zip-0320)
- [TEX vectors](https://github.com/cryppit/zcash-tex-vectors)
- [TEX wallet support](https://forum.zcashcommunity.com/t/59440)
- [FROST documentation](https://frost.zfnd.org/)
- [FROST interoperability](https://forum.zcashcommunity.com/t/58172)
- [Wallet Devtools](https://forum.zcashcommunity.com/t/59218)
- [Zero-indexer](https://forum.zcashcommunity.com/t/57113)
- [Create-zcash-app](https://forum.zcashcommunity.com/t/59704)
- [Zebra](https://github.com/ZcashFoundation/zebra)
- [lightwalletd](https://github.com/zcash/lightwalletd)
- [Zaino](https://github.com/zingolabs/zaino)
- [Rust wallet SDK](https://github.com/zcash/librustzcash)
- [Swift wallet SDK](https://github.com/zcash/zcash-swift-wallet-sdk)
- [Kotlin wallet SDK](https://github.com/zcash/zcash-android-wallet-sdk)
- [ZIP-321](https://zips.z.cash/zip-0321)
- [Nym Zcash SDK](https://zcash-sdk.nym.com/)
- [Testnet Guide](https://zcash.readthedocs.io/en/latest/rtd_pages/testnet_guide.html)
- [Technical Guide](https://buildz.cash/guides/TECHNICAL-GUIDE.md)
- [Introductory video](https://www.youtube.com/watch?v=rb-Z9dh-0Ik)
- [ZecHub](https://zechub.wiki/)
- [Applied Zcash](https://appliedzcash.com/)
- [Mastering Zcash](https://maxdesalle.com/mastering-zcash/)
- [Technical support](https://forum.zcashcommunity.com/c/support/12)
- [ZecBlock tools](https://zecblock.com/tools)
- [ZIP index](https://zips.z.cash/)
- [zecd](https://zecd.org/)
- [zcashjs](https://github.com/zcashlabs/zcashjs)
- [Zcash Foundation FROST](https://github.com/ZcashFoundation/frost)
- [Unstoppable](https://github.com/horizontalsystems)
- [Zingo](https://github.com/zingolabs)
- [Zcash.me integration example](https://github.com/cake-tech/cake_wallet/blob/c4719316594b62627501703968ea22ab965e9c0e/lib/entities/parse_address_from_domain.dart)
- [Zcash Names](https://www.zcashnames.com/)
- [ZNS developer guide](https://www.zcashnames.com/docs/zns-developer-guide)
- [ZNS Testnet](https://testnet.zcashnames.com/)
- [Valar testnet faucet](https://faucet.testnet.valargroup.dev/)
- [Overpay sponsor terms](https://overpay.com/zcash-build)
- [Self-funding agent guide](https://overpay.com/docs/guides/self-funding-agent)
- [Overpay challenge announcement](https://forum.zcashcommunity.com/t/challenge-start-a-zcash-business-this-weekend/60310)
