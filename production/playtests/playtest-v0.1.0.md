# Playtest Report — HearthLight Godot v0.1.0

## Session Info

- **Date**: 2026-12-05
- **Build played**: `godot/build/hearthlight-v0.1.0-owner-playtest.zip` (preserved copy of the pre-fixed-tick build); 60,032,191 bytes; SHA-256 `a0840274772b8a13334d1819adb2dd521311cab12af2d0e60fc3edabee60600e`
- **Shipped artifact**: `godot/build/hearthlight-v0.1.0.zip`; rebuilt 2026-12-05 from the fixed-tick source; 60,040,137 bytes; SHA-256 `5d5d9256eb664445ef01b0445774ec2ee2f384045bf329bd73460e9ad9f6807c`. The owner has not re-played this rebuild; the gameplay delta is the simulation clock, covered by the headless determinism tests.
- **Engine**: Godot `4.7.2.stable.official.ed1daf0bf`
- **Duration**: Not recorded
- **Tester**: Project owner (single tester)
- **Platform**: macOS desktop
- **Environment**: Exact OS version and CPU were not recorded for the play session
- **Build verification host**: macOS 27.0 (build 26A428), arm64; used for the import, suite and artifact checks
- **Input Method**: Not recorded
- **Session Type**: Owner full-loop pass of the exported macOS build

## Test Focus

Confirm that the exported v0.1.0 build supports the complete night: menu and
build, all 20 waves to the dawn victory, defeat by window leaks, restart,
save/load, targeting, speed, and pause.

## First Impressions (First 5 minutes)

- **Understood the goal?** Yes — confirmed by completing the full loop; no
  separate written answer was recorded.
- **Understood the controls?** Yes — confirmed by exercising build, targeting,
  speed, pause, restart and save/load; no separate written answer was recorded.
- **Emotional response**: Not recorded
- **Notes**: No observer notes were captured.

## Gameplay Flow

### What worked well

The owner confirmed each of the nine loop claims below. The table records the
confirmed behaviour, not an inferred quality rating.

| # | Loop claim | Observed result |
|---:|---|---|
| 1 | Menu → build | Confirmed. The owner launched the exported build and reached build/placement from the menu. |
| 2 | Full 20 waves | Confirmed. The owner completed all 20 waves in one run. |
| 3 | Dawn victory | Confirmed. The completed run reached the dawn/victory ending. |
| 4 | Defeat by window leaks | Confirmed. A run lost windows to leaks until the defeat ending triggered. |
| 5 | Restart | Confirmed. Restart was exercised after a run. |
| 6 | Save/load | Confirmed. Save/load was exercised; relaunch details were not recorded. |
| 7 | Targeting | Confirmed. Targeting was exercised; each targeting mode was not separately logged. |
| 8 | Speed | Confirmed. Speed was exercised; per-speed timing was not recorded. |
| 9 | Pause | Confirmed. Pause was exercised; no timing measurement was recorded. |

### Pain points

No playtest pain points were recorded. This means no defect or friction note was
written during the session; it is not proof that none exists.

### Confusion points

None recorded.

### Moments of delight

None recorded.

## Bugs Encountered

| # | Description | Severity | Reproducible |
|---|---|---|---|
| — | No bugs were recorded during this pass. | — | — |

## Feature-Specific Feedback

### Export and launch

- **Understood purpose?** Yes — the exported build launched and the loop was played.
- **Found engaging?** Not recorded.
- **Suggestions**: None recorded.

### Build and wave loop

- **Understood purpose?** Yes — the owner built a defence and completed 20 waves.
- **Found engaging?** Not recorded.
- **Suggestions**: None recorded.

### Controls and endings

- **Understood purpose?** Yes — targeting, speed, pause, restart and save/load were exercised.
- **Found engaging?** Not recorded.
- **Suggestions**: None recorded.

## Quantitative Data (if available)

- **Deaths**: Not recorded
- **Time per area**: Not recorded
- **Items used**: Not recorded
- **Features discovered vs missed**: Only the nine confirmed loop claims were recorded; no discovery log exists.

## Core Fantasy (recorded)

The owner did not supply a separate written description. The following wording
is a documentation synthesis from `design/gdd/game-concept.md` (Player Fantasy)
and the behaviours the owner confirmed. It is not a verbatim owner quote.

> Hold one village through one night. The player is not a general; the player is
> the village that stays awake. Four ordinary tradespeople — a lamplighter, an
> innkeeper, a bell-ringer, and a retired knight — turn their trades into a
> defence, and every one of the twenty windows is a person. The fantasy is
> stubborn hospitality against a winter procession: warm small lights against a
> dark road, and one more window still lit at dawn.

The confirmed behaviours exercised both sides of that fantasy: a completed
20-wave night reached the dawn victory, and a separate leak-driven run reached
defeat when the village's windows were lost.

## Issues and Cuts

- No playtest defects were recorded.
- **Compact/mobile reflow**: cut for the desktop macOS v0.1.0 target. Never claim compact support.
- **Per-bus SFX/Music volume**: cut/deferred because the version-1 save stores one master volume.
- **Screen-reader/compact accessibility claim**: blocked, not delivered.
- **Fixed-tick simulation (OQ-01)**: the playtest artifact predates the current fixed-step source. OQ-01 traceability is left to the orchestrator; this session did not measure preparation timing.
- **Independent evidence**: no independent tester, recording, screenshots, or telemetry were captured.
- **Audio**: optional/silent; generated tones were not listening-audited.
- **Visual/accessibility quality**: not independently assessed in this session.
- **Other Production-gate concerns**: no vertical slice, no entity inventory, and an art-bible sign-off recorded as CONCERNS (self-assessed). These are gate concerns, not findings from this playtest.

## Overall Assessment

- **Would play again?** Not recorded
- **Difficulty**: Not recorded
- **Pacing**: Not recorded
- **Session length preference**: Not recorded

The owner confirmed the loop, but did not record subjective ratings for
difficulty, pacing, or replay intent.

## Top 3 Priorities from this session

1. Preserve the confirmed v0.1.0 loop; no playtest defect was recorded.
2. Run an independent playtest and capture screenshots or a recording to replace the single-owner evidence.
3. Re-play the rebuilt fixed-tick artifact in a windowed session, then decide the compact/mobile reflow and per-bus volume scope items.

## Evidence Quality

- **One owner playtest.** The project owner played the exported build; this was not an independent tester.
- **No recording.** No gameplay video, audio, or screen capture was retained.
- **No independent tester.** No second person observed or reproduced the session.
- **No telemetry.** The build has no analytics or instrumented session capture.
- **No screenshots.** No retained visual evidence accompanies this report.
- **Not captured**: session duration, input method, deaths, per-area time, items used, subjective ratings, and per-mode/per-speed measurements.
- **Scope of the claim**: the report records only the nine behaviours the owner confirmed. It does not claim balance, fun, visual quality, audio quality, accessibility conformance, or platform coverage beyond those behaviours.
- **Build identity**: the played artifact and the shipped rebuild (size, SHA-256, export command, bundle contents and boot) are recorded in `production/qa/evidence/build-artifact-2026-12-05.txt`; the suite output is in `production/qa/evidence/test-run-2026-12-05.txt`.
- **Core-fantasy provenance**: the description above is derived from the GDD fiction and the confirmed behaviours; it is not a verbatim quote from the owner.
