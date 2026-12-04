# CCGS Artifact Audit — HearthLight Godot worktree

Root: `/Users/krishnupradhan/.agentty/worktrees/HearthLight-af00f491/codex-1203-0148`
Tier: **workflow standard** (project.yaml `modes.rigor: standard`, automation `autonomous`)
Gates in scope: Concept → Systems Design → Technical Setup + production bootstrap.
Source of truth: `.claude/docs/workflow-catalog.yaml`, `gate-check` standard-tier checklists, `adopt` Phase 1–3.
Run date: 2026-12-03. Read-only audit; no artifacts moved.

## Summary

| Severity | Count |
|---|---:|
| BLOCKING | 0 |
| HIGH | 7 |
| MEDIUM | 7 |
| LOW | 5 |
| OK / present | 1 |

No malformed existing artifacts exist, so nothing is silently corrupting a pipeline
skill. The gap is structural: all CCGS artifacts are absent, and the design content
that does exist sits in non-standard locations.

## Artifact table

| # | Artifact | Expected path | Status | Severity | CCGS skill | Evidence |
|---|---|---|---|---|---|---|
| 1 | Game concept | `design/gdd/game-concept.md` | MISPLACED | HIGH | `design-system` (source: brainstorm/prototype) | `docs/GDD.md` and `godot/DESIGN-CONCEPT.md` exist; expected path absent |
| 2 | Systems index | `design/gdd/systems-index.md` | ABSENT | HIGH | `map-systems` | no `design/` tree |
| 3 | Per-system GDDs | `design/gdd/<system>.md` | ABSENT (0 vs 4) | HIGH | `design-system` | content lives in `docs/GDD.md` + `production/godot-v0.1.0-scope.md`; no per-system files |
| 4 | Art bible | `design/art/art-bible.md` | ABSENT | MEDIUM | `art-bible` | content in `docs/ART.md`; trigger (visual assets) present |
| 5 | UX specs | `design/ux/*.md` | ABSENT | MEDIUM | `ux-design` | content in `docs/UI.md`; trigger (HUD) present |
| 6 | Accessibility | `design/accessibility-requirements.md` | ABSENT | MEDIUM | `ux-design` | content in GDD §11 / UI.md; trigger present |
| 7 | Architecture | `docs/architecture/architecture.md` | MISPLACED | HIGH | `create-architecture` | `docs/ARCHITECTURE.md` exists; expected path absent |
| 8 | ADRs | `docs/architecture/adr-*.md` | ABSENT (0) | HIGH | `architecture-decision` | no `docs/architecture/` |
| 9 | Architecture review | `docs/architecture/architecture-review-*.md` | ABSENT | MEDIUM | `architecture-review` | — |
| 10 | TR registry | `docs/architecture/tr-registry.yaml` | ABSENT | MEDIUM | `architecture-review` | — |
| 11 | Traceability | `docs/architecture/requirements-traceability.md` | ABSENT | MEDIUM | `architecture-review` | — |
| 12 | Control manifest | `docs/architecture/control-manifest.md` | ABSENT | MEDIUM | `create-control-manifest` | — |
| 13 | Test setup | `.github/workflows/tests.yml` | ABSENT | HIGH | `test-setup` | no `.github/` |
| 14 | Epics | `production/epics/*/EPIC.md` | ABSENT (0) | LOW | `create-epics` | `production/epics/` absent; Pre-Production not reached |
| 15 | Stories | `production/epics/**/story-*.md` | ABSENT (0) | LOW | `create-stories` | — |
| 16 | Sprint plan | `production/sprints/sprint-*.md` | ABSENT | LOW | `sprint-plan` | — |
| 17 | Sprint status | `production/sprint-status.yaml` | ABSENT | LOW | `sprint-plan` | — |
| 18 | QA plans | `production/qa/*.md` | ABSENT | LOW | `qa-plan` | — |
| 19 | Stage | `project.stage` (fallback `production/stage.txt`) | PRESENT | OK | `gate-check` (confirms) | `project.yaml` line 11: `stage: Concept` (bootstrap; gate-check will confirm via `set-stage`) |
| 20 | Engine reference | `docs/engine-reference/godot/VERSION.md` | ABSENT | HIGH | `setup-engine` | no `docs/engine-reference/`; ADR engine checks would be blind |

Counts: HIGH = rows 1,2,3,7,8,13,20 (7). MEDIUM = rows 4,5,6,9,10,11,12 (7). LOW = rows 14,15,16,17,18 (5). OK = row 19 (1).

## Misplaced content (content exists — do not regenerate from zero)

| Source | Content | Correct destination | Route through |
|---|---|---|---|
| `docs/GDD.md` | Fiction, night, windows, towers, enemies, economy, targeting, pacing, art/audio, UX | `design/gdd/game-concept.md` + `design/gdd/<system>.md` | `design-system`, `map-systems` |
| `docs/ARCHITECTURE.md` | Architecture intent | `docs/architecture/architecture.md` | `create-architecture` |
| `docs/BALANCE.md` | Balance curve/intent | per-system GDDs (`economy`, `combat`, `waves`) | `design-system` |
| `docs/UI.md` | Overlay/interaction intent | `design/ux/*.md` | `ux-design` |
| `docs/ART.md` | Art direction | `design/art/art-bible.md` | `art-bible` |
| `docs/AUDIO.md` | Bus/ducking intent | `design/gdd/audio.md` (or UX/audio spec) | `design-system`, `ux-design` |
| `godot/DESIGN-CONCEPT.md` | Godot re-expressed concept | `design/gdd/game-concept.md` | `design-system` |
| `production/godot-v0.1.0-scope.md` | Data tables, scene list, ACs | per-system GDDs + story/AC source | `design-system`, `create-stories` |

## Notes

- No `design/`, `docs/architecture/`, `docs/engine-reference/`, `.github/`,
  `production/epics/`, `production/sprints/` or `production/qa/` directories exist.
- `project.yaml` was created in this pass (Goal=sell, Rigor=standard,
  Automation=autonomous, engine Godot 4.7.2/GDScript) so Phase 2f engine config
  is now satisfied; `stage: Concept` is the bootstrap value pending `gate-check`.
- The JS build (`src/`, `assets/`, `docs/*` reference, `index.html`,
  `package.json`, `tests/`) is untouched and is not a CCGS artifact.
- `presentation-1` (a Wave-2 subprocess launched before the native-spawn
  directive) is still running; this audit did not touch `godot/scenes/` or
  `godot/src/`.
