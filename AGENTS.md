# ZecShield Guard · Privacy CI for Zcash Payments

Help developers see what a log exposes, why a Zcash payment request fails, and what to fix first. Category VI focuses on wallet compatibility and off-chain leaks. Overpay adds a paid incident report with a verified payment and measured inference cost. The official rubric and submission requirements are in the event brief. [BRIEF](.specs/BRIEF.md)

## Implementation contract

Read README and TRACEABILITY before changing a rule. Select one of F1.1–F1.5 or F2.1. Follow its input through M00–M07, the client and API boundary, I01–I08, C01–C16, and FT01 or FT02. Reuse stable IDs, update the formulas and thresholds in MATH-SPEC, paths and interfaces in ARCHITECTURE and TRACEABILITY, and expected outcomes in the test plans. Keep plans, implementation, and observed evidence distinct. [TRACEABILITY](.specs/TRACEABILITY.md)

- Use one React, TypeScript, and Vite project with exactly two Node handlers in `api/`. Server internals live in `lib/` outside the client dependency graph.
- F1.1–F1.4 run in the browser after assets load. Keep original input, the redacted copy, and any hash local. The deterministic result describes the output of supported rules.
- F1.5 sends public network context to GET `/api/network`. POST on the same path accepts a manually entered transaction ID only with separate consent. Keep it out of URLs, fallback providers, and F2. Use allowed targets. Preserve the original gRPC failure and HTTPS fallback source. Incomplete observations cannot establish PASS.
- F2 sends only approved codes and priorities after consent. POST `/api/ai-report` supports create, check, read, and close. Validate Origin, session, codes, and payment on the server. GET exposes availability and the single configured payment network. Keep server secrets out of `VITE_*`, client assets, and logs.
- Keep the prototype stateless. Use the external provider for exclusive payment allocation and validate recovery on a fresh instance. Leave invoicing disabled until the provider is verified. Default to Testnet. Enable Mainnet only after readiness is established.

## Product scope

1. **F1 · Preflight.** Find and redact known secrets in a copy, then verify ZIP-321 and TEX. Offer a separate lightwalletd and NU8 check. Provide the same local rules in the browser, SDK, CLI, and CI.
2. **F2 · AI Incident Report.** Show price, payment network, and outgoing codes before consent. After verified payment, show P0/P1/P2 guidance, consequences, regression steps, and actual inference cost. Preserve the local verdict and payment entitlement across AI failures.

Use a single screen with an input block and a result block. Show the status in words and color, one leading reason, one primary action, and expandable details. Offer explicitly labeled synthetic Testnet examples from the empty local input. Keep simulated payments and AI templates out of the live interface. Test browser p95 against three seconds. Support a local redacted copy and explicit rechecking. A payment QR for the F2 invoice is required. Any F1 QR shares the validated URI as entered and requires a recipient and amount review. Wallet-specific support requires versioned wallet evidence. Co-occurring addresses establish possible disclosure only. Future analysis of timing and amounts requires authorized observations and a privacy review.

## Evaluation

| ID | Decision criterion | Evidence |
|---|---|---|
| V1 | Combined privacy and payment diagnosis | Compare time and completeness against a manual editor and ZIP check. |
| V2 | Relevance | Trace each rule to an integration failure, specification, and regression case. |
| V3 | Distribution | Compare golden SDK, CLI, CI, and browser outcomes without disclosing inputs in outputs. |
| V4 | Trust and validation | Record rule versions, independent cases, misses, false alarms, and the forward-test SHA and digest. |
| V5 | Loss avoidance | Count missed exposures, incorrect PASS outcomes, and duplicate payment allocations. |
| V6 | Prevention before publication | Mask a copy, reveal the remaining defect, and rerun after correction. |
| V7 | Decision clarity | Ask a new user to identify the next action without a protocol explanation or purchase. |

Keep V1–V7 terms in AGENTS. Public material should describe the task, observed behavior, and result. Check overlap with Wallet Devtools before claiming originality. [Wallet Devtools proposal](https://forum.zcashcommunity.com/t/59218)

For a three-minute demo, use synthetic fixtures outside the app. First show both findings, then mask the key and fix the duplicate amount. Show an unknown network result separately. Next show the consent, actual Testnet payment and Overpay result, including measured cost. If confirmation requires a pre-confirmed order, identify it. Finish by reopening the report and showing recovery evidence. Present only working paths.

For economics, record final Overpay usage for every attempt and include charged retries. Treat credits as operating funds and TAZ as a test payment. For verified Mainnet sales, report ZEC, the USD rate and timestamp, inference cost, and proceeds after inference. Leave unknown costs explicit. Treat forecasts of revenue, margin, and sustainability as hypotheses until supported by repeated observations. [Overpay inference documentation](https://overpay.com/docs/services/inference)

## Work and verification

1. Read README and the relevant specification. Verify organizer changes against primary sources and record the date.
2. Record expected behavior and failure cases before editing. For new data, record recipient, consent, retention, and how deletion can be verified.
3. Update implementation and relevant tests. Use synthetic secrets only. Keep simulations, Testnet, and Mainnet distinct.
4. On Node 24, run `pnpm test`, `pnpm run build`, `pnpm run test:bundle`, and `pnpm run test:browser` when Chrome and a local port are available. Record commands, versions, actual outcomes, limitations, and the submission SHA. Do not mark unrun cases as passed. API changes also require checking `.env.example` and source references.
5. Update linked documentation. Before submission, verify all seven README sections, team names and roles, licenses, pre-event work, AI usage, demo, and build SHA.

Write project documentation and the interface in English. Preserve official terminology, rubric wording, and stable identifiers. Keep historical observations tied to their source build. Add new evidence by UTC date and SHA.

| Document | Scope |
|---|---|
| [README](README.md) | Project value and the seven submission sections |
| [AGENTS](AGENTS.md) | Product boundaries, evaluation, and contributor workflow |
| [BRIEF](.specs/BRIEF.md) | Event rules, references, and official rubric |
| [ARCHITECTURE](.specs/ARCHITECTURE.md) | Stack, module map, dependencies, boundaries, state, and API |
| [TRACEABILITY](.specs/TRACEABILITY.md) | Feature, rule, invariant, implementation, capacity, and forward-test mapping |
| [MATH-SPEC](.specs/MATH-SPEC.md) | Formulas, units, exceptions, and limits |
| [FUNCTIONALITY](.specs/FUNCTIONALITY.md) | F1 and F2 outcomes and failure paths |
| [USEFULNESS-AND-CREATIVITY](.specs/USEFULNESS-AND-CREATIVITY.md) | User task, baseline, sample, and measurements |
| [PRIVACY-AND-SECURITY](.specs/PRIVACY-AND-SECURITY.md) | Data flow, access, validation, retention, and residual risks |
| [capacity-tests](.specs/capacity-tests.md) | C01–C16 inputs, expected results, and observed evidence |
| [forward-tests](.specs/forward-tests.md) | Frozen FT01–FT02 plans and separate outcome summaries |
| [USE CASES](.specs/USE-CASES.md) | Stable acceptance scenarios, evidence, and jury rubric assessment |
