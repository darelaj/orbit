# Orbit

A local Honkai: Star Rail relic workspace for PC players. Orbit is being built to inspect an entire relic inventory, compare six-slot builds, search stat targets, and explore action-value speed tuning.

## Scope

Orbit focuses on HSR relic inventory, same-profile comparison, panel-stat optimization and fixed-speed tuning on PC. Calculations and durable data stay in the browser; only an explicit local scan uses the bounded native reader. It has no account login, cloud sync, telemetry, gacha/check-in, auto-salvage, game memory access or game automation. Cross-game support, whole-team allocation and combat/DPS rotations are outside the current build. Character-first review and CV/stat target controls are implemented. Baseline catalogue profiles cover three reviewed characters. The simplified speed editor is implemented; expanded character coverage and broader acceptance remain pending.

## Current status

English is the primary interface language, including scanner guidance, accessibility labels, error states, and document metadata. Familiar HSR character, relic, set, and stat names are preserved.

The React/TypeScript/Vite application is built around the HSR relic screen: a character with their six relics in orbit, a visual relic grid, and a selected-item inspector. It started from the owner's Figma file and no longer follows that layout strictly. Both light and dark themes retain the local preference. On smaller screens, detail opens in a native dialog, with a full-height layout on mobile.

Without a saved personal inventory, the app opens with eight clearly labeled synthetic demo relics. Saved inventory restores from IndexedDB on reload. Search by name/set/main stat, filter by slot or locked/unlocked status, and sort by equipped-first or either slot direction. Equipment selection keeps the current filters; Show selected relic clears filters when the selected item is hidden. Reset filters restores the default collection/order. Exit demo opens the empty workspace; Open demo or Explore demo restores the example. Selection, filters, and sorting reset on reload; demo items are not saved as a personal inventory.

