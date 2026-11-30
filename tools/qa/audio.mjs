// A10 audio evidence. Checks the unlock gate (exactly one AudioContext after the first
// gesture), the 16-sound API, the music start, the wave duck, bus/mute gain maths, and
// settings persistence across a reload. Headless Chrome has no speaker: this proves the
// graph and the numbers, not audible quality.
//
// Usage: TD_URL=http://localhost:5175/ node tools/qa/audio.mjs
import { assert, attachLogs, launch, runScript, shot, sleep, startPlay, warm } from './lib.mjs';

const URL = process.env.TD_URL ?? 'http://localhost:5175/';

const INIT_SCRIPT = () => {
  const Original = window.AudioContext || window.webkitAudioContext;
  window.__audioStats = { contexts: 0, gains: [], stacks: [] };
  if (!Original) return;
  const OriginalContext = Original;
  const wrapped = function (...args) {
    const context = new OriginalContext(...args);
    window.__audioStats.contexts += 1;
    window.__audioStats.lastContext = context;
    window.__audioStats.stacks.push(String(new Error('AudioContext created').stack ?? '').split('\n').slice(1, 6).join(' | '));
    return context;
  };
  wrapped.prototype = OriginalContext.prototype;
  window.AudioContext = wrapped;
  if (window.webkitAudioContext) window.webkitAudioContext = wrapped;
  const originalCreateGain = OriginalContext.prototype.createGain;
  OriginalContext.prototype.createGain = function (...args) {
    const node = originalCreateGain.apply(this, args);
    try {
      window.__audioStats.gains.push(node);
    } catch {
      // ignore
    }
    return node;
  };
};

