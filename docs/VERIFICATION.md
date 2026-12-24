# Verification and remaining acceptance

This is a concise evidence index, not a fresh test run. Historical reports remain in Git. Add a scoped current result when behavior changes; do not append every old checkpoint or label historical results as current indefinitely. Test requirements live in [TECHNICAL](TECHNICAL.md#verification-policy).

## Page addresses and live site, 2026-12-24

Pages now use `/inventory`, `/comparison`, `/optimizer` and `/speed`. 106 Vitest tests, 31 Node server tests, typecheck and the build passed. In the browser on the real Orbit server, an old `/#comparison` link moved to `/comparison`; links, **Improve this build**, Back and a direct load of `/speed` worked, without page reloads or console errors.

The site deployed from PR #32 at https://orbit.chromazone.my.id returned the expected headers over HTTPS, and its `scan.ps1` matched the repository byte for byte. Real scans there are not verified. The new addresses are not deployed yet.

## Vite update and hosted image, 2026-12-24

Vite 8.4.6 and parse5 8.1.1 replace the versions with published advisories; `npm audit` reports 0. 105 Vitest tests, 31 Node server tests, typecheck and the production build passed. On the real Orbit server, Comparison and Optimizer loaded and an Acheron search in the Worker finished without console errors. A clean `npm ci` for Linux x64 installed the needed native packages.

This PC has no Docker. The CI job **Hosted image** built and checked the image in PR #32 and passed.

## Import while in the game, 2026-12-24

105 Vitest tests, 31 Node server tests, strict typecheck and the production build passed. UI tests cover one exact import, ignored update messages, a missing Reliquary, a lost connection, unsupported data, stopping, another import and unmount.

In the browser, the real Orbit server with its CSP connected to a synthetic server on port 23313. The panel waited, then received 3,000 synthetic relics after a simulated login and opened the preview; nothing was saved. Light 1280px and dark 390px had no overflow or contrast failures.

From an HTTPS page (example.com) the same connection was refused, because this embedded browser reports the local network permission as denied and shows no prompt.

Reliquary's port, message, late-connection behavior and settings were read from its v0.21.0 source, not run. Not covered: a real Reliquary, a real account, the 300-second capture window in real use, and an allowed HTTPS connection.

## Scan with PowerShell and paste, 2026-12-24

102 Vitest tests, 31 Node server tests, strict typecheck and the production build passed. The new Node tests run the real script text in Windows PowerShell 5.1 with network, elevation and clipboard replaced: exact export text, newer and fallback engines, an altered download (never elevated), a denied prompt, a live unelevated helper reaching Listening, updates turned off, an incomplete scan, a blocked clipboard and temporary-file cleanup. UI tests cover copy, wrong clipboard contents, unsupported schema, paste to saved inventory and the Ctrl+V fallback.

The panel was checked in the browser on a static host at 1280 and 390px dark, and beside the local server at 390px light: no overflow or contrast failures.

Microsoft Defender's file scan of `scan.ps1` found no threats. Defender did block one local test command as `Trojan:Win32/ClickFix.DBD!MTB`; that command line contained a stubbed elevation call plus `irm | iex`. The test was not retried in another form.

Not covered: the copied command on a real PC from start to finish, the real GitHub download through PowerShell, UAC, a real clipboard, the size of a real export, and how Defender treats the command itself.

## Showcase redesign with Tailwind, 2026-12-24

100 Vitest tests, 24 Node server tests, strict typecheck and the production build passed. The new test covers banner totals and their Partial label. Assertions changed only for new punctuation, one new wrapper element and the relic image fallback text; no test was removed. `src/domain`, `src/storage`, `src/workers` and `server` are unchanged. CSS is 35.6 kB (7.6 kB gzip); the initial script is about 310 kB.

The production build ran under the real CSP with a synthetic 99-character scan. The UI audit covered all four views at 360, 390, 800 and 1440px in both themes, with panels closed and open, plus the relic dialog, scan panel, import notice and demo: no overflow, no targets under 44px, no contrast failures once color transitions had settled. That audit cannot measure text over artwork, so banner text was checked by eye at 390, 660, 800, 1024, 1290 and 1440px; artwork stays clear of it. Switching from a loaded Acheron to Seele was checked at 1024 and 390px.

Not covered: real inventory, native capture, other browsers, screen readers, and an online check of every character's splash art inside the banner.

## Scanner updates, character images and clearer flows, 2026-12-24

99 Vitest tests, 24 Node server tests, strict typecheck and the production build passed. New cases cover update selection, digest/size/marker/name rejection, restart and tampering, rollback, an explicit retry, a missing engine, removal of unexpected reader files, authenticated update routes, 98 automatic profiles (fixed totals for Seele and Firefly, derived from the same source data rather than read from the game), the earlier data pin and all 99 icon files. The initial script fell from 517.91 kB to about 298 kB; the build tools (about 542 kB, mostly character data) load on first use.

The updater ran against the live GitHub release metadata with an already downloaded v0.21.0 file in a scratch folder: digest, size and markers passed. The file was never executed.

The production build under the real CSP, with a synthetic 99-character scan, was driven from scan to preview, replacement, **Improve this build**, optimizer, candidate and speed team at 1440px dark. All 99 icons loaded, no console errors. The UI audit covered all four views at 1440 and 390px in both themes: no overflow, no targets under 44px, contrast at least 5.44:1. The Optimizer results list was audited empty.

Not covered: a real scan or Administrator prompt with either engine version, v0.21.0 warp-data containment on a real run, in-game stat matching for the added characters, other browsers and screen readers.

## Visual refresh and quick-search fix, 2026-12-24

Quick search could hold a slot at one relic for an entire run because its indices were evenly spaced. A regression test failed before the coprime-step change and passes after it. 96 Vitest tests, 19 Node scanner tests, strict typecheck and the production build passed; the existing >500 kB chunk advisory remains (517.91 kB).

Synthetic in-memory inventory in the browser: the UI audit covered all four views at 1440 light/dark and 1000/390 dark without overflow, contrast failures (minimum 5.44:1 light, 6.25:1 dark) or targets under 44px. Later layout edits were rechecked in light at 1000 and 390 for overflow, and at 390 for target height. Orbit labels, including the longest main-stat names, stay inside the panel at every tested container width from 560 to 1100px. The production bundle ran under the real CSP with a stub scanner: theme applied before render, no recorded violations or console errors.

Not covered: real inventory, native capture/UAC, other browsers, screen readers and owner visual approval.

## Scanner protocol pin update, 2026-11-14

Reported `[reader:unsupported_version]` on v0.19.0. Official v0.20.0 (published 2026-11-12) updates the protocol decoder; reviewed CLI, stdout markers, schema-4 export and additive fields against the prior tag. Download-only setup verified the official Packet Monitor asset: 12,358,656 bytes, SHA-256 `ce4a5bb00ba0c3d681772d9151ac2332934dd1b497926c3d7994f40c2a94cd9d`. No native reader, Administrator prompt or personal capture was started. Real-game compatibility still requires owner retry; a pin update alone does not establish it.

All 19 Node scanner tests passed, including Windows helper parsing/bootstrap, pin rejection, additive schema fields, projection, partial output, lifecycle/cleanup and loopback API protections. First restricted run could not connect to loopback; rerun with local-network access passed (`.cache/scanner-020-tests.log`). No UI/type/build rerun for this backend pin change. New export fields stay outside supported progression/active inventory; earlier profile catalogue review remains historical.

## O-11h workflow acceptance, 2026-11-13

Five real-App acceptance tests passed (two existing, three added), plus strict TypeScript. New synthetic cases cover owned-character baseline → minimum SPD 134 then maximize CDM → compare/save → confirmed speed snapshot → independent storage/reload; profile edits and reimport invalidate late Worker callbacks; legacy imports retain missing progression and invalid replacements preserve the prior inventory. Independent expectations reject SPD 133.9 despite higher CDM, exclude another character's equipped relic, ignore preview/reroll fields, and select SPD 134/CDM 210 from base SPD 101/CDM 50. Existing CV/transaction-abort tests remain in the focused file. Test synchronization now waits for enabled import controls; no application behavior changed.

`scripts/build-workflow-preview.mjs` built the isolated browser fixture in production mode, including a separate 51.87 kB Worker. Browser smoke observed the real bundled search return SPD 134/CDM 210, comparison deltas +33/+160, snapshot save, blank initial team, explicit example, disabled confirmation until member selection, confirmed base 101/panel 134 transfer and team save. First two Acheron actions: 74.626866 and 149.253731 AV; C0 counts 2/1/1/1. No captured warning/error logs. Fixture storage is memory-only; durable reload is covered by App tests. Fixture JS has a >500 kB advisory (540.28 kB), including test storage code; this is not a production app size measurement.

Only the affected acceptance file, typecheck and isolated production fixture build/smoke ran. Prior domain/runner/component, backup, theme/width and keyboard evidence is reused without claiming a rerun. No personal inventory, native reader or UAC was used; owned preview and temporary tab stopped. Ignored local evidence: `.cache/o11h-acceptance.log` (initial failure), `o11h-legacy.log`, `o11h-production-build.log`, `o11h-qa/production-speed.png`; final five-test pass is in the tool output. Real-account matching, native cleanup, broad accessibility and owner usability acceptance remain pending. O-10 stays deferred.

## O-11g simplified speed tuning, 2026-11-12

Milestone `90eb506` replaces the dense four-editor view with opening actions, named cycle counts, four member selectors and one selected-member editor. Details retain modifiers, provenance, assumptions, the threshold helper, chart and ledger. UI drafts start empty; examples are explicit and labeled. Candidate transfer previews a cloned source, requires a member choice and confirmation, resets modifiers, and preserves source precision without live relinking. No domain formula, event cap, storage schema, dependency, asset or scanner changes.

Final full suite: 90 Vitest tests in 22 files and 18 Node backend tests passed; production build/strict TypeScript passed. Six speed component tests cover empty/example states, confirmation/cancel/Escape, full SPD precision and provenance, modifier reset, no live binding, failed saves, named order/counts, 20-cycle ledger pagination, invalid/extreme inputs, draft clearing, initial read failure and validated restore/write failure recovery. The real-App acceptance path now explicitly loads an example, chooses a transfer member and confirms before saving/reloading; independent inventory/comparison/team stores remain protected. Existing independent AV/boundary tests pass. A native-details assertion was corrected for jsdom's accessibility behavior; actual collapsed/expanded states were observed in the browser.

Build retains the existing >500 kB advisory: main JS 515.04 kB minified / 122.41 kB gzip, not a loading benchmark. No warning suppression or claimed token/performance percentage.

The memory-only build-workflow browser fixture now includes Speed tuning and actual Comparison/module-Worker transfer. Observed: empty names/base/panel inputs; explicit 100-SPD example; target search SPD 134/CDM 210; transfer preview disabled until a member is chosen; cancel without replacement; confirm to Acheron base 101/panel 134; first action 74.626866 AV, second 149.253731 AV, two actions in C0 and 13 team actions through 350 AV. Entering 10%/5 flat yielded effective SPD 149.1; confirming again reset all extra modifiers/advance to zero and retained packet provenance. Save, selected editing, long names, 20-cycle pagination, threshold/assumption disclosures, the 2,000-event refusal and disappearance of stale results were observed.

Backup preview/restore used an independently generated, valid synthetic schema-1 file: member 1 panel SPD became 120 only after explicit replacement. Clearing returned it to an empty field without saving, then explicit example/candidate/save restored the final fixture. The first file-picker attempt used my incorrect textbox selector and stalled/reset the automation session; the corrected actual file-input selector succeeded. No app change was needed for that automation error. Download event/path handling was reached, but downloaded payload contents were not independently inspected. No browser download-to-upload round-trip is claimed; codec/storage and failure behavior are covered by tests.

Six expanded-details/long-name audits, dark/light at 1440x1000, 390x844 and 320x844, found no document overflow, effective active targets below 44px or scoped text-contrast failures (minimum 8.82 dark / 5.03 light). Four collapsed-summary layout/target checks at 1440/320 in both themes also passed; a 320px long-name transfer preview passed the same scoped checks. Keyboard Enter toggled Speed details with a 3px focus outline; Escape cancelled transfer. Console-error query returned none. Imagery compositing, assistive-technology certification, real-account matching and owner usability approval remain outside this evidence. Ignored artifacts under `.cache/o11g-qa/`: desktop light/dark and mobile light PNGs, `summary-layout-audits.json` (four summary checks) and `team-backup.json`. The six earlier expanded audit objects remain in the tool trace; automation recovery cleared their in-memory copy. Logs: `.cache/o11g-tests.log`, `o11g-build.log`. Tab closed, viewport reset, owned Vite stopped. No personal storage/inventory, scan or UAC was used.

Scoped delivery gate:

| Block | Result and evidence |
| --- | --- |
| Hard gate | PASS: native labeled controls, explicit empty/loading/error/recovery states, tested transfer/save/restore behavior and measured layouts/targets/contrast. No new assets, decorative claims, destinations or motion; fixture values are labeled synthetic/examples. |
| Purpose | PASS: DESIGN records the order/count focus, single editor and secondary disclosures; existing gold selection and named timeline lanes identify actual state. No decorative technique added. |
| Liveliness | PASS: existing ENERGY 2 / RHYTHM 2 / MOTION 2, Figma palette/type, named lanes and selected-member accent retained. Results and editor supply separate focal points; no new animation. |
| Craft | PASS within scope: independent numerical expectations, full regression suite, explicit confirmation and failure protection, observed responsive/keyboard states. No universal accuracy, accessibility or owner-acceptance claim. |

## O-11f simplified build workflow, 2026-11-12

Milestone `3b9ed88` connects owned-character review, explicit CV/stat/target goals, per-character session settings, legal set choices, opt-in borrowing and the O-11e assessment. Refinement `193a1cf` adds protected async saves/switch cancellation, candidate target/CV review, compact character setup, active relic disclosures and a 320px scrollbar-width fix. No dependency, artwork, storage schema or scanner change. Speed editor simplification remains O-11g.

Full local suite passed with 86 Vitest tests in 22 files and 18 Node backend tests. After the final character-setup disclosure refinement, all 11 affected comparison/optimizer/cross-workflow tests passed again, followed by the production build/strict TypeScript check. A final candidate excess-CRIT disclosure check passed with all five comparison tests and the build again. New/updated checks cover explicit goals, simultaneous targets, borrowing scope, set legality, maxima, exact-budget preflight, explicit quick mode, cancel/stale/reimport handling, per-character settings, unavailable filters, source labels, snapshot writes/reload, failed-save protection and cancellation of a switch waiting on a save. The first full run exposed outdated acceptance labels and test interactions before storage readiness; those checks were updated to the new workflow and all passed. No numerical formula was replaced.

Final build succeeds with Vite's >500 kB chunk advisory: main JS 511.57 kB minified / 121.53 kB gzip. This is bundle-size output, not a loading benchmark; no timing/savings claim or warning suppression. During live editing, the mixed component/helper exports in GoalControls caused Fast Refresh invalidation; synthetic state was reinitialized before final checks. Persistence across hot reload is not claimed.

Browser fixture `tests/browser/build-workflow-preview.html` mounts the actual ComparisonWorkspace and module Worker with an in-memory IDBFactory and labeled synthetic inventory. No personal inventory/storage, scan/UAC or backend helper was used. Observed: load Acheron with explicit baseline/no-cone selection; current six-slot SPD 101; target SPD 134 then CRIT DMG; real Worker result SPD 134/CDM 210; compare +33 SPD/+160 CDM; candidate target attainment; CV 60 versus 220; save both loadouts in the fixture. Also exercised reference/reset/restore actions, slot selection, unsupported form/manual recovery, save/cancel/discard switch, CV borrowing, inspecting another result/active substats, set choices and an infeasible maximum. Real Worker cancellation is covered by runner/component tests rather than claimed from the tiny browser pool. Durable reload and independent store preservation are verified in the cross-workflow test, not by this memory-only page.

Final visual matrix: Comparison with All stats and Optimizer with expanded Advanced/relic details, dark/light at 1440x1000, 390x844 and 320x844 (12 audits), no document overflow or effective active target below 44px. Scoped solid-background text checks reported no failures, minimum 9.12 dark / 5.36 light. Native keyboard Enter toggled All stats and exposed a 3px focus outline. Console-error query returned none. This excludes imagery compositing, assistive-technology certification, real-account matching and owner usability approval. Evidence remains ignored in `.cache/o11f-qa/`: `audits.json`, `optimizer-dark-desktop.png`, `optimizer-light-mobile.png`, `comparison-light-mobile.png`. Tab closed, viewport reset, owned Vite stopped. Check logs are `.cache/o11f-tests-final.log`, `o11f-controls.log`, `o11f-build-final.log`.

Scoped design delivery gate:

| Block | Result and evidence |
| --- | --- |
| Hard gate, R-02/03/17/18/23-28/32-40 | PASS: supplied artwork/assets only; labeled synthetic fixtures; native labeled controls and measured responsive/contrast/target checks above; real Worker, validation, save and recovery flows observed/tested; no new claims, decorative assets, dead destinations or motion. |
| Purpose, R-01/04/06-10/12-14/19/22/31 | PASS: DESIGN records sourced HSR identity; artwork identifies the applied character, six cells explain equipment, goal/results columns separate setup from outcomes, disclosures contain secondary controls. No new decorative technique or asset. |
| Liveliness, R-37 | PASS: accepted ENERGY 2 / RHYTHM 2 / MOTION 2, Rajdhani/Inter/Mono and muted-gold selection retained; current status and selected candidate provide focal points; existing equipment geometry supplies the motif, without added animation. |
| Craft, C-1..5/R-05/11/15/16/20/21/29-31 | PASS within scope: action-specific labels, independently verified math/constraints, both themes and empty/error/recovery checks; no marketing claims, generic dashboard sections or invented grades. Wider acceptance stays pending. |

## O-11e current-build assessment, 2026-11-11

Domain milestone `79f8285` adds current-equipment completeness, target attainment/gaps, same-profile candidate deltas and qualified search status; optimizer and assessment share the target validator. These helpers have no UI callers yet (O-11f). No storage/dependency/scanner/asset or UI change.

Twelve new assessment tests cover empty/partial/complete equipment, missing/invalid profiles, precise inclusive minimum/maximum gaps, simultaneous targets, validation parity, static set activations, excess CRIT warning, unknown-set disclosure, invalid/incomplete candidates, unchanged inputs and inactive preview/reroll values. Independent expectations include SPD 133.9 versus 134, candidate delta +0.1 SPD and +40 CV, and explicit partial-current warnings. A synthetic owned Acheron baseline flows through equipped-loadout review, target search and candidate assessment: five current slots at SPD 101, a complete candidate at SPD 135, and a +34 SPD delta without changing the baseline identity. The fixture's missing prerequisite Trace is enabled explicitly to form a valid baseline.

Real search reports verify exact modeled-pool optimum, exhaustive infeasibility, limited best-found, limited no-result uncertainty, and invalid-calculation exclusions with/without a result. Existing runner cancellation/stale/revision and O-11d brute-force tests pass. Static-model/filter qualifications remain mandatory; no damage/rotation, percentile or universal-grade claims.

Final full suite passed: 82 Vitest tests in 22 files and 18 Node backend tests. Production build/strict TypeScript passed on the final application code. An earlier RTK-wrapped full run failed in an unchanged comparison test; its filtered output omitted the full diagnostic. That file passed independently (four tests), and the subsequent full run with retained raw output passed; initial cause is unconfirmed, not labeled a fixed regression. Focused domain/runner checks also passed. Ignored logs: `.cache/o11e-tests-raw.log`, `o11e-comparison-check.log`, `o11e-build.log`. No browser, service, UAC or personal capture was started; no new UI acceptance is claimed.

## O-11d target-stat engine, 2026-11-08

Domain milestone `8cedf28` adds CV/CRIT objectives, simultaneous hard minimum/maximum stat bounds, target-mode validation, legal Cavern/Planar requirements and deterministic per-slot ID ties. Integration adds a test of the actual Worker handler and documents the contract. Current UI choices remain unchanged; new controls await O-11f. No dependency, native reader, storage or asset changes.

Final code: 70 Vitest tests in 21 files and 18 Node backend tests passed; production build including strict TypeScript checking passed. Independent recursive brute force compares 192 combinations for CV, CRIT Rate, CRIT DMG, SPD and ATK under bounds/set constraints. Fixtures verify SPD 134 saturation, simultaneous infeasibility without relaxation, raw CV above 100% CRIT Rate, main-stat/static-set contributions, preview exclusion, invalid targets/set partitions, stable ties, invalid calculations and limited-search uncertainty. Existing runner cancellation/restart/revision/stale-result checks still pass.

The actual Worker handler receives structured-cloned synthetic input, evaluates 4,096 combinations, emits four progress messages and returns ten ranked results with expected objective/bound diagnostics and run/revision identity. A second request verifies validation error identity. This is work-count evidence, not a benchmark or personal scan. Missed-bound counters cover only evaluated, set-compatible, calculable builds and can overlap.

No UI/browser walkthrough, service, game capture or UAC was started for this domain-only task. Static-model exclusions remain; no DPS, percentile, universal optimum or owner UI acceptance is claimed. Ignored check logs: `.cache/o11d-tests.log` and `.cache/o11d-build.log`.

## Remote character artwork, 2026-11-08

Local catalogue/renderer milestone `61de83a` adds 98 pinned remote portrait mappings, image error fallback and narrow runtime img-src permission; integration preserves explicit manual profile character IDs, switches demo/profile banners to ID-based art and resolves public Trailblazer/Path labels. No new binary images, dependency or asset licenses are added. All 98 URL HEAD checks returned successful image responses and wildcard anonymous CORS; requests did not download/store image bodies. Browser rendering still transfers the displayed images normally, with ordinary browser caching.

Final local suite: 65 Vitest tests in 19 files and 18 Node backend tests passed; production build/strict typecheck passed. Tests cover exact-ID URL selection, prototype/unknown/arbitrary-URL rejection, no-referrer/anonymous attributes, named failure and recovery on character change, manual identity snapshot round-trip/validation, applied-profile artwork independent of editable labels, and actual HTTP CSP headers retaining self-only connect-src/scanner protection. Existing calculations/storage/worker tests still pass. Coverage is the pinned 98-entry artwork snapshot, not future characters/skins or expanded automatic stat support.

Browser fixture `tests/browser/artwork-preview.html` uses only public metadata and the actual renderer/banner CSS; no inventory, IndexedDB or scanner access. Acheron, Bronya and Trailblazer Remembrance were observed loaded with 2048px intrinsic width from remote URLs; the unknown fixture displayed Artwork unavailable. Generic non-Acheron art was changed to a contained frame after the original Acheron crop clipped Bronya. A public {NICKNAME} template was replaced with Trailblazer/Path metadata, not account nicknames.

Scoped audits: dark/light at 1440×1000, 390×844 and 320×800, plus unknown fallback in both themes at 320px, reported no overflow, small effective targets or scoped text-contrast failures; minimum 7.97 dark / 5.49 light. Initial live-edit QA emitted duplicate-createRoot warnings; the owned fixture now disposes its root on HMR, and a fresh final load rendered Bronya with no console errors. This is development-fixture browser evidence; production CSP was checked through the actual loopback HTTP tests, not a production-browser walkthrough. Solid-background contrast checks do not certify imagery or full accessibility. Temporary tabs closed, viewport reset, owned Vite stopped; no personal data/capture/UAC. Evidence remains ignored at `.cache/artwork-qa/bronya-desktop.jpg` and `audit-results.json`.

Scoped antislop gate: actual sourced artwork identifies the applied character; fixed-size named fallbacks preserve layout and calculations; the Acheron demo retains its accepted crop while other portraits avoid misleading fragments. Existing Figma palette/type, both themes and ENERGY/RHYTHM/MOTION remain unchanged; no invented art/logo/metrics or animation was added. Browser states and tests above establish the changed controls/data behavior only. Network availability/provider visibility remain disclosed in SOURCES, and owner approval of the broader UI is not claimed.

## O-11c baseline profiles, 2026-11-08

Local data/domain milestone `04517ff` adds reproducible pinned constants for three reviewed baseline characters and 170 Light Cone base progressions, source identity and snapshot validation. Later integration adds explicit baseline-kit/Light-Cone choices, roster initialization, draft replacement protection, edited-source labeling and manual fallback. Kit-version equivalence is unverified; baseline selection is explicit, not automatic enhanced-kit detection. Major effects, Eidolon/Light Cone passives and combat remain excluded. Real account/stat matching is pending.

Full local suite: 61 Vitest tests in 18 files and 18 Node backend tests passed; production build/strict typecheck passed. Independent expectations cover character base/ascension/Trace totals, cone bases/Path mismatch, missing/unknown/unresolved data and provenance snapshots. After the final inventory-refresh guard, the 9 affected domain/component/cross-workflow tests and production build passed again. The guard cancels pending initialization and resets model choices while retaining existing snapshots. No native reader, UAC, personal capture, dependency or asset update was used.

Browser controls exercised on the real ComparisonWorkspace with synthetic schema-derived input and an in-memory IndexedDB replacement: select roster/kit, initialize Acheron and equipped cone (base HP 1125.432, ATK 698.544, DEF 436.59, SPD 101); manually edit SPD to 105 and observe edited origin; keep drafts on reinitialize; save/load a snapshot; reject unsupported form 8007 without zero-filled stats; explicitly replace drafts; open source disclosure with Enter. This was a Vite development fixture, not a full production/scanner walkthrough. Its tracked equivalent is `tests/browser/profile-preview.html` (run dev, then visit that path); the executed copy was under ignored `.cache`. It imports no native scanner and replaces IndexedDB before mount; no actual browser inventory was read/overwritten. The temporary tab was closed, viewport reset and owned Vite session stopped.

Final visual scope: dark/light at 1440×1000, 390×844 and 320×800 with source details expanded. All six audits reported no document overflow, no effective active target below 44px and no scoped text-contrast failures (minimum 7.97 dark, 5.49 light). A 320px long-pin overflow found during review was fixed with local wrapping and rechecked; checkbox layout was adjusted locally. Console error query returned no entries. Ignored evidence: `.cache/profile-qa/dark-desktop.jpg`, `light-mobile.jpg`, `audit-results.json`. Solid-background audits exclude image/pseudo-element compositing, disabled controls and assistive-technology certification.

Scoped antislop gate: purpose is initializing the selected character model, without changing the accepted HSR identity or adding a dashboard; palette/type/art stay sourced and both themes work. Baseline/edited/manual labels, exclusions, placeholder fallbacks and named replacement actions reflect actual data/actions; numeric fixtures are explicitly synthetic. ENERGY 2 / RHYTHM 2 / MOTION 2 is retained, with no new animation. Native controls, keyboard disclosure/focus and responsive/target/contrast checks above establish the scoped craft evidence. Broader O-11f usability redesign, all-character kit mapping and owner approval are not claimed.

## O-11b character data, 2026-11-08

Implemented data retention only; automatic stat profiles and new character-first UI remain O-11c/f work. Local final-code verification: 55 Vitest tests in 17 files, 18 Node backend tests, strict typecheck and production build passed. Focused import/storage checks passed before the full suite. No dependency, asset, native pin/helper or UI changes; no browser walkthrough or real capture/UAC was run for this data-boundary change.

Synthetic shared schema-derived fixture covers equipped and unequipped roster entries, unresolved form/level placeholders, skill/Trace/memosprite/ability-version retention, equipped/unequipped Light Cones, decimal relic SPD and privacy projection. Checks cover both supported sources/InitialScan, absent versus empty roster, incomplete/legacy status, schema-1 load and explicit schema-2 migration, backup round-trip, invalid nested types/ranges/duplicates/provenance, and aborted or invalid writes preserving old data. Node projection checks strip nested unrelated fields and preserve missing reference sections; browser validation remains authoritative for numeric ranges. Existing comparison/team and cross-workflow tests still pass.

Raw progression presence is not verified mapping or account completeness. Actual roster completeness, stat matching and native capture cleanup remain owner-driven acceptance; no personal scan result was read. Exact-head CI remains an integration check when this branch is published, not a claimed local result.

## Verified baseline (before O-11b)

- O-04–O-08 used schema-derived synthetic fixtures for inventory, manual-profile math, bounded search, AV boundaries, independent backups and failed-write rollback. Production-browser walkthroughs exercised actual controls, Worker output, theme/layout and keyboard behavior. These are scoped observations, not real-account matching or full accessibility certification.
- O-09 setup downloaded and verified the pinned reader; production startup reached idle ready. Browser scan/discard/review flows used the non-capture synthetic harness. Real personal inventory was not substituted for test fixtures.
- Final pre-consolidation local runtime evidence: 50 Vitest tests, production build/strict typecheck and 17 backend tests passed. Windows fixtures parsed helpers and exercised harmless child processes with isolated mutexes; no test requested UAC or native capture.
- The Windows detached-launch regression was reproduced with a harmless marker script: detached PowerShell could exit 0 without running it. Hidden, non-detached launch plus explicit child/native waits fixed that path. After owner restart/retry, read-only runtime status reached **ready / Scan received**. The agent did not read the personal result or operate elevation prompts.
- PRs #16–#18 were merged before this task. PR #18's exact-head Windows/Linux CI run was `42282057786`; main merge baseline `96a74e8`. These runs cover prior runtime changes, not a new execution during document consolidation.

## Remaining acceptance

- Real inventory count/completeness, fractional stat precision and in-game stat matching are unverified.
- Actual browser replacement of the owner's scan was not observed by the agent.
- Real normal/timeout/cancel/shutdown Packet Monitor cleanup, native panic and broad game-version compatibility remain owner-driven checks. A result reaching the complete-output boundary does not establish them.
- Prior solid-background contrast/target/overflow audits exclude image/pseudo-element compositing, disabled controls, every browser and assistive-technology certification. No broad accessibility claim follows.
- The owner requested a simpler Comparison/Optimizer/Speed workflow; prior technical UI checks do not establish owner acceptance. O-11 implementation has synthetic coverage; owner acceptance remains pending. O-10 hosted Companion also remains unimplemented.

## Historical reports

Commit `3633aca` is the immutable pre-consolidation documentation snapshot. Git retains all source documents, detailed control walkthroughs, antislop gates, pins, numerical evidence, old branch ledgers and checkpoints. Inspect only the report needed:

```powershell
git show 3633aca:docs/VERIFICATION.md
git show 3633aca:docs/FIGMA_VERIFICATION.md
git show 3633aca:docs/IMPLEMENTATION_PLAN.md
git show 3633aca:docs/archive/SESSION_HISTORY_2026-11-07.md
```

For an old technical guide or other removed document use `git show 3633aca:docs/<original-name>.md`; this is a historical Git path, not a current filesystem link. The active documentation map is in [README](../README.md#documentation-and-contributing). Never treat a historical report as proof that a later modified head passed.

## Documentation consolidation, 2026-11-07

Scope: merge overlapping documentation, preserve O-10/O-11 plans and source/license records, replace historical report accumulation with Git references, and update navigation. Runtime changes are limited to the footer credit URL; the local HSR skill changes only its contract-document path. Upstream skill files and license payloads remain unchanged.

Completed: 38 local link/heading-anchor checks; all O-10a–h and O-11a–h entries; catalogue, font, skill and engine pins; historical Git lookup; obsolete-reference scan; contract-coverage review; staged whitespace; unchanged README setup code blocks; exact URL-only App diff; and no upstream skill/license/native/dependency changes. Project-owned tracked Markdown files decreased from 22 to 8, excluding skills. Removed-path mentions remain only in the intentional historical Git commands above. No application tests, build, browser, service or personal capture ran for this documentation/URL-only task.

The standard skill validator was attempted but could not import PyYAML in the available Python environment. An exact comparison against `3633aca` instead confirms unchanged frontmatter and instructions, with only the expected contract-path replacement. No validator pass or new skill behavior is claimed; no dependency was installed for this routing edit.
