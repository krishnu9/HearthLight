# Hearthlight UI overlay

Status: wave 2 (`ui-2`), 2026-11-26. Owner: `src/ui/**`, `src/styles/**`, `tests/ui/**`.

The overlay is plain DOM over the Phaser canvas. It renders only from the game snapshot and
the transient UI state. It never calls `stepRun` and never reads a `RunState`.

## Module map

| File | Purpose |
|---|---|
| `src/ui/index.ts` | Frozen contract: `UIActions`, `UIServices`, `UIState`, `mountUI`. Imports the CSS. |
| `src/ui/overlay.ts` | The controller: shell, render diff, layout measure, keyboard, modals, toasts, tooltips. |
| `src/ui/dom.ts` | Node helpers. Every string goes through `textContent`. |
| `src/ui/tokens.ts` | Overlay surface colours, contrast maths and the documented text pairs. |
| `src/ui/fixtures.ts` | Tower catalog, snapshots, wave table and a mock `UIServices` for demo and tests. |
| `src/ui/demo.html`, `src/ui/demo.ts`, `src/ui/demo-measure.ts` | Dev demo at `/src/ui/demo.html`. Not linked from the game. |
| `src/ui/shot-extra.mjs` | Dev-only Playwright helper for the settings and tower-panel screenshots. |
| `src/styles/ui.css` | All overlay styling, compact reflow, focus, reduced motion, colourblind patterns. |

## Architecture

1. `mountUI(root, services)` calls `createOverlay`.
2. The overlay builds one shell. It caches every stable node.
3. A signature diff decides when to write to the DOM. Focus survives a re-render.
4. A 100 ms poll re-measures the canvas, then reads `services.snapshot()` and `services.ui()`.
   Every UI action also renders at once. A late-created canvas is picked up by the next poll.
5. Every change goes through `services.actions`. A refused action shows `reason` in the toast.
6. The cleanup removes the shell, every listener, the observers, the timers and the polls. It
   also restores the root `aria-live` attribute.

Snapshot strings never reach `innerHTML`. The injection test covers messages, tower names,
preview tags and group names.

### Optional host extensions

`UIServices` is frozen. The overlay accepts three optional fields on the same object:

| Field | Fallback |
|---|---|
| `towers?: readonly TowerDef[]` | `loadTowers()` from `src/game/data` |
| `settings?: () => Settings` | `loadSave().settings` from the rules save module |
| `waves?: readonly WaveDef[]` | `loadWaves()` from `src/game/data` |

The demo and the tests pass all three. The game needs none of them. `probeAssets?: boolean`
is demo-only: it uses a `HEAD` request first, so a missing generated portrait does not print a
console error while art is in flight.

## Layout

The canvas is letterboxed by `Scale.FIT`. At mount, on `resize`, on `orientationchange` and in
a `ResizeObserver`, the overlay measures `#game canvas` and writes:

```text
--canvas-left   --canvas-top   --canvas-width   --canvas-height   --canvas-scale
```

Desktop (`viewport > 700 px`):

- Top bar: canvas box, y 0..80 logical. Height `clamp(56px, 80 * scale, 96px)`.
- Sidebar: right edge of the canvas box, below the top bar. Width
  `clamp(232px, 320 * scale, 360px)`.
- The build list and the tower panel share the sidebar. A selected tower replaces the build
  list, so core controls never need a scroll at 1280x900.
- The story banner sits under the top bar, centred. Only its Dismiss button takes input.

Compact (`viewport <= 700 px`):

- Top bar anchors to the viewport and uses a two-row grid: gold / wave / speed / pause, then
  the window marks. Safe-area insets apply.
- The sidebar becomes a bottom sheet at 40vh with Build / Tower / Wave tabs and a Hide control.
- Build cards use a 2 x 2 grid. All four cards fit at 375x667 without a scroll.
- Every button, tab, slider and card is at least 44 px tall.

`#ui` keeps `pointer-events: none`. The shell also sets it inline. Only the top bar, the
sidebar, the panels, the real controls, the modal layer and the story Dismiss button take
pointer input. Canvas clicks pass through everywhere else.

