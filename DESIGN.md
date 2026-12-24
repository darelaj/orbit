# Orbit design brief

Status: O-03b implements the owner's Figma reference with the approved review revisions. The earlier O-03a layout is superseded. The synthetic demo remains separate from O-04a personal inventory import. Imported items use the same panel/grid/theme language with catalogue-derived main stats and sourced local set/slot icons; unknown sets keep textual identification; no unrelated artwork is substituted. Manual-profile calculation and A/B comparison are implemented in O-05; optimization is implemented in O-06 and the fixed-speed timeline is implemented in O-07. See the Figma implementation reference below for source frames/deviations and docs/VERIFICATION.md for executed checks.

## Current direction, 2026-12-24

The owner rejected the indigo/brass orbit layout, chose this "showcase" direction from three mockups, and asked for Tailwind instead of handwritten CSS. This section supersedes the Figma palette, type roles, radii, icons and page composition below; interaction, wording, precision and accessibility contracts still apply.

- **Signature:** a full-width violet banner with the character's name at up to 92px and their splash art, then six large relic cards. Fewer relics fit on screen, on purpose.
- **Palette:** violet `#5b2be0` and yellow `#ffd84a` are the same in both themes. Yellow means selected, changed, waiting for a decision, or the main action on violet. Pages are lavender `#f2f0fa` or plum `#150d26`; cards are white or `#221738`. Flat rarity colors sit only behind relic art.
- **Type:** Bricolage Grotesque for everything, 400 to 800, tabular figures in tables, 12px minimum.
- **Shape:** banners 32px, panels 28px, cards 24px, inputs 16px, buttons and tabs as pills. No shadows, gradients, side stripes or uppercase labels.
- **Banner numbers:** Inventory adds up SPD, CRIT and ATK % from equipped relics only and says so. It never shows full character stats, which need a loaded profile.
- **Portrait row:** one scrolling row picks a character in Inventory and the build pages.
- **Secondary panels:** scan, setup, base stats and saved builds are pills in a row; an opened one becomes a full-width panel below.
- **Comparison:** both builds line up slot by slot; changed slots turn yellow. **Optimizer:** goal panel beside ranked results. **Speed:** timeline, then results, then four member cards.
- **Details:** equipped relics open in a dialog. The side panel belongs to the collection and is replaced by the dialog below 1100px.
- **Code:** utilities live in the markup. `src/app/ui.tsx` holds shared controls, `src/app/styles.css` only the font, tokens and a small base layer.
- **Wording:** short, plain sentences that say what happens next. Say Orbit's data, base stats and builds rather than catalogue, profile and snapshot.
- **Numbers:** display rounds to three decimals; Source & precision keeps exact values.

## Decisions from the owner

| Topic | Accepted direction |
| --- | --- |
| Main inspiration | HSR character and relic screens: visual equipment, statistics beside the selected item |
| Information density | Balanced: relics stay visual and key numbers remain easy to compare |
| Artwork | Real character artwork and splash art may be a major part of the interface |
| Workspace | Top navigation, wide working area, details in a side panel |
| Motion | Short panel and selection transitions; numeric information remains stable |
| Themes | Fully working dark and light modes |
| Interface language | English, including accessibility labels and metadata; supersedes the Figma reference's Indonesian copy |
| Process | Antislop DURING, applied while planning and implementing |