Scanner inventory import and catalogue inspection are available (O-04). Manual-profile A/B build comparison is available (O-05). Relic optimization (O-06) and fixed-speed team tuning (O-07) are available. The design is documented in [DESIGN.md](DESIGN.md#current-direction-2026-12-24). See [browser verification](docs/VERIFICATION.md) and [asset sources/notices](docs/SOURCES.md#asset-and-font-sources).

O-08 synthetic cross-workflow acceptance is complete, with independent storage/rollback checks and scoped production-browser verification. Real-account export/stat matching and user visual approval remain unverified. See the [implementation plan](docs/PLAN.md) for feature acceptance criteria and the [resume checkpoint](docs/SESSION_STATE.md) for the latest verified work.

## Import your inventory

On Windows x64, start with `npm.cmd start`, open **Scan inventory from HSR**, and follow the preparation text. Stay on the game's **Click to Start** screen, choose **Scan inventory**, approve the Windows Administrator request, then enter HSR when the scanner is listening. Orbit manages Reliquary internally; you do not need to launch a separate scanner or locate a JSON file. The ordinary web server stays under your normal user.

The result opens by itself when the scan is done. Check the count, then choose **Replace inventory**; nothing is saved before that. When both the saved and the new inventory come from Reliquary, the summary also counts new and missing relics. **Discard scan** drops its result and waits for the native process to finish its five-minute capture window; it does not force-kill capture. Closing the panel leaves the job running. Reconnect can recover the current runtime job after a reload. Unread scan results expire after five minutes. A missing/partial/unsupported export leaves your prior inventory untouched; after a game update, the scanner may need a newer release first.

**Already in the game?** The game sends the relic list only at login, so something must be listening then. Keep [Reliquary Archiver](https://github.com/IceDynamix/reliquary-archiver/releases) open from login and choose **Get from Reliquary** at any time to preview your current relics without logging out. If Reliquary was not open, log out and in once. Its port must stay at 23313. Reliquary shares this data without a password, also on your local network.

Without the local server, the same panel offers a PowerShell command. It runs [`public/scan.ps1`](public/scan.ps1), then **Paste scan** brings the result into Orbit. It still needs the Windows PC that runs HSR and one Administrator prompt. It uses the newest compatible Reliquary release; set `$env:ORBIT_SCANNER_AUTO_UPDATE = 'off'` in that PowerShell window first to use the version reviewed with Orbit.

### Scanner updates

While Orbit runs from `npm.cmd start`, it checks the official Reliquary releases on GitHub at startup, every six hours, and after a scan fails because the game version is unsupported. A newer release is downloaded, checked against GitHub's published size and SHA-256, and used for the next scan. **Check for updates** does this on demand. If a new version crashes or returns an unusable export before its first successful scan, Orbit goes back to the previous version and automatic checks skip the broken one. **Use previous version** does the same by hand, and **Check for updates** tries the skipped version again.

Updated releases have not been reviewed by Orbit, and the scanner runs as Administrator during a scan. You are trusting the Reliquary publisher on GitHub. To stay on the reviewed version, set `ORBIT_SCANNER_AUTO_UPDATE=off` before starting Orbit; an update already installed stays active until you delete `.cache/scanner/engine.json`.

Setup/checksum, synthetic process/API tests and UI import flows are verified. An owner retry reached Scan received after the Windows launch fix; inventory completeness/precision, browser replacement and real capture cleanup remain pending. This does not establish compatibility with every game version.

Use **Import scanner JSON or Orbit backup** to choose a Reliquary Archiver or Kel-Z HSR Scanner export (source schema 4). Check the relic count, then choose **Replace inventory**. Cancel keeps your existing collection. Validation or storage errors also leave it unchanged. Limit: 20 MiB and 10,000 relics.

**Show loadout** switches the equipped character shown above the collection, and **Improve this build** opens that character in Comparison. Sort by level, SPD substat or CRIT substats. Search by set, main stat, owner or scanner ID; filter slot and equipment/lock/discard status. The collection uses 48-item pages. Select an item to see active, preview and reroll substats separately. Displayed stats are rounded to at most three decimals; **Source & precision** shows the stored values. OCR cannot reveal hidden SPD decimals. Known set/slot combinations show local icons and item names. Main-stat amounts are derived from a pinned catalogue and labeled in details. Character names come from the export; missing references retain their IDs with warnings. Additional filters cover set, main stat, rarity, minimum level, and equipped character. Import time is preserved in backups; legacy backups show when that time is unavailable.

Use **Download backup** before clearing browser data. Re-import that file through the same picker. Inventory stays in IndexedDB in this browser profile and origin; it is not synchronized to GitHub or another device. Demo selection never replaces your saved inventory. Supported relic, character progression and Light Cone fields are retained, not account/gacha/material data. New inventory backups use schema 2; schema-1 backups still import. Legacy backups cannot recover discarded progression: rescan or reimport the original scanner file. Automatic stats cover 98 of 99 character forms; the rest are entered manually. Real-account item/stat matching remains unverified.

## Compare two builds

Open **Comparison**, pick someone under **Your characters**, check the Light Cone, then choose **Load character**. This fills level/ascension bases, baseline CRIT/ERR and unlocked minor Traces for every character except Welt, whose enhanced Traces grant different stats. Enhanced kits change abilities, which are not modeled. Missing/ambiguous Light Cone data requires an explicit choice. **Enter stats manually** works for anyone; fill in **Base stats** afterwards. Switching edited drafts offers **Save draft**, **Discard changes** and **Cancel switch**; failed saves prevent the switch.

**Base stats** keeps base inputs and **Extra stats** out of the main workspace. Zero means no contribution, not a guessed default; catalogue corrections must not be counted twice. Editing a loaded character labels it **Edited stats**. Reimport cancels pending initialization and resets the Light Cone choice while preserving existing profile/loadout snapshots, labeled as reference data rather than current equipment.

The reference stays fixed while editing **Candidate** using **Choose [slot]**. Key stats, target gaps and changed slots lead; **All stats** reveals the full table and Build CV. Missing slots stay explicitly partial. **Use candidate as reference** labels that snapshot **Reference build**; **Restore current equipment** reloads the imported reference without changing the candidate. **Reset candidate** copies the reference. Static set properties use the pinned model; conditional effects, major Traces, Eidolons, Light Cone passives and combat/DPS remain excluded.

Save up to 20 named comparison snapshots locally. The same name replaces that saved pair. Snapshots retain the shared profile, both relic loadouts and precision across inventory imports; switching views keeps unsaved drafts during the session. Reload requires loading a named snapshot. **Download builds backup** exports saved pairs, separately from inventory backups. Restore uses a validated preview and explicit replacement. Back up both files before clearing browser data. Backups from the current data version, and from earlier versions whose values are unchanged, can be restored. Others fail visibly rather than silently recalculating.

## Optimize relics

Choose **Find upgrades** or open **Optimizer** with a valid profile and imported inventory. Select **CRIT value (CV)**, **One stat**, or **Reach minimums, then maximize**. The latter requires at least one minimum: e.g. Minimum SPD 134, then maximize CRIT DMG. Additional minimums stay mandatory; extra SPD earns no ranking bonus for a different objective. Goals and filters are remembered separately per character during the session.

The default pool contains unequipped relics and this character's equipment. **Borrow from other characters** is opt-in; results identify borrowed pieces. Locked relics are included and discarded relics excluded initially. Optional Cavern/Planar requirements are basic controls; **Advanced search settings** contains budgets, maxima, eligibility overrides, per-slot main stats and scanner-ID exclusions. Missing slots or invalid constraints disable **Find builds** with a reason.

Results show target attainment, objective/stat deltas and changed-slot counts using the same profile. **Relic details** reveals active substats and IDs. CV is `2 × CRIT Rate + CRIT DMG` including profile/main-stat/static-set contributions; it is not a universal grade, community percentile or DPS measure.

**Exact** enumerates the entire filtered pool only when it fits the budget; otherwise it reports the required count and offers an explicit **Use quick search** choice. **Quick search** uses limited deterministic sampling spread across every slot, up to the budget. It can miss feasible/better builds and makes no global optimality claim. **Search details** shows counts and invalid examples; only the best ten computable results are retained. No-result sampling does not prove infeasibility.

**Cancel search** terminates the Worker. Input, inventory, character/profile and view changes invalidate results. **Compare build** copies the selected result into Candidate while retaining the reference. **Save candidate** persists both loadouts/profile explicitly; loading labels them **Saved build**, not live game state. Saved builds and their independent backup/restore controls are under **Saved builds and backups**. Search settings/results are session-only. Conditional effects remain excluded and OCR SPD uncertainty still matters near thresholds.

## Tune team speed

Open **Speed tuning** to see opening actions and named per-cycle counts. New teams start empty; **Load example team** explicitly loads four illustrative 100-SPD members, not game data. Choose a member to edit its name, base SPD and panel SPD. Names of known characters are suggested, show their icon and offer **Use base SPD**. All four members need valid inputs before results or saving are available. The action timeline sits with the team results. **Speed details** contains additional percentage/flat SPD, initial advance, provenance, the threshold helper and chronological ledger. Percentage buffs scale character base SPD; do not count bonuses already in panel SPD twice.

Load a complete, valid Candidate in Comparison. **Use candidate SPD** opens a snapshot preview; choose **Replace member**, then **Confirm replacement**, or cancel with the button/Escape. No target is preselected and nothing changes before confirmation. Replacement copies full-precision base/panel SPD and provenance, resets extra buffs/advance, and selects that member for editing. Later candidate/inventory changes do not update the team. Editing copied base/panel SPD marks its source as manual; editing extra buffs alone retains provenance. OCR/unknown/manual precision limits remain disclosed.

Cycle 0 lasts 150 AV and later cycles last 100 AV. Advance affects the first action only; the later interval remains 10000 / effective SPD. Exact ties use member order. Cycle-end actions belong to the ending cycle with a 1e-9 AV numeric tolerance. The chart uses named/numbered lanes and action markers; per-cycle counts and a 50-row paginated chronological ledger provide numeric values. On narrow screens, the chart/tables scroll inside their own focusable regions (arrow keys supported).

Limits are 1–20 cycles, four members, finite inputs within ±1,000,000, positive base/panel/effective SPD and 0–100% initial advance. More than 2,000 actions is rejected rather than truncated. The unbuffed target helper retains fractional thresholds (two actions in cycle 0 require about 133.333… SPD). Repeated/mid-turn advance, changing buffs, delay, summons, ultimates and SP economy are not modeled.

**Save team** explicitly saves one configuration locally; it restores on reload. **Team backups and reset** contains export, restore and **Clear team inputs**. Export includes current valid inputs, even unsaved edits. Restore validates a schema-1 file (maximum 16 KiB), previews replacement and writes before changing current inputs; failed writes retain the draft. Clear returns the session to empty inputs without changing the saved team. Controls are disabled during storage operations. Inventory, comparison and team backups remain separate files.

## Requirements

- Node.js 22.12.0 or newer. Development has been verified on Node.js 24.16.0.
- npm; the package manager version is recorded in [package.json](package.json).
- Git to clone the repository.
- A modern desktop browser.

Internet access is needed to clone the repository and download dependencies. No game account credentials or environment variables are required to run the current application.

## Run locally on Windows

`npm.cmd start` builds and serves Orbit on the same origin and downloads the Reliquary scanner into the ignored cache on Windows x64, then [keeps it up to date](#scanner-updates). First launch needs access to GitHub; later launches verify the cached copy. Capture stays idle until you choose Scan inventory. `npm.cmd run scanner:setup` restores/verifies the engine without running it. See [the scanner contract and upstream MIT notice](docs/TECHNICAL.md#scanner). No global PowerShell policy change is needed; the helper uses a process-scoped policy. `npm.cmd run dev` and `npm.cmd run preview` remain frontend-only.

Open PowerShell and clone the project:

```powershell
git clone https://github.com/darelaj/orbit.git
cd orbit
npm.cmd ci
npm.cmd start
```

For an existing checkout, run commands from its repository root. If dependencies are already installed and unchanged, start with npm.cmd start; npm.cmd ci is not needed on every launch. Stop any running Orbit dev/preview/runtime/test-watch process before reinstalling dependencies. On other shells/platforms, use npm in place of npm.cmd. Integrated capture requires Windows x64 and its Packet Monitor; manual JSON import works elsewhere.

Open [http://127.0.0.1:4173](http://127.0.0.1:4173). Keep the terminal running. Ctrl+C closes the runtime and drains an active scan before exit; close a pending Windows permission prompt if necessary. For UI development, use npm.cmd run dev instead to get hot module replacement; it displays scanner-runtime guidance rather than launching capture. Stop one server before starting another.

The scripts deliberately bind to loopback and use a fixed port. If port 4173 is occupied, stop the existing Orbit dev/preview process or choose a different port explicitly. Do not terminate an unrelated process to free the port.

### Windows dependency recovery

If PowerShell reports that npm.ps1 cannot run because scripts are disabled, use npm.cmd for the commands in this README. Changing the execution policy is not required.

If npm.cmd ci fails with EPERM / unlink on a native .node file such as rolldown-binding.win32-x64-msvc.node, a running Orbit process may still have the file loaded. Stop Orbit with Ctrl+C in the terminal that launched it, including any Orbit process started by an IDE or agent. A failed clean install can leave dependencies incomplete, so a subsequent 'vite' is not recognized error does not mean Vite needs a global installation.

After stopping those processes, run from the repository root:

```powershell
npm.cmd ci
```

Wait for a successful exit before starting the app:

```powershell
npm.cmd run dev
```

As described in the [npm ci documentation](https://docs.npmjs.com/cli/v11/commands/npm-ci/), a clean install removes the existing node_modules directory before installing from the lockfile. Keep package-lock.json when recovering. If EPERM persists after Orbit has stopped, check the error's named file for another process lock or a permissions/security-software issue before retrying.

### Scanner fails before the Administrator prompt

Use `npm.cmd start` for scanning. After updating scanner code, stop the old runtime with Ctrl+C and restart it; reloading the browser alone does not reload the Node process. Earlier versions started Windows PowerShell with a detached process flag that could exit successfully without executing the helper. The current launcher uses a hidden, non-detached process and explicitly waits for the elevated helper.

Failure messages now identify the stage without exposing local paths: `[engine:ENOENT]` means the cached engine is missing/unreadable (stop Orbit, run `npm.cmd run scanner:setup`, then restart); `[status:ENOENT]` means the helper returned without a status file; `[helper:20]` means elevation was cancelled; `[helper:21]` means Windows could not request elevation; `[helper:23]` means worker bootstrap exited unsuccessfully. Report the complete message when a retry still fails. Windows may not show a new elevation prompt when the launching process is already elevated.

## Build and preview

Create the production build:

```powershell
npm.cmd run build
```

The build type-checks the project and writes bundled files to dist/. To inspect that build, stop the dev server first, then run:

```powershell
npm.cmd run preview
```

Open [http://127.0.0.1:4173](http://127.0.0.1:4173) again. Development and preview cannot run on that port simultaneously. Preview serves the existing dist/ build; rebuild after changes if you want an updated production preview.

## Development commands

| Command | Purpose |
| --- | --- |
| npm.cmd ci | Install the exact dependency versions from package-lock.json |
| npm.cmd start | Build and run the local web app with integrated scanner support |
| npm.cmd run scanner:setup | Download/verify the reviewed Windows engine without running capture |
| npm.cmd run data:update | Regenerate game data and icons from the commit in `scripts/pin.mjs` (needs Python with Pillow) |
| npm.cmd run dev | Start the loopback-only Vite development server |
| npm.cmd run typecheck | Run strict TypeScript checks without emitting files |
| npm.cmd test | Run Vitest plus the synthetic Node scanner/API suite |
| npm.cmd run test:scanner | Run only the synthetic Node scanner/API suite |
| npm.cmd run test:watch | Run tests in watch mode during development |
| npm.cmd run build | Type-check and build the production bundle |
| npm.cmd run preview | Serve the existing production build locally |

Use npm.cmd in Windows PowerShell when script execution policy blocks npm.ps1. After dependency changes, commit package.json and package-lock.json together. A README-only change does not require reinstalling dependencies or rebuilding the application.

## Architecture

### Implemented foundation

Orbit uses React + TypeScript, built by Vite. The local Node runtime serves the production app and manages one native scan; Vite dev/preview are frontend-only alternatives. React owns interaction state, pure domain modules own calculations and validation, a module Worker runs relic search, and IndexedDB stores inventory, comparison snapshots and team settings. No account system or remote database is required.

```mermaid
flowchart LR
    React["React browser UI"] -->|"Same-origin scan controls"| Runtime["Node on 127.0.0.1:4173"]
    Runtime -->|"Elevated one-shot helper"| Native["Pinned Reliquary reader"]
    Native -->|"Temporary export"| Runtime
    Runtime -->|"Required fields only"| React
    React -->|"Validate and confirm"| Store["Browser IndexedDB"]
    React --> Worker["Optimizer Web Worker"]
```

The current source layout is:

```text
orbit/
├── src/
│   ├── main.tsx              React entry point
│   └── app/
│       ├── App.tsx           Shell, demo filters/selection, native dialogs
│       ├── Equipment.tsx     Relic cards, detail, image fallback
│       ├── Workspace.tsx     Character equipment, filters, scanner guide
│       ├── demo.ts           Explicitly synthetic item fixtures and slot types
│       ├── ui.tsx            Shared Tailwind controls and icons
│       ├── theme.ts          Theme selection and preference persistence
│       ├── styles.css        Tailwind import, font, light/dark theme tokens
│       └── App.test.tsx      Theme, filtering, selection, empty and image-error flows
├── src/domain/               Inventory, comparison, optimizer and speed math
├── src/features/             Inventory/scanner, comparison, optimizer, speed UI
├── src/storage/              Independent IndexedDB workspace records/backups
├── src/workers/              Optimizer protocol and module Worker
├── server/                   Loopback API, scan lifecycle, Windows helpers/pin
├── scripts/setup-scanner.mjs Pinned engine provisioning without capture
├── tests/                    Cross-workflow, native-adapter/API and browser QA
├── public/assets/            Game images, Figma SVGs, local fonts, source notices
├── docs/                     Product contracts, architecture, planning, checkpoints
├── .agents/skills/           Pinned project skills and HSR integrity guidance
├── AGENTS.md                 Repository operating instructions
├── DESIGN.md                 Revised HSR-inspired design brief
├── index.html                HTML entry point
├── vite.config.ts            React/Vitest configuration
├── tsconfig.json             Strict TypeScript configuration
├── package.json              Scripts and pinned dependencies
└── package-lock.json         Reproducible dependency graph
```

The theme is stored under the versioned localStorage key orbit:theme:v1. If no saved choice exists, Orbit follows the browser's system preference. Changing hostname, port, or browser profile changes the storage origin; clearing browser data removes the saved preference.

Icons for all 99 character forms are bundled and used in the picker, relic cards, search results and team list. Large portraits load from pinned GitHub CDN URLs for the same 99 forms. The demo, the loadout shown in Inventory and applied comparison/optimizer profiles use that identity, not an editable profile name. When a portrait cannot load, the bundled icon takes its place; unknown IDs show Artwork unavailable. Calculations are unaffected. Saved manual profiles retain their explicitly selected character ID; legacy snapshots without identity do not guess art from a name. Relic icons, Figma icons and fonts remain local. [Sources, notices and remote request scope](docs/SOURCES.md#remote-character-portraits) describe the provider, pin and coverage; artwork coverage does not expand automatic stat-profile support.

### Feature architecture

The implemented layers are:

| Layer | Responsibility |
| --- | --- |
| React feature views | Inventory filters/details, A/B loadouts, optimizer controls/results, team timeline |
| Node runtime and native helper | Same-origin scanner controls, verified engine and its updates, one elevated scan, temporary export projection/cleanup; no durable server inventory |
| Pure TypeScript domain modules | Implemented export validation/normalization; implemented manual-profile build calculations; implemented bounded optimizer; implemented bounded action-value math |
| Module Web Worker | Implemented bounded optimization with progress, cancellation, and stale-result protection |
| Versioned IndexedDB records | Implemented inventory, comparison/profile snapshots and speed-team configuration |
| Game-data catalogue | Explicitly sourced/versioned constants with visible handling of unknown records |

The import flow is file or integrated-scan JSON -> complete browser validation -> preview -> atomic IndexedDB persistence -> React views. Invalid input preserves the previous valid inventory. Search runs off the main thread so controls remain responsive.

Calculations and durable inventory storage stay in the browser. Native scanning briefly writes an export and info-level process output under ignored .cache/scanner/runs, forwards only supported inventory/reference fields, then removes the run files. It requests no packet file or trace log. Normal cleanup errors are visible; crash leftovers older than ten minutes are cleaned on startup. No cloud sync or account login is planned. See [technical contracts](docs/TECHNICAL.md) for boundaries and verification limits.

## Automated verification

[Verify Orbit](.github/workflows/verify.yml) runs clean install, typecheck, tests and build for pull requests and main on Linux/Windows with Node 24. Official checkout/setup-node actions are pinned to verified commit SHAs, with read-only repository permission. Local Windows commands remain npm.cmd run typecheck, npm.cmd test and npm.cmd run build. Vitest/JSDOM covers the app with fake IndexedDB; Node tests cover synthetic native adapters and real loopback HTTP. Windows also parses both helpers with PowerShell 5.1. CI never installs/runs the native reader, opens UAC or captures game traffic. Production-browser evidence and its limits are recorded in [VERIFICATION.md](docs/VERIFICATION.md).

Keyboard **Skip to content** focuses the current workspace without changing its route. Disclosure controls retain at least a 44px click area. These fixes came from acceptance testing, not from a claim of complete accessibility certification.

## Inventory source

Full-inventory inputs are schema-4 JSON exports from [Reliquary Archiver](https://github.com/IceDynamix/reliquary-archiver) or [Kel-Z HSR Scanner](https://github.com/kel-z/HSR-Scanner). Orbit also manages a pinned Reliquary reader through its integrated Windows workflow. The engine reads login traffic, while Orbit validates the completed export and keeps browser persistence unchanged. No game memory reading or game automation is implemented.

Enka UID lookup supplies public showcase data and cannot provide every unequipped relic. OCR exports also cannot recover hidden SPD decimals, which matters for close speed thresholds. The importer preserves provenance and precision as described in [inventory contract](docs/TECHNICAL.md#inventory-and-storage).

No personal inventory, game credentials, or packet captures are included in this repository.

## Deploy with Coolify

The [`Dockerfile`](Dockerfile) builds Orbit and serves it as a static site with nginx. There is no database, volume or environment variable: every visitor's data stays in their own browser. The one-click scanner in `server/` is not included; visitors use **Get from Reliquary**, the PowerShell command or a JSON import.

1. In Coolify, add an application from this GitHub repository and choose the branch to deploy.
2. Set **Build Pack** to **Dockerfile**, **Base Directory** to `/` and **Ports Exposes** to `80`. Do not use Nixpacks: `npm start` runs the local scanner server, which accepts only `127.0.0.1`.
3. Set a domain that starts with `https://`. Use a domain or subdomain, not a subfolder. The copy and paste buttons and the Reliquary link need HTTPS.
4. Deploy. Then open the site, and run `irm https://your-domain/scan.ps1` without `| iex` to check that the script is shown as text.

Saved data belongs to one address. To move from `127.0.0.1`, download the inventory, builds and team backups there and import them on the new site.

## Documentation and contributing

The [hosted website and Windows Companion plan](docs/PLAN.md#o-10-hosted-website-and-windows-companion) describes the Companion option. The Companion is planning only: there is currently no installer or hosted-to-local pairing. The local scanner commands above remain the implemented workflow.

Read only the document and section needed for the task:

| Document | Purpose |
| --- | --- |
| [AGENTS.md](AGENTS.md) | AI workflow, relevant skills and verification rules |
| [DESIGN.md](DESIGN.md) | HSR/Figma direction, both themes and source-frame decisions |
| [docs/PLAN.md](docs/PLAN.md) | Implemented milestones, remaining acceptance and deferred O-10 roadmap |
| [docs/TECHNICAL.md](docs/TECHNICAL.md) | Architecture, imports/storage, math/search, scanner and test contracts |
| [docs/SOURCES.md](docs/SOURCES.md) | Asset/font/catalogue/scanner sources, skill pins and notices |
| [docs/VERIFICATION.md](docs/VERIFICATION.md) | Evidence summary, pending acceptance and historical Git references |
| [docs/SESSION_STATE.md](docs/SESSION_STATE.md) | Short current handoff; replace rather than append history |

Historical reports remain in Git. Keep one maintained location per subject; link to its section rather than adding another Markdown guide or copying the same contract. Skills and their upstream resources remain separate.

Use a branch per coherent task and focused commits. Integrate through a PR after the relevant checks pass, verify the merge, then delete the source branch remotely and locally. Preserve task history in the commits and PR.

Update this README in the same task when setup requirements, runnable commands, supported workflows, architecture boundaries, storage behavior, or current feature availability changes. Keep planned behavior labeled as planned and link to detailed contracts instead of duplicating them.