The canvas is not resized by this module. On a phone the letterboxed canvas is small and the
sheet covers part of it. That is a scene-side concern, not an overlay bug.

## Components

1. **Top bar.** Gold with a coin, "Windows lit N/20" with N marks (lit marks glow, dark marks
   show an X shape), wave "N / 20", speed 1x/2x/3x with `aria-pressed`, pause with a
   play/pause icon and `aria-pressed`.
2. **Build bar.** Four keeper cards: portrait (`portrait.<keeper>.png`), name, role, cost and
   hotkey 1-4. Unaffordable cards use `aria-disabled="true"`, a dashed border and a visible
   reason. Clicking a disabled card shows the reason in the toast and does not arm it.
   The armed card uses `aria-pressed="true"` and an amber ring. The portrait falls back to the
   keeper's initial when the image fails.
3. **Tower panel.** Tier badge (I/II/III), keeper, damage, DPS, range, kills, a 5-mode
   targeting `select` with a one-line explanation, upgrade with cost and a `+stats` hint, sell
   with the refund, and the keeper voice line. Tier 3 shows "Fully upgraded".
4. **Next-wave preview.** Shows in build and during a wave (the following wave). Contains the
   wave number, tag, group chips with count, flying wings and a boss diamond, a Boss badge and
   a "New this wave" callout built from the wave table.
5. **Wave control.** Build: "Start wave" and "Call early". Wave: wave number and enemies on the
   road. Speed and pause stay in the top bar at all times.
6. **Story banner.** Waves 1, 10 and 20. `role="status"`, one short line, Dismiss button. The
   text does not take pointer input.
7. **Toasts.** The contract's `#toast`. `role="status"`, `aria-live="polite"`, 2.5 s, no focus
   change. Snapshot messages, action refusals and keeper voice lines use it.
8. **Modals.** Pause, settings, defeat and victory. Sliders are 0..100 and map to 0..1.
   Mute, reduced motion and colourblind controls are `aria-pressed` toggles with On/Off text.
9. **Tooltips.** Shown on hover and focus for icon buttons, speed buttons, the early-call
   button and unavailable cards. `role="tooltip"`, no focus change.

## Keyboard and focus

The overlay owns the global keyboard. The scene must not bind the same keys.

| Key | Action |
|---|---|
| `1`..`4` | Arm Lantern Post, Cider Barrel, Frost Bell, Silver Spear. Same key again disarms. |
| `Esc` | Cancel placement. With nothing armed, toggle pause. Inside a modal, pop the top. |
| `Space` | Call the next wave early during build. Ignored during a wave and on a focused button. |
| `U` | Upgrade the selected tower. |
| `S` | Sell the selected tower. |
| `T` | Cycle targeting: first, last, closest, strongest, weakest. |
| `F` | Cycle speed 1 -> 2 -> 3 -> 1. |
| `[` | Ask the scene to select the previous placed tower (wraps). |
| `]` | Ask the scene to select the next placed tower (wraps). |
| Arrows | Move the keyboard placement cell while a tower is armed. |
| `Enter` | Place the armed tower on the keyboard placement cell. |

Rules:

- Key auto-repeat is ignored for every discrete shortcut.
- Shortcuts are ignored while an `input`, `textarea`, `select` or contenteditable element has
  focus, and while Ctrl, Meta or Alt is held.
- Shortcuts are ignored while a modal is open. In a modal, Tab is trapped and Escape pops the
  top dialog. Escape does not dismiss defeat or victory.
- The keyboard placement cell is drawn as a DOM outline over the canvas. Invalid cells use a
  danger outline. `buildableAt(MAP, cell)` and the tower list decide validity.
- The overlay never changes `UIState.selectedTowerId` itself. `[` and `]` dispatch
  `hearthlight:cycle-tower` on the root with `detail: { direction: -1 }` or
  `detail: { direction: +1 }`. The scene owns the tower order, updates the selection and
  emits `hearthlight:select-tower`. The panel then opens through the normal path.
- Every dialog focuses its first control on open, keeps Tab inside, and restores focus to the
  control that opened it.

## Accessibility

