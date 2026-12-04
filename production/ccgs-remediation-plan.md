# CCGS Remediation Plan — HearthLight Godot worktree

Ordered, checkable plan derived from `production/ccgs-audit.md`. Each item names
the CCGS skill, exact output path, dependencies and priority. Automation is
`autonomous`; decide and log where a skill would ask.

Priority: HIGH first, then MEDIUM, then LOW. Dependencies are listed because
later artifacts read earlier ones.

## Phase A — Concept + Systems Design

- [ ] **A1. Game concept (HIGH, `design-system`)**
  Output: `design/gdd/game-concept.md`
  Source: `docs/GDD.md`, `godot/DESIGN-CONCEPT.md`, `production/godot-v0.1.0-scope.md`
  Depends on: none. Do not regenerate from zero; re-express the existing concept.

- [ ] **A2. Systems index (HIGH, `map-systems`)**
  Output: `design/gdd/systems-index.md`
  Depends on: A1. Systems: pathing, waves, economy, combat/targeting, save, UI/UX, audio.

- [ ] **A3. Per-system GDDs (HIGH, `design-system`)**
  Output: `design/gdd/{pathing,waves,economy,combat,targeting,save,ui}.md`
  Source: `docs/GDD.md`, `docs/BALANCE.md`, `docs/UI.md`, `production/godot-v0.1.0-scope.md`
  Depends on: A1, A2. Each GDD needs Overview, Detailed Rules, Edge Cases, Dependencies,
  Acceptance Criteria, plus Formulas for numeric systems.

## Phase B — Technical Setup

- [ ] **B0. Engine reference (HIGH, `setup-engine`)**
  Output: `docs/engine-reference/godot/VERSION.md`
  Depends on: none. Pins Godot 4.7.2 and the GDScript/API baseline for ADR checks.

- [ ] **B1. Architecture (HIGH, `create-architecture`)**
  Output: `docs/architecture/architecture.md`
  Source: `docs/ARCHITECTURE.md`, `godot/src/rules/API.md`, `project.godot`
  Depends on: A1–A3, B0.

- [ ] **B2. Foundation ADRs (HIGH, `architecture-decision`)**
  Output: `docs/architecture/adr-0001-*.md` … (rules API boundary, data-as-Resources,
  autoloads, renderer choice, save format)
  Depends on: B1.

- [ ] **B3. Architecture review (MEDIUM, `architecture-review`)**
  Output: `docs/architecture/architecture-review-*.md`, `docs/architecture/tr-registry.yaml`,
  `docs/architecture/requirements-traceability.md`
  Depends on: B1, B2.

- [ ] **B4. Control manifest (MEDIUM, `create-control-manifest`)**
  Output: `docs/architecture/control-manifest.md`
  Depends on: B3.

- [ ] **B5. Test setup (HIGH, `test-setup`)**
  Output: `.github/workflows/tests.yml`
  Depends on: `godot/tests/` runner existing (rules-tests lane). Until then, write the
  workflow against `godot --headless --path godot --script res://tests/test_runner.gd`.

## Phase C — UX + Art

- [ ] **C1. UX specs for core screens (MEDIUM, `ux-design`)**
  Output: `design/ux/{hud,build,tower-panel,waves,endings,settings}.md`
  Source: `docs/UI.md`, `godot/scenes/hud.gd`, `godot/DESIGN-CONCEPT.md`
  Depends on: A1.

- [ ] **C2. Accessibility requirements (MEDIUM, `ux-design`)**
  Output: `design/accessibility-requirements.md`
  Depends on: C1. Capture contrast, reduced motion, colourblind patterns, keyboard path, 44px targets.

- [ ] **C3. Art bible (MEDIUM, `art-bible`)**
  Output: `design/art/art-bible.md`
  Source: `docs/ART.md`, `godot/icon.svg`, placeholder palette in `godot/ui/ui_theme.gd`
  Depends on: A1. Trigger present (placeholder visual assets).

## Phase D — Production bootstrap

- [ ] **D1. Epics (LOW, `create-epics`)**
  Output: `production/epics/*/EPIC.md`
  Depends on: A1–A3, B1. Pre-Production gate not yet reached; informational.

- [ ] **D2. Stories (LOW, `create-stories`)**
  Output: `production/epics/**/story-*.md`
  Depends on: D1, B2 (ADRs), B3 (TR registry).

- [ ] **D3. Sprint plan (LOW, `sprint-plan`)**
  Output: `production/sprints/sprint-*.md`, `production/sprint-status.yaml`
  Depends on: D2.

- [ ] **D4. QA plans (LOW, `qa-plan`)**
  Output: `production/qa/*.md`
  Depends on: A3, D2.

## Phase E — Gate

- [ ] **E1. Gate check (verifier, `gate-check`)**
  Run the standard-tier Concept → Systems Design → Technical Setup gate.
  On PASS/CONCERNS-accepted, update `project.stage` via `set-stage` only.
  Depends on: A1–A3, B0–B5, C1–C2.

## Execution mapping (native spawn_agent, Flash)

| Lane | agent_type | effort | CCGS skills |
|---|---|---|---|
| systems/GDDs | architect | medium | `design-system`, `map-systems` |
| architecture | architect | medium | `create-architecture`, `architecture-decision` |
| review/manifest | architect | medium | `architecture-review`, `create-control-manifest` |
| UX | designer | medium | `ux-design` |
| test setup | test-engineer | low | `test-setup` |
| epics/stories | planner | medium | `create-epics`, `create-stories` |
| sprint plan | planner | medium | `sprint-plan` |
| gate | verifier | high | `gate-check` |

Documentation lanes are disjoint from `godot/src/` and `godot/scenes/`; the running
`presentation-1` child is integrated separately.