await runScript(async ({ browser, report }) => {
  await warm(URL);
  const { context, page } = await launch(browser, { width: 1280, height: 900 }, { initScript: INIT_SCRIPT });
  attachLogs(page, report);

  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(600);

  const beforeGesture = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioStats.contexts,
      stacks: window.__audioStats.stacks,
      unlocked: audio.isUnlocked(),
      state: audio.contextState(),
      music: audio.isMusicPlaying(),
      gains: audio.getMixGains(),
      ctxExists: Boolean(window.__audioStats.lastContext),
    };
  });
  assert(beforeGesture.unlocked === false, 'the game audio engine is locked before the first gesture');
  assert(beforeGesture.state === 'uninitialized', `the game audio context is uninitialized before the gesture (got ${beforeGesture.state})`);
  assert(beforeGesture.music === false, 'music does not start on page load');
  const audioWarnings = report.consoleWarnings.filter((text) => /audio|autoplay|AudioContext/i.test(text));
  assert(audioWarnings.length === 0, `no audio warning before the gesture (${audioWarnings.join(' | ')})`);
  report.data.beforeGesture = beforeGesture;

  // First gesture: Enter starts the run and unlocks audio.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(900);

  const afterGesture = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioStats.contexts,
      unlocked: audio.isUnlocked(),
      state: audio.contextState(),
      music: audio.isMusicPlaying(),
      gains: audio.getMixGains(),
      gainNodeCount: window.__audioStats.gains.length,
    };
  });
  assert(afterGesture.contexts - beforeGesture.contexts === 1, `the game engine creates exactly one AudioContext on the gesture (boot ${beforeGesture.contexts}, after ${afterGesture.contexts})`);
  assert(afterGesture.unlocked === true, 'audio unlocks on the first gesture');
  assert(afterGesture.music === true, 'music starts after unlock');
  assert(['running', 'suspended'].includes(afterGesture.state), `context state is real (got ${afterGesture.state})`);
  report.data.afterGesture = { ...afterGesture, stacks: await page.evaluate(() => window.__audioStats.stacks) };

  // Play three sounds and the wave-start duck.
  const sounds = await page.evaluate(async () => {
    const audio = window.game.registry.get('hearthlight.audio');
    const played = [];
    for (const id of ['uiClick', 'build', 'shotLantern']) {
      try {
        audio.play(id);
        played.push({ id, ok: true });
      } catch (error) {
        played.push({ id, ok: false, error: String(error) });
      }
    }
    const before = audio.getMixGains();
    const beforeGains = window.__audioStats.gains.map((node) => node.gain.value);
    return { played, before, beforeGains };
  });
  assert(sounds.played.every((row) => row.ok), 'three SFX play without throwing');

  // Start a wave: the engine ducks the music on waveStart, 5 dB over 250 ms.
  await page.evaluate(() => window.__td.startWave());
  await sleep(500);
  const duck = await page.evaluate((beforeGains) => {
    const audio = window.game.registry.get('hearthlight.audio');
    const after = window.__audioStats.gains.map((node) => node.gain.value);
    const changed = [];
    for (let i = 0; i < Math.min(beforeGains.length, after.length); i += 1) {
      if (Math.abs(after[i] - beforeGains[i]) > 0.05) {
        changed.push({ index: i, before: beforeGains[i], after: after[i] });
      }
    }
    return { gains: audio.getMixGains(), changed, afterState: audio.contextState(), music: audio.isMusicPlaying() };
  }, sounds.beforeGains);
  const ducked = duck.changed.filter((row) => row.before > 0.9 && row.after > 0.4 && row.after < 0.75);
  assert(ducked.length >= 1, `a gain drops about 5 dB on waveStart (changed ${JSON.stringify(duck.changed)})`);
  report.data.duck = { ...duck, ducked };
  report.data.sounds = sounds.played;

  // Bus and mute maths through the public API.
  const mixer = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    const base = audio.getMixGains();
    audio.setBusVolume('sfx', 0.5);
    const half = audio.getMixGains();
    audio.setMuted(true);
    const muted = audio.getMixGains();
    audio.setBusVolume('sfx', 1);
    audio.setMuted(false);
    const restored = audio.getMixGains();
    return { base, half, muted, restored };
  });
  assert(Math.abs(mixer.half.sfx - 0.25) < 0.001, `sfx at 0.5 gives gain 0.25 (got ${mixer.half.sfx})`);
  assert(mixer.muted.master === 0, `mute zeroes the master gain (got ${mixer.muted.master})`);
  assert(mixer.muted.sfx === mixer.half.sfx && mixer.muted.music === mixer.base.music, 'mute leaves the bus gains alone');
  assert(Math.abs(mixer.restored.master - mixer.base.master) < 0.001, 'unmute restores the master gain');
  report.data.mixer = mixer;

  // Settings persistence through the real settings panel.
  await page.keyboard.press('Escape');
  await sleep(300);
  await page.locator('[data-action="settings"]').click();
  await sleep(300);
  await page.locator('.hl-slider').nth(0).evaluate((element) => {
    element.value = '40';
    element.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await page.locator('[data-setting="muted"]').click();
  await sleep(300);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}'));
  assert(saved.settings?.muted === true, 'mute persists through setSetting');
  assert(Math.abs((saved.settings?.masterVolume ?? -1) - 0.4) < 0.001, `master volume 0.4 persists (got ${saved.settings?.masterVolume})`);
  await shot(page, 'qa-audio-settings.png');

  await page.reload({ waitUntil: 'load' });
  await page.waitForFunction(() => window.game?.scene?.isActive('menu') ?? false, null, { timeout: 20000 });
  await sleep(600);
  const afterReload = await page.evaluate(() => {
    const audio = window.game.registry.get('hearthlight.audio');
    return {
      unlocked: audio.isUnlocked(),
      state: audio.contextState(),
      contexts: window.__audioStats.contexts,
      gains: audio.getMixGains(),
      saved: JSON.parse(localStorage.getItem('hearthlight.save') ?? '{}').settings,
    };
  });
  assert(afterReload.unlocked === false && afterReload.state === 'uninitialized', 'a reload goes back to the locked engine state');
  assert(afterReload.gains.muted === true, 'the saved mute is loaded into the mix');
  assert(afterReload.gains.master === 0, 'the loaded mute zeroes the master gain');
  assert(Math.abs(afterReload.gains.sfx - 1) < 0.001, 'the saved default sfx volume loads');
  report.data.afterReload = afterReload;

  // One more gesture after reload: still exactly one new context.
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => Boolean(window.__td) && window.__td.game.scene.isActive('play'), null, { timeout: 20000 });
  await sleep(600);
  const afterReloadGesture = await page.evaluate(() => ({
    contexts: window.__audioStats.contexts,
    unlocked: window.game.registry.get('hearthlight.audio').isUnlocked(),
    state: window.game.registry.get('hearthlight.audio').contextState(),
    gains: window.game.registry.get('hearthlight.audio').getMixGains(),
  }));
  assert(afterReloadGesture.contexts - afterReload.contexts === 1, `one engine context after the reload gesture (boot ${afterReload.contexts}, after ${afterReloadGesture.contexts})`);
  report.data.afterReloadGesture = afterReloadGesture;

  report.checks.unlockGate = true;
  report.checks.singleContext = true;
  report.checks.sounds = true;
  report.checks.music = true;
  report.checks.duck = true;
  report.checks.mixer = true;
  report.checks.persistence = true;
  report.checks.silentConsole = report.consoleErrors.length === 0;
  report.steps.push('pass');
});
