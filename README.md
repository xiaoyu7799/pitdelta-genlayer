# PitDelta

[Play the pit lane challenge](https://xiaoyu7799.github.io/pitdelta-genlayer/) · [Contract](https://explorer-studio.genlayer.com/address/0x13B02ccfF28691Ae5573D683065c368Dc69d229F) · [Python source](contracts/pitdelta.py)

A race club can award one public title per session and lap without trusting a host to enter times, exclude competitors or change the winning car. Each wallet locks one pick. Any participant can resolve that pick. The claimant retains credit regardless of who submits the resolution.

## Play or replay

1. Select a historical lap with at least two pit entries. The built-in car lists come from Singapore 2023 and Bahrain 2024. Import another completed session by OpenF1 session key to find more rounds.
2. Connect a wallet, select a car and choose **Lock pick**. Wait for LOCKED. Save the claim key from the timing sheet.
3. Choose **Resolve**. Validators independently request the entire session from [OpenF1](https://api.openf1.org/v1/pit?session_key=9165). Drag the replay slider to compare normalized progress. The animation uses constant rates derived from total lane times. It does not represent position telemetry or stationary tyre-change duration.
4. **View verified run** alternates between the two Singapore examples without requiring a wallet. Paste a claim key to retrieve another run.

## Settlement rules

`challenge(session, lap, driver)` reserves a unique lower-case wallet/session/lap key. `resolve(key)` compares the ordered set of [milliseconds, car] pairs, including ties. Each validator filters the same lap, checks session identity and unique cars, and converts decimal seconds into exact integer milliseconds. A matching winner alone is insufficient for agreement. The contract derives competition rank and the gap to first. The first resolved correct entry holds the title. SHARED indicates multiple cars tied for fastest. An already locked correct entry resolved later is LATE. A slower pick is MISSED. Reads are `title(session, lap)` and `inspect(key)`.

A missing duration, duplicate car, unsupported precision, absent selected car or unavailable feed can leave a claim LOCKED. Retry with the same key. The contract does not offer cancellation. A malformed pick can remain unresolved. OpenF1 is a third-party source. Validators can agree on an upstream omission. Historical times are public and may be corrected. There is no prize, secrecy or one-person guarantee. Only import completed sessions. The contract does not enforce session completion.

## Recorded race

In session 9165, lap 20, two browser wallets independently chose #4 and #81. Validators agreed on 14 times. #4 recorded 29.400 s and missed by 100 ms. #81 recorded 29.300 s and won. A separate SDK replay of an already resolved claim reverted with RESOLVED.

[Missed pick](evidence/missed.png) · [Winning run](evidence/won.png) · [Source sample](evidence/singapore.json)

An earlier deployment parsed decimals as strings but expected numeric values. The failed resolution finalized with MISSING_TIMING after an intermediate UNDETERMINED response. [Its archived source and transactions](evidence/v1/) are separate from the active deployment.

## Development and verification

Use Node 24, Python 3.11+ and genvm-lint 0.11.0 on PATH. The client uses genlayer-js 2.2.0 and Stable Studionet only (61999, https://studio.genlayer.com/api).

```sh
npm ci
npm test
npm run build
npm run lint
npm run verify
npm run dev
```

The unit suite uses a stub host to exercise contract rules. Lint downloads deployed code, compares the bytes and checks the SDK declared on line one. Verification makes read-only RPC calls to check final receipts, vote majorities, expected errors, byte equality and latest-final state. The pinned SDK produces a newer-runner advisory. Build output goes to dist and is served from the root of gh-pages.

[Deployment](deployment.json) · [Browser hashes and rejection case](evidence/cases.json) · [Receipts and state](evidence/verification.json) · [Deployed code lint](evidence/lint-deployed.json)

The recorded browser flows used Chromium with in-memory signers against the production build. The single rejection in cases.json was sent separately through the SDK. The connect dialog supports injected EIP-1193 providers, EIP-6963 discovery and temporary Studio wallets. Only test wallets request faucet funding automatically. Reloading loses test keys. Never use mainnet funds. Use a persistent injected wallet for ongoing work. Local storage holds receipt references for resuming interrupted reads. A signed call can take several minutes to finalize.

For an independent deployment use a separate copy without deployment.json or evidence. Run npm ci and npm run deploy. The temporary signing key stays under ignored artifacts until successful deployment. Build again to target the new address. The published examples and verification fixtures are specific to the recorded deployment.

### Public site replay

The [deployed Pages build](https://github.com/xiaoyu7799/pitdelta-genlayer/commit/dd6e3c023eba20733d70093c3636e06731aeb755) also signed a [pick](https://explorer-studio.genlayer.com/tx/0xc33d97d03d27f9c0c39008c518276b2f27f75b59c0a4a9887ba6bebc22364fbf) and [resolution](https://explorer-studio.genlayer.com/tx/0xcbd71a8cc08a0a3cb8308a13d30dd63c970b416023ba3f9afe4d2604877a3594) for Bahrain session 9472, lap 28. Cars 2 and 24 tied at 25.000 s. The recorded #24 claim read back SHARED. See [the timing sheet](evidence/shared.png), [mobile](evidence/390.png) and [desktop](evidence/1440.png).