- Semantic `section`, `header`, `h2`, `button`, `select`, `label`, `dl` elements.
- Every icon button has an `aria-label`. Every toggle uses `aria-pressed` plus On/Off text.
  The window group is `role="img"` with "Windows lit: N of 20".
- Visible `:focus-visible` ring in lantern gold (10.95:1 on the panel).
- The story banner and the toast are live regions. The root `#ui` live region is removed while
  the overlay is mounted, so the HUD does not announce every gold change; the cleanup restores
  it.
- Reduced motion: `prefers-reduced-motion` and `.hl-ui.reduced-motion` remove transitions and
  animations and disable the pressed transform. The settings toggle sets the class.
- Colourblind mode adds shapes and patterns, not only hue:
  - each card type gets a different stripe or dot pattern;
  - the armed card gets a dashed outline;
  - lit windows get a centre dot and dark windows get a diagonal cross.
- Touch targets are at least 44 px in the compact layout.

### Text contrast (WCAG 2.x)

Measured by `tests/ui/contrast.test.ts` from the same tokens the CSS uses.

| Text | Background | Ratio |
|---|---|---|
| Snow `#e8f0ff` | Panel `#1a2238` | 13.79:1 |
| Snow | Card `#202a42` | 12.46:1 |
| Snow shade `#c6d6f2` | Panel | 10.75:1 |
| Snow shade | Card | 9.72:1 |
| Hearth amber `#f2a33c` | Panel | 7.58:1 |
| Hearth amber | Card | 6.85:1 |
| Danger `#ffb3bd` | Panel | 9.35:1 |
| Danger | Card | 8.45:1 |
| Frost `#7fdbff` | Panel | 10.14:1 |
| Lantern gold `#ffd166` | Panel | 10.95:1 |
| Ink `#070a12` | Amber button | 9.50:1 |
| Ink | Lantern gold | 13.72:1 |
| Snow | Toast `#121a2c` | 15.16:1 |
| Snow | Danger badge `#7c2030` | 8.71:1 |
| Ink | Snow | 17.28:1 |

The base `bloodEmber` token is 3.62:1 on the panel. It is used for borders and icons only.
Danger text uses `#ffb3bd`.

## Integration for `integration-3`

1. Create the run with `createRun`.
2. Implement `UIActions` as thin calls to the rules module. Return its `Result` unchanged.
   `selectTowerType` stores the armed type in your `UIState.placingType`.
3. Keep one `UIState`. `selectedTowerId` may be set by the scene or left null.
4. Call `mountUI(document.getElementById('ui'), services)` once, after the canvas exists.
   The overlay polls the snapshot, so the scene does not call a render function.
5. When the player clicks a placed tower on the canvas, dispatch a DOM event on the `#ui`
   element:

   ```ts
   uiRoot.dispatchEvent(
     new CustomEvent('hearthlight:select-tower', { detail: { towerId } }),
   );
   ```

   Send `{ towerId: null }` to close the panel. A later change of `UIState.selectedTowerId` is
   also adopted.
6. Keep canvas pointer input in the scene. The overlay handles keyboard shortcuts. Do not add
   a second key handler for 1-4, Esc, Space, U, S, T, F, `[` or `]`.
   The overlay also dispatches `hearthlight:cycle-tower` on the root with
   `detail: { direction: -1 | 1 }`. The scene listens, moves the selection through its own
   tower order with wrapping, updates `UIState.selectedTowerId` and dispatches
   `hearthlight:select-tower`. Do not let the overlay read or change the order.
7. On scene shutdown, call the returned cleanup. Do not mount twice.
8. The game needs no optional host fields. If the data modules are empty at boot, the build
   bar shows an empty panel; wave-balance-2 fills the data.

## Demo page

Vite serves `/src/ui/demo.html`. It is not linked from `index.html` and is not built.

- `?state=build|wave|boss|defeat|victory|empty|broke` selects a fixture.
- `&controls=0` hides the dev control strip for clean screenshots.
- `&beat=1` shows a story banner.
- `&open=settings` opens pause -> settings after mount.
- The demo paints a fake 1280x800 board with the real map, lanes and village windows, so the
  screenshots show the overlay over a game-like surface at the correct letterbox offset.

## A9 evidence

