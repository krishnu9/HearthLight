# Hearthlight audio

Status: wave 2 (`audio-2`), 2026-11-26. Procedural WebAudio only. No audio files, no
network, no external samples.

The contract lives in `docs/CONTRACTS.md` section 7. `src/audio/index.ts` keeps the frozen
exports: `SoundId`, `AudioBus`, `AudioAPI`, `AudioSettings` and `createAudio`.

## Module map

| File | Role |
|---|---|
| `src/audio/index.ts` | Public exports and re-exports. |
| `src/audio/contract.ts` | The frozen contract types. |
| `src/audio/mix.ts` | Pure maths: volume curve, dB conversion, mute rule, settings merge, limiter constants. |
| `src/audio/sounds.ts` | The sixteen ids and their design entries. |
| `src/audio/synth.ts` | Oscillator, noise, filter and envelope primitives; one function per sound. |
| `src/audio/music.ts` | The eight-bar loop and its lookahead scheduler. |
| `src/audio/engine.ts` | Graph, unlock gate, bus volumes, mute, settings, music transport. |
| `src/audio/demo.html`, `demo.ts` | Dev soundboard. Not linked from the game page. |
| `src/audio/shot-extra.mjs` | Playwright proof and screenshots. |

## Mix model

```
masterVolume -> master gain (headroom, mute) -> limiter -> destination
sfxVolume    -> sfx gain    ----------------^
musicVolume  -> music gain -> duck gain -----^
```

- Three buses: `master`, `sfx`, `music`. The music duck stage sits between the music bus
  and the master bus. Ducking never changes the saved music volume.
- Mute is applied only on the master gain. The SFX and music gains keep the slider values,
  so unmute restores the exact mix.
- Volume curve: `valueToGain(v) = clamp01(v) ** 2`. The curve is perceptual squared, so a
  slider at 0.5 is -12 dB, not -6 dB. `valueToGain(0) = 0` and `valueToGain(1) = 1`.
- Master headroom: the master node runs at `valueToGain(masterVolume) * 0.8`. 0.8 is
  -1.94 dB.
- Limiter: `DynamicsCompressor` with threshold -6 dBFS, knee 6 dB, ratio 12:1, attack 3 ms,
  release 250 ms. It is a safety net, not the mixer.
- Expected peak: one explosion sums to about 0.58 at the SFX bus. Music layers sum to about
  0.38 before the music gain, or 0.19 after the 0.7 slider. Stacked transients reach about
  -4 to -6 dBFS at the limiter input, so the limiter reduces peaks by a few dB only when
  several sounds overlap. Normal play stays below the threshold.
- Settings are read once from `loadSave()` at creation. `update(settings)` copies values;
  the engine keeps no live reference to the save object.

## Sounds

Sixteen ids. Each entry has a maximum duration and a per-play pitch variation. The engine
adds a decay variation of plus or minus 6 percent. Variation comes from one seeded
xorshift RNG, advanced once per `play()`. It is not used for timing, so it causes no drift.

| Id | Design | Max length |
|---|---|---|
| `uiClick` | High-passed noise tick plus a 1.8 kHz blip. | 40 ms |
| `build` | 150 Hz to 70 Hz wooden thunk, noise knock, soft 660/990 Hz chime. | 0.5 s |
| `upgrade` | Rising two-note bell, 660 Hz then 990 Hz. | 0.75 s |
| `sell` | Two low coin ticks through a band-pass, 80 ms apart. | 0.25 s |
| `shotLantern` | Bright pluck, 900 Hz to 620 Hz, plus a 1.8 kHz triangle. | 0.14 s |
| `shotCider` | Low pop 190 Hz to 70 Hz with a low-passed noise tail. | 0.2 s |
| `shotBell` | Inharmonic partials at 1, 2.76 and 5.4 times 520 Hz. | 0.5 s |
| `shotSpear` | Band-passed noise sweeping 2.4 kHz to 900 Hz. | 0.22 s |
| `impact` | Short low-passed noise burst and a 220 Hz body tick. | 0.09 s |
| `explosion` | 90 Hz to 38 Hz boom, noise tail, 60 Hz rumble. | 0.75 s |
| `enemyDeath` | Low-passed sawtooth falling 260 Hz to 120 Hz. | 0.4 s |
| `leak` | Shutter thud at 420 Hz low-pass, then a 110 Hz bell. | 1 s |
| `waveStart` | 196 Hz bell toll, three partials, plus a 98 Hz sub. | 1.2 s |
| `waveClear` | Warm rise G4, B4, D5. | 0.9 s |
| `victory` | Dawn motif C5, E5, G5, C6 over a warm pad. | 2.5 s |
| `defeat` | Minor fall A3, F3, D3 over a low 110 Hz tone. | 2 s |

Every voice starts at zero gain, ramps to its peak, ramps back to 0.0001, then to exact
zero before the source stops. No source starts or stops at a nonzero sample. Oscillator
stops happen 20 ms after the gain reaches zero.

## Music

- Eight bars, 4/4, 72 BPM. One loop is 26.67 seconds.
- D natural minor. One chord per bar: Dm, Bb, F, C, Dm, Gm, Bb, Am.
- Three layers: a sine and triangle pad per chord note, sparse bell plucks from the
  D-minor scale, and a soft frame drum on beats 1 and 3 with quiet rim noise on 2 and 4.
