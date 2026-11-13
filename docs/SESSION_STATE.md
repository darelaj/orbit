# Current checkpoint

Updated 2026-11-14 (Asia/Jakarta). Branch `fix/scanner-protocol-020`, based on O-11h `test/build-workflow-acceptance` at `d7a3087`, itself based on guidance commit `7b9b0c6`. Publication/integration of these branches is unchecked. Main baseline `5c122c4` already contains O-11f/g through PRs #28/#29.

Current fix: owner reported reader:unsupported_version. Updated official Reliquary pin 0.19.0 → 0.20.0 after source/CLI/schema/marker review. Download-only setup verified the new Packet Monitor binary against GitHub's release size/digest; no native capture/UAC. URL now derives from the pinned version. New export fields remain excluded from supported progression; reviewed character coverage is unchanged.

Checks: all 19 Node scanner tests passed, including new additive-field projection coverage and Windows helper checks. Restricted loopback failed, authorized local-network rerun passed; log .cache/scanner-020-tests.log. No UI/build checks needed. No owned services remain. README/SOURCES/TECHNICAL/VERIFICATION updated.

Next: owner restarts Orbit with npm.cmd start and retries from Click to Start, entering only after listening. Actual current-game compatibility remains unverified. Push/PR/merge only if requested; reconcile branch dependencies first. O-11h synthetic acceptance is done; real-account accuracy, native cleanup and owner usability remain pending. O-10 stays planning-only, last priority; leaderboard deferred.