| A9 item | Evidence |
|---|---|
| Gold, lit windows (20 marks), wave and speed in the HUD | `ui-desktop-build.png`, `ui-mobile-build.png`; `render.test.ts` (20 marks, 3 dark, text and aria label). |
| Build bar: keeper portrait, cost, hotkeys 1-4 | `ui-desktop-build.png` (rendered portraits), `ui-mobile-build.png`; `render.test.ts` (4 cards, costs, hotkeys, portrait URLs). |
| Tower panel: upgrade, sell, targeting | `ui-tower-panel.png`; `render.test.ts` (tier, DPS, upgrade/sell/setTargeting calls), `keyboard.test.ts` (U/S/T). |
| Next-wave preview, pause, settings, defeat, victory | `ui-boss-preview.png`, `ui-settings.png`, `ui-defeat.png`, `ui-victory.png`; `modals.test.ts`. |
| Keeper voice line on placement and upgrade | `render.test.ts` (new tower and upgrade show the keeper line in the toast; the panel quotes it); visible in `ui-tower-panel.png`. |
| No clipped critical UI at 1280x900 and 375x667 | `ui-desktop-build.png` (1280x900), `ui-mobile-build.png` (375x667, four cards, tabs, controls), `ui-mobile-settings.png`. |
| Keyboard-only build/upgrade/sell path | `keyboard.test.ts`: 1 arms, arrows move, Enter places, `[`/`]` cycle the placed-tower selection through the scene, U upgrades, S sells, T cycles targeting. The armed cell is drawn over the canvas. |
| ARIA labels | `a11y.test.ts`: icon labels, toggles, tab list, window group, live regions. |
| Text contrast >= 4.5:1 | Table above; `contrast.test.ts` enforces every pair. |
| Reduced motion and colourblind-safe modes | Both classes and toggles in `a11y.test.ts`; CSS patterns and shape changes. |
| Story beats at waves 1/10/20 | `ui-story-beat.png`; `a11y.test.ts` (status role, dismiss). |
| No snapshot string injection | `render.test.ts` feeds markup in the message, tower name, tag and group name; no element is created. |

Commands used:

```bash
npx vitest run tests/ui
npm run typecheck
npx vite build --outDir .check-ui --emptyOutDir
node tools/dev/shot.mjs "http://localhost:5178/src/ui/demo.html?state=build" docs/screenshots/ui-desktop-build.png 1280 900 1200
node tools/dev/shot.mjs "http://localhost:5178/src/ui/demo.html?state=build" docs/screenshots/ui-mobile-build.png 375 667 1200
node src/ui/shot-extra.mjs
```

## Deviations and contract gaps

1. **No prep clock in the snapshot.** The overlay shows no countdown. It also cannot compute
   the early-call bonus, so the button reads "Call early" and its tooltip says "up to 60 gold".
   The contract forbids a countdown; this is the honest label for the available data.
2. **No tower catalog, settings or wave table in the snapshot or services.** The build bar
   needs all four towers before any is placed. The overlay reads `towers.json`, the save
   settings and `waves.json`, with the optional `services` overrides above for tests and the
   demo.
3. **Tower selection has no `UIActions` method.** The overlay accepts
   `hearthlight:select-tower` on the root and a changed `UIState.selectedTowerId`. `ui-2` added
   no exported signature; integration-3 must dispatch the event or publish the selection.
4. **Defeat and victory ignore Escape.** The run has ended; only Restart or Menu leave the
   dialog. Pause and settings pop normally.
5. **Desktop below 900 px.** The sidebar keeps a legible minimum of 232 px. Between 701 px and
   about 800 px wide it overlaps a few board columns on the right rather than shrinking the
   text. At 700 px and below the compact sheet replaces it.
6. **Root `aria-live`.** `index.html` marks `#ui` as a polite live region. The overlay removes
   that attribute on mount and restores it on cleanup, because a HUD that updates every
   100 ms must not announce everything. The toast and the story banner keep their own live
   semantics.
7. **Build list vs tower panel.** On desktop the two panels share the sidebar and a selected
   tower replaces the build list. On compact they are separate tabs. This keeps the core
   controls inside 1280x900 without a scrollbar.