The owner supplied [the Orbit Figma file](https://www.figma.com/design/pVMHEP3S3rp9vMRIlfoeUp/Untitled?node-id=2-2698) and authorized implementation with the review revisions. This supersedes the earlier palette/type proposals. Keep the Figma identity while reducing excess vertical space and completing interaction states; the Figma canvas itself was not edited.

## Design read

An HSR equipment-analysis workspace for PC players: cinematic character presence around a clear relic interface. ENERGY 2 / RHYTHM 2 / MOTION 2. Here MOTION 2 means short user-triggered transitions, not scroll reveals or continuous animation.

The inspiration should be recognizable from equipment composition, rarity treatment, selected-state framing, character art, and stat alignment. Color alone is insufficient. Artwork cannot cover controls or make measurements harder to scan.

## What changes from the rejected shell

- Replace the generic empty rectangle with an equipment-oriented import state that explains what will fill the workspace.
- Replace the table-first visual assumption with a relic grid and selected-item side panel. A compact list remains an optional useful view, not the sole identity.
- Give character context and the six equipment slots a clear compositional role. No marketing hero or slogans above the work area.
- Use characterful, moderately condensed headings and restrained game-style framing. Body copy and measurements stay legible.
- Keep navigation at the top and the work area wide. No permanent left navigation rail.
- Remove generic four-metric overview rows, decorative status lights, and unrelated dashboard charts.

## Identity, artwork, and motifs

Orbit is an equipment workbench situated in HSR's visual world. Its recurring motif is the six-slot loadout: a selected relic, its slot, and its contribution to a build. Repeated slot positions and aligned measurements connect inventory, comparison, and search results.

Orbit remains a text wordmark. The owner authorized game artwork, not an invented logo or fabricated character art. Use actual game imagery from documented sources. Do not generate imitations of relic icons or portraits and present them as official assets.

Use selected-character artwork as a contained visual anchor. Show art for the character being inspected or optimized, not a random decorative character. If no character is selected, item content leads and the art area stays absent or shows an honest empty state. Record asset URLs, source, and any redistribution notices before committing files.

## Figma palette and typography

| Role | Dark | Light | Purpose |
| --- | --- | --- | --- |
| Page | Midnight #10151E | Warm ivory #F1EDE4 | Frame equipment and artwork |
| Panel | Blue slate #181F2B | Near-white #FAF7F0 | Keep numerical content on opaque surfaces |
| Selected surface | Warm slate #29271F | Pale gold #EEE4CF | Distinguish selection and active controls |
| Primary text | Ivory #F0F2F5 | Ink #242A32 | Stable reading contrast |
| Secondary text | Pale gray #AAB5C5 | Gray #60656C | Readable labels; light token darkened from Figma #646970 for selected-surface contrast |
| Main accent | Muted gold #CFB47B | Dark gold #80612B | Primary action, equipment annotations, selected framing |
| Structural color | Ice blue #9CCBDD | Deep blue #285F75 | Slot context and timeline guides, used sparingly |

These tokens are not an accessibility certification. Scoped text-pair checks are recorded in docs/VERIFICATION.md. Neutrals plus gold and one cool focus color form the palette. Timeline actors also need names/lane numbers rather than extra hues alone.

Avoid neon cyan, purple gradients, glowing background orbs, and starfield wallpaper. A quiet image fade may protect reading contrast, with a defined boundary and purpose. It must not turn every panel into glass.

Use the Figma families: Rajdhani Semibold for headings/main measurements, Inter for controls and prose, and IBM Plex Mono for aligned substat values. Latin WOFF2 subsets and SIL Open Font License notices are bundled locally; system fonts cover unsupported glyphs. The text wordmark follows the supplied ORBIT treatment.

No external font CDN at runtime. Record the source and license before bundling a font.

## Surfaces and interaction language

Mostly opaque panels, a restrained radius scale (controls 4px, item panels 6px, dialogs 10px), and shadows only for dialogs/drawers. Short corner brackets or cut-corner framing may identify a selected relic or active loadout. Do not outline every object with decorative geometry.

Use actual relic/set/character assets where relevant. Stat labels do not need an icon each. Level/rarity annotations may use gold because they communicate equipment information. Do not put decorative arrows on every action or add capsule badges above page titles.

## Desktop and responsive composition

Top bar: Orbit text name, implemented workspace destinations, theme control, import/backup actions. An inventory context row shows source, import time, actual counts, and precision because they affect the player's decisions.

At wide desktop widths, use a flexible work area and a 320-380px detail panel. At intermediate widths, detail becomes a drawer. At narrow widths, retain top navigation and a single-column equipment flow; the document itself never overflows horizontally.

O-03b uses a contained horizontal character banner above the collection, six compact equipment selectors, four relic columns at 1440px, and a 344px inspector. Mobile uses compact single-column cards with two-column substats and a full-height native detail dialog. The banner, slot controls, and filters must leave the first card visible at a 390x844 viewport. Full stat labels and four active substats remain present.

Equipment selectors choose the equipped example without changing filters or sort. Slot/status controls filter independently; sort supports equipped-first and both slot directions. If selection is outside a nonempty filtered list, show a clear-reset action. Inspector position follows the visible sorted results, or states Di luar hasil. Reset and exit-demo controls remain available. Source/precision text is progressively disclosed; credits belong in the footer.

The four requested destinations are Inventory, Perbandingan build, Optimizer, and Speed tuning. Add links only when their views work. Use links for navigation and buttons for actions.

## Inventory

Primary decision: which relic should the player inspect or try in a build?

The main area contains filters and a balanced relic grid. Each cell shows a real item/slot image, set, level, main stat, four active substats, and equipment/lock/discard state. Values remain visible without hover. Repetition is appropriate because cells represent equivalent equipment objects.

Selecting an item updates the right panel without moving the grid. The panel contains the complete stat breakdown, active versus preview/reroll stats, identity, current owner, and an action to use the relic in loadout B. Selection has a visible frame and accessible state text.

Show the actual result count. Supported filters include slot, set, main stat, level, rarity, equipped state, lock/discard, and text search. Use pagination or virtualization for thousands of items.

First run gives a real JSON import action and scanner instructions. A synthetic demo is explicitly labeled; it never resembles an invented personal account or UID.

O-09 adds a collapsed **Scan inventory from HSR** panel above the existing import toolbar. It reuses the opaque surface, 6px panel radius, Rajdhani/Inter hierarchy and gold primary action because scanning is an inventory acquisition action, not another destination. Its disclosure keeps preparation text away from relic inspection. Show one textual native-job state, real errors and a Review scan action; use no simulated percentages, decorative terminal, new artwork or recording pulse. Polling can continue while the panel is collapsed; explain that collapsing does not stop capture. Keep the existing ENERGY 2 / RHYTHM 2 / MOTION 2 dials and stable numeric content. Scan preview shares the existing explicit replacement controls.

## Build comparison

Primary decision: what changes when switching from A to B?

Make selected-character artwork a major anchor beside the equipment workspace, contained in its own area. Crop art with reserved space or opaque surfaces for labels. It must not reduce the editors or stat ledger to a small afterthought.

Show consistent six-slot loadouts: Head, Hands, Body, Feet, Sphere, Rope. A remains the reference and B is editable. Align A, B, and signed delta columns. Baseline values do not animate while B changes.

Prioritize SPD decimals, the selected objective, and relevant thresholds. Show profile inputs, manual corrections, static set effects, and excluded mechanics. Saved loadouts retain snapshots/identities according to the import contract.

## Optimizer

Primary decision: which legal candidate meets the target?

Use compact controls beside wide results. Portraits supply character context; objective and real search status lead during a run. Each result contains six small relic cells, key stats, constraint status, and a compare action.

Name the objective and its scope. ATK/CRIT index is not DPS. Expose supported bounds, set requirements, exclusions, and search settings. Real progress and an immediate cancel action replace decorative activity.

Disclose exact versus heuristic search, the candidate pool, and evaluated counts. No-results text distinguishes exhaustive infeasibility from a heuristic that found no legal build.

## Speed tuning

Primary decision: who acts when, and does the order meet the cycle target?

Up to four named members can use portraits for recognition. The main visual is the AV timeline: cycle boundaries, named lanes, numbered actions, timestamps. Lines carry calculation meaning; they are not a decorative background grid.

Keep a numeric event list alongside/below the visual. Use matching names and order. Art supports identification without competing with thresholds.

Place fixed-speed/buff/initial-advance assumptions near controls. Carry the source precision from build comparison and show OCR uncertainty near boundary-sensitive results.

## O-11a character workflow specification

Specification completed 2026-11-07 for O-11b–h implementation. These are future interaction contracts, not implemented screens or owner visual acceptance. Preserve the Figma palette/type, ENERGY 2 / RHYTHM 2 / MOTION 2, local sourced artwork and both themes. This section supersedes the dense control presentation above for the future workspaces; current app behavior remains documented in README. No new assets, navigation destinations or Figma edits are required by this task.

### Shared context and wireflows

Use existing Inventory, Comparison, Optimizer and Speed tuning destinations. Place a compact **Character** picker and actual level/form/Light Cone summary above Comparison and Optimizer. Show the supplied owned roster, searchable by name, including characters without equipped relics; indicate unavailable progression without hiding them. Actual progression is the default. Unknown roster completeness is labeled **Roster completeness unknown**. Speed tuning retains its independent team context.

| Step / destination | Wide composition and primary action | Narrow composition |
| --- | --- | --- |
| Choose character / Comparison | Compact character context; six equipped slots on the left, key stats and target status on the right. **Find upgrades** opens Optimizer with the same character and valid goal. | Context, key stats, slots and details in reading order; artwork never displaces the primary action. |
| Set goal / Optimizer | Compact goal/sets/scope controls beside wide results. **Find builds** starts a validated run; **Cancel search** replaces it during work. | Controls above results. Advanced stays collapsed; progress/cancel remains reachable. |
| Inspect result / Optimizer | Six relic cells, goal value, target status and changes from current equipment. **Compare build** opens Comparison and supplies Candidate. | Compact result rows; selected relic details use the existing accessible dialog pattern. |
| Review / Comparison | Stable Current build, Candidate and Change columns; changed slots alongside selected-item details. **Save candidate** persists an explicit named snapshot. | Key deltas first, then slot choices; full tables scroll only inside a labeled region. |
| Check order / Speed tuning | Explicitly **Use candidate SPD**, choose a member, confirm replacement; named lanes, turn order and cycles lead. | Named members and cycle counts before the scrollable chart; event details are disclosed. |

Keep visible measurements aligned and stable. Show SPD, objective stat/CV and selected minimum stats first, without duplicating rows; **All stats** reveals the remainder. Current equipment and candidate each retain their own six-slot source values under the same profile. Profiles with missing slots can show marked partial totals; search still requires a valid complete numeric profile and eligible candidates for all slots.

An optimizer result never changes the equipped reference or game equipment. If the user explicitly chooses **Use candidate as reference**, relabel that column **Reference build** and display its snapshot origin. **Restore current equipment** returns to the imported loadout. A saved/restored snapshot is labeled **Saved build**, not current game state. Character/profile, inventory revision and catalogue changes invalidate old search results. Character switches with edited drafts offer **Save draft**, **Discard changes**, **Cancel**; failed save prevents the switch. Persist both loadouts/profile in the existing comparison snapshot contract, without silently rebinding old snapshots after reimport.

### Basic controls and English labels

No preselected character recommendations, invented target values or role grades. Example placeholders are visibly examples. Remember a valid goal per character during the session; switching character must not silently carry another character's targets. A first-time user selects the goal explicitly before search.

| Control | Basic behavior | Advanced / details |
| --- | --- | --- |
| **Goal** | **Maximize CV**, **Maximize a stat**, **Reach targets, then maximize**. Stat mode exposes **Stat**; target mode shows **Minimum SPD** and **Then maximize**, with **Add minimum** for another chosen stat. No weights or formula editor. | Supported objectives, units, calculation breakdown and optional maximum constraints. A redundant target/objective pair can be simplified to stat mode while preserving its minimum. |
| **Required sets** | **Any sets** initially. Optional Cavern choice: four-piece or two distinct two-piece sets; optional two-piece Planar requirement. Each can be cleared independently. | Per-slot main-stat filters and explicit relic exclusions. Preserve valid two-piece-only requirements; never require an unwanted second set. |
| **Relic pool** | Unequipped plus this character's relics by default. **Borrow from other characters** is opt-in. Show eligible count, owner impact, and active lock/discard choices before search. | Locked included and discarded excluded initially; explicit overrides. Preserve user exclusions; never widen the pool silently. |
| **Search** | **Exact search** initially. Show current scope, real progress and cancel. If above the work limit, offer **Narrow relic pool** or **Use quick search**, requiring an explicit choice. | Budget/filter controls; **Quick search** means limited deterministic sampling, not guaranteed best. Technical combination counts and invalid examples remain inspectable. |
| **Profile** | Actual character/Light Cone context, **Profile incomplete** when required inputs are unknown, **Review profile** recovery. Show excluded-mechanics summary beside results. | Manual corrections and **Hypothetical profile** overrides, visibly marked. Verified unequipped Light Cone contributes no base; unknown equipment is not assumed absent. |

Basic settings stay short: one goal, selected targets, optional sets and inventory scope. Hide numeric work budgets, raw IDs and correction grids until needed. Keep coverage, missing data and materially excluded effects visible. Refer to [O-11 calculation contract](docs/TECHNICAL.md#o-11a-objectives-and-target-contract) for authoritative CV/constraints semantics rather than restating formulas in UI copy.

### Assessment, results and recovery

Current-build assessment uses **Targets met**, **Below target**, **No targets selected** or **Profile incomplete**. Show actual versus required value and gap, not a universal score or community percentile. CV is a selectable metric, not a judgment for every role. Search results use **Best in this relic pool** only for exhaustive supported calculations, otherwise **Best found**; both expose mechanics limitations. If invalid calculations were excluded, do not claim an unqualified optimum across that pool.

| State | Required visible response / recovery |
| --- | --- |
| No inventory / no roster | **Import inventory** or existing scanner entry. If relics exist without roster, explain that references cannot reconstruct ownership; offer reimport/rescan or explicit manual profile. |
| Missing progression/profile | **Profile incomplete — review missing inputs**; allow browsing and review but block ranked search until required numeric inputs are resolved. Unsupported effects remain separately disclosed even with a complete static profile. |
| Empty equipped slots | Label each missing slot and partial current totals. Search can proceed with a valid profile and complete candidate pool; report filled slots, without fabricating a current full-build delta. |
| Invalid targets / missing candidate slot | Explain the specific field or slot; keep current equipment/saved data unchanged. **Find builds** stays unavailable with a reason. |
| Target missed near rounding boundary | Show the deciding precision, e.g. **Below target: 133.9 < 134 SPD**. Rounded display cannot convert a failure into success. |
| No feasible exact result | **No build meets these targets in this relic pool**; show active constraints and excluded/invalid counts. Offer explicit edits, never automatic relaxation. |
| No feasible quick result | **No matching build found in this search**; disclose incomplete coverage and offer exact search if feasible or explicit filter/target edits. |
| Searching / cancelled / stale | Show progress and cancel; cancellation preserves saved data. Mark stale output unavailable for apply/save and explain which input changed; do not present an unfinished run as best. |
| Save/storage failure | Explain failure and retain the candidate/draft and prior saved values. Only report success after durable write; preserve failed-initial-read protection. |

For Speed tuning, lead with named members, effective SPD, cycle count, turn order and per-cycle actions. **Speed details** reveals base/panel values, fixed percentage/flat buffs, initial advance and the numeric ledger. Define AV once as action distance divided by effective SPD. Keep fixed-speed/initial-advance-only scope visible. Candidate transfer requires a complete valid build, copies full precision and provenance, resets additional buffs/advance, and changes nothing until a member is explicitly selected and confirmed. It neither saves the team nor creates a live link. **Save team** stays explicit; missing members retain honest empty inputs until valid rather than invented character stats.

### Specification acceptance and later UI gate

O-11f implementation, 2026-11-12: character setup collapses after loading; current/candidate stats and target gaps lead. Goal/sets/ownership are basic controls, with corrections/budgets/IDs in native disclosures. Six relic cells preserve the equipment identity; individual details expose active stats without opening every build at once. Existing Figma palette/type/artwork and ENERGY 2 / RHYTHM 2 / MOTION 2 remain. No new assets or animation. Scoped behavior/theme/width/gate evidence is in VERIFICATION; owner usability acceptance and the simplified speed editor remain pending.

O-11g implementation, 2026-11-12: opening actions and named cycle counts lead, with four member selectors and a single editor. Required name/base/panel inputs stay visible because base SPD cannot be inferred safely; modifiers, provenance, chart/ledger and threshold helper sit under Speed details. An inline transfer preview requires a member choice and confirmation, with Cancel/Escape. Empty members remain empty unless explicitly filled or an illustrative example is loaded. Existing palette, typography, gold selection, timeline motif and 2/2/2 dials remain; no new artwork, colors or motion. Scoped verification is recorded; owner and broader O-11h acceptance remain pending.

The document walkthrough is: select an owned character → review actual/partial equipment → choose target SPD and maximize CRIT DMG → review sets/pool → exact or explicitly quick search → inspect target attainment and changed pieces → compare/save → explicitly transfer SPD to a team member. None of those basic steps requires Advanced. Verify the numerical example and no-result distinctions in TECHNICAL before coding.

Purpose review: artwork identifies the character; six-slot geometry connects equipment/results; key deltas answer the user's question; disclosures reduce competing controls without hiding correctness. No new decorative metrics, grades, gradients or motion are introduced. English labels, both themes, 44px targets, keyboard/focus/Escape, reduced motion and bounded local scrolling remain required. This is a specification review only: browser behavior, contrast and owner usability acceptance are pending O-11f–h and must not be marked passed here.

## Motion

- Relic selection: surface/frame transition around 120-160ms.
- Side panel: restrained opacity/position transition around 160-220ms, without reflowing the grid.
- Page transition: at most 150-200ms, without delaying controls.
- Numeric results: replace the value or briefly highlight a change; never count up through intermediate values.
- No endless shimmer, particles, floating objects, pulsing dots, parallax, or automatic splash effects.
- Reduced-motion removes non-essential transitions. Loading may use static status/progress text.

## States, copy, and accessibility

Use English actions and familiar HSR stat names. The owner selected English as the primary product language after the Figma implementation. Preserve source character/set names, use English accessibility names/fallbacks/errors, and keep document metadata and lang consistent. Explain limitations next to affected results. Do not claim an optimal build unless the search establishes the stated guarantee.

Cover first run, filtered-empty results, validation error, storage restore/failure, missing images, search, cancellation, no result, and uncertain data. A missing image gets a labeled slot/name fallback, never a broken layout or invented official-looking art.

All fields have visible labels, controls at least 44px hit targets, logical keyboard order, visible focus, and working dialog Escape/focus return. Both themes meet AA text contrast. Images have explicit dimensions/aspect ratios and appropriate alt text.

## Purpose register

| Choice | Reason |
| --- | --- |
| Equipment composition | The owner selected HSR character/relic screens as the primary inspiration. |
| Relic grid plus side details | Separates visual scanning from full item inspection. |
| Top navigation | The owner requested a wide work area with navigation above it. |
| Contained character splash | The owner explicitly allowed prominent artwork; selected-character context gives it a role. |
| Gold annotations and framing | Connects high-rarity equipment with primary selection/action. |
| Opaque stat surfaces | Preserves contrast independently of artwork. |
| Condensed headings and tabular stats | Adds game-interface character while retaining numerical legibility. |
| Short panel/selection motion | Makes state changes perceptible while measurements stay stable. |
| Shared theme tokens | Keeps the two requested modes functionally equal. |

## Implementation and review

Preserve the accepted identity and record deliberate Figma deviations below. The O-11 workflow specification supersedes earlier A/B and four-editor layouts.

Use [TECHNICAL's verification policy](docs/TECHNICAL.md#verification-policy) to scope changed UI checks and record applicable gate evidence in VERIFICATION. Reuse unaffected theme/layout evidence; reserve broader walkthroughs for acceptance milestones. Tests and screenshots do not imply owner approval.

## Figma implementation reference

The owner supplied [this Orbit file](https://www.figma.com/design/pVMHEP3S3rp9vMRIlfoeUp/Untitled?node-id=2-2698), requested a review first, then authorized implementation with that review's revisions on 2026-11-06. The Figma canvas was not edited. This document describes the code translation, not changes to the design file.

The owner subsequently requested English as the primary application language in O-03c. English copy, accessibility names, and metadata supersede Indonesian labels in the reference; the layout and assets remain the same.

### Source frames

| Frame | Node | Role |
| --- | --- | --- |
| Desktop dark | 2:2698 | Primary composition, typography, colors, cards, inspector |
| Desktop light | 2:3063 | Light tokens and SVG icon variants |
| Mobile inventory | 2:3428 | Narrow-screen hierarchy and single-column collection |
| Mobile detail | 2:3743 | Full-height detail presentation |
| Empty inventory / guide | 2:3796 | Honest demo entry and scanner preparation |
| No results | 2:3852 | Useful recovery rather than an empty collection |
| Asset failure | 2:3928 | Missing imagery must preserve item identity/stats |
| Native components | 2:5417 | State reference; malformed fixed widths are not implementation constraints |

High-fidelity get_design_context responses and screenshots were read for the screen references. Existing React components, native controls, and CSS tokens were reused and adapted; no Tailwind, UI framework, state library, or icon package was installed. No Code Connect mapping was supplied by the contexts.

### Approved revisions and implementation decisions

| Review finding | Code behavior |
| --- | --- |
| Character/slot context pushes inventory below the fold | Horizontal banner reduced from 228px to 128px desktop / 88px mobile; compact selectors below it. At 1440x1000, cards start around 526px rather than the reference's 764px. |
| Mobile cards too tall | Single-column 227px cards with two-column active substats, compared with the reference's 354px cards. At 390x844 the first card starts around 589px and ends around 816px; the complete eight-item page is about 2578px instead of 3933px. |
| Reset/exit/menu behavior incomplete | Visible Reset filters and Exit demo, native slot/status/sort selects, both empty-state entry actions, no-results recovery, and selected-hidden recovery. |
| Equipment and filter roles ambiguous | Equipment selectors choose the equipped example without changing query/filter/sort. A hidden selection is explicitly labeled; Show selected relic resets filters. Position in the inspector follows visible sorted results, otherwise Outside results. |
| Repeated explanations occupy the inspector | One collection demo label; source/precision is a native disclosure in detail, credits are in the footer. No score/DPS/future feature navigation is invented. |
| Component sizing copied at 1720px | Responsive CSS grid/minmax and content sizing, no fixed 1720px slot or inspector widths. Actual Figma component definitions are unchanged. |
| Light selected-surface text | Secondary text darkened from #646970 to #60656C; original pairing measured about 4.38:1 and corrected pairing about 4.65:1. Main gold pairing remains about 4.54:1. |

These are deliberate owner-authorized deviations from the reference image. The remaining visual target is the Figma palette, Rajdhani/Inter/IBM Plex Mono typography, contained Acheron crop, slot order, four-column desktop card rhythm, and persistent inspector. The eight numeric fixtures follow the Figma example, remain synthetic, and are not calculation inputs.

### Component and asset mapping

| Figma element | Implementation |
| --- | --- |
| Navigation / wordmark / theme | App.tsx header, original theme preference key, theme-specific 18px Figma SVG |
| Character context and equipment | Workspace.tsx CharacterEquipment; existing 1308.png and six relic images |
| Search/filter/sort | Workspace.tsx InventoryFilters; native search/select/button controls |
| Relic card | Equipment.tsx RelicCard; stable demo IDs and fixed stat ordering |
| Selected relic / mobile detail | Equipment.tsx RelicDetails; desktop inspector and one native dialog with one return action |
| Source/precision | Native details/summary, collapsed by default |
| Empty inventory and preparation | Reused GameImage and ScannerGuide; import remains clearly pending |

Every game-image reference exported from desktop Figma matched its existing local PNG SHA-256 exactly, so those files were reused without duplication. All ten light/dark SVG exports are kept verbatim under public/assets/figma. Their 13px, 16px, and 18px root geometry is preserved at callsites. Game images remain square and data-driven; revised card/context sizes do not distort them. Font files, notices and provenance are recorded in [SOURCES](docs/SOURCES.md#asset-and-font-sources).

This handoff records the O-03b demo translation only. Later inventory, manual-profile comparison, optimization and speed features are documented in README/TECHNICAL; the demo mapping is not their implementation contract. See [verification and historical reports](docs/VERIFICATION.md).