- Scheduler: `setInterval` every 25 ms with a 100 ms lookahead. Notes are scheduled with
  `AudioContext.currentTime`, not per-note timers. The bar index advances continuously, so
  the loop joins without a gap.
- If the tab is throttled and the next bar is more than 0.5 s late, the scheduler resyncs
  near the current time instead of firing a burst.
- Ducking: the music drops 5 dB over 250 ms while a wave runs. The engine derives the wave
  phase from `waveStart` and `waveClear`/`victory`/`defeat`, because the frozen API has no
  wave signal. `duckMusic(active)` exposes the same control on the richer return type.
- Music starts on `unlock()` and stops on `dispose()` or `stopMusic()`. Stopping fades the
  duck stage to zero over 180 ms, then stops the sources, then restores the stage.

## Unlock and persistence

- `createAudio()` creates no `AudioContext`. `play()` is a no-op before `unlock()`.
- `unlock()` creates the context, builds the graph, calls `resume()` when the context is
  suspended, and starts music. Repeated calls reuse the same context.
- A host without WebAudio, or a context that throws, leaves the system silent. The game
  keeps running.
- Settings: `masterVolume`, `sfxVolume`, `musicVolume` (0..1) and `muted`. They are read
  from `loadSave()` at creation. `update(settings)` applies a new snapshot. `setBusVolume`
  and `setMuted` apply one change each. Persisting is the caller's job with `saveSettings`.
- The demo page calls `saveSettings` on every slider and mute change. The UI should do the
  same from `UIActions.setSetting`.

## Integration wiring for `integration-3`

1. Create once: `const audio = createAudio();` in `PlayScene` (or pass it in from `main`).
   It reads the save settings itself.
2. Unlock on the first gesture, never at load:
   - add `window.addEventListener('pointerdown', () => audio.unlock(), { once: true })`;
   - add `window.addEventListener('keydown', () => audio.unlock(), { once: true })`;
   - or call `audio.unlock()` first in the UI click handler.
3. Map `RunEvent` to sound:

| Event | Sound |
|---|---|
| `towerFired` with `typeId = lantern` | `shotLantern` |
| `towerFired` with `typeId = cider` | `shotCider` |
| `towerFired` with `typeId = frost` | `shotBell` |
| `towerFired` with `typeId = spear` | `shotSpear` |
| `hit` with `projectileKind = cider` | `explosion` (at most one per 60 ms) |
| `hit` with any other kind | `impact` (at most one per 40 ms) |
| `kill` | `enemyDeath` (at most one per 50 ms) |
| `leak` | `leak` |
| `waveStart` | `waveStart` |
| `waveClear` | `waveClear` |
| `victory` | `victory` |
| `defeat` | `defeat` |

4. Actions have no events. When a UI action returns `{ ok: true }`, play `build`,
   `upgrade` or `sell`. Play `uiClick` on every UI button press.
5. Settings flow: `UIActions.setSetting(key, value)` updates the save, then calls
   `audio.update(settings)` and `saveSettings(settings)`. Do not call `audio.unlock()` from
   the settings screen if it opens without a gesture.
6. Throttle advice: keep at most about six SFX in any 50 ms window. The limits above are
   enough for a normal wave.

## Contract gaps

- The frozen `AudioAPI` has no music toggle, duck control, context state or gain readout.
  `createAudio` returns `AudioControls`, which extends `AudioAPI` with `startMusic`,
  `stopMusic`, `isMusicPlaying`, `duckMusic`, `isUnlocked`, `contextState`, `getMixGains`
  and `dispose`. A scene typed as `AudioAPI` still compiles. The UI cannot reach the music
  toggle through the frozen interface.
- There is no wave-phase field, so ducking relies on the wave sound events. Pause does not
  unduck; the music continues under a paused game.
- `Settings` has no `musicEnabled` field. A music on/off choice does not persist.
- The snapshot has no settings object. The UI owns settings and must push them to audio.

## Verification

```bash
npx vitest run tests/audio
npm run typecheck
npx vite build --outDir .check-audio --emptyOutDir
node tools/dev/shot.mjs http://localhost:5177/ docs/screenshots/audio-root.png 1280 900
node src/audio/shot-extra.mjs
```

Results on 2026-11-26:

- `tests/audio/mix.test.ts`: 15 tests. Curve endpoints, monotonicity, clamping, dB round
  trip, mute maths, settings merge.
- `tests/audio/sounds.test.ts`: 6 tests. Complete unique id list, one design per id, SFX
  length limits, shot variation.
- `tests/audio/engine.test.ts`: 15 tests. Unlock gate, single context, safe failure, save
  settings, mute, bus clamp, node creation, music scheduler with fake timers.
- Total 36 tests, all passing. `npm run typecheck` passes. The scratch Vite build passes.
- `docs/screenshots/audio-demo.png` (1280x900): context `running`, muted, master -inf dB,
  SFX 0 dB, music -6.2 dB, music playing, 16 sound buttons.
- `docs/screenshots/audio-demo-mobile.png` (390x844): context `running`, unmuted, master
  -1.9 dB after the demo clicks. No console errors, no page errors, no failed requests.
