# Current checkpoint

Updated 2026-12-24 (Asia/Jakarta). Branch `feat/clean-urls`, based on main `a9485bb` (PR #32 merged).

Current work: the interface was rebuilt in the owner's chosen showcase style with Tailwind 4 (DESIGN, Current direction); calculations, storage and server code are untouched by it. Before that: automatic scanner updates with rollback, game data 4.7, bundled icons for all 99 character forms, automatic stats for 98 of them, icon picker, simpler flows and wording, build tools loaded on demand. Storage formats are unchanged; builds saved with the previous data pin still load.

Checks: 106 Vitest, 31 Node server tests, typecheck, production build and synthetic browser QA passed; details and gaps in VERIFICATION. No owned services remain.

PowerShell scan and Paste scan are implemented (TECHNICAL, Scanner); The owner deployed main with Coolify at https://orbit.chromazone.my.id. **Get from Reliquary** imports while in the game when Reliquary was open at login. Owner should try both once with HSR. Decision pending: which speed proposal to build (PLAN).

Next: owner runs a real scan from Click to Start; this is the first real use of the automatically installed engine (v0.21.0 at the time of writing). Push/PR/merge only if requested. O-10 stays planning-only, last priority; leaderboard deferred.
