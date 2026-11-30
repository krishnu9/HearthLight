// D6 gate: prove that Phaser creates no AudioContext at boot and that the game's own audio
// engine creates exactly one, after the first pointer gesture, and that it is running.
//
// Usage: node tools/integration/audio-context.mjs
// Requires a dev server on http://localhost:5174/.
import { chromium } from 'playwright';

const URL = process.env.TD_URL ?? 'http://localhost:5174/';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });

const consoleErrors = [];
const pageErrors = [];
page.on('console', (message) => {
  if (message.type() === 'error') consoleErrors.push(message.text());
});
page.on('pageerror', (error) => pageErrors.push(String(error)));

// Patch the constructors before any page script runs. Every constructed context is recorded
// with its initial state and its state history.
await page.addInitScript(() => {
  const counter = { total: 0, instances: [] };
  window.__audioContexts = counter;
  const NativeAC = window.AudioContext;
  const NativeWk = window.webkitAudioContext;

  const wrap = (Native, label) => {
    if (!Native) return Native;
    return new Proxy(Native, {
      construct(target, args) {
        const instance = Reflect.construct(target, args);
        const record = {
          label,
          initialState: instance.state,
          state: instance.state,
          history: [instance.state],
        };
        counter.total += 1;
        counter.instances.push(record);
        try {
          instance.addEventListener('statechange', () => {
            record.state = instance.state;
            record.history.push(instance.state);
          });
        } catch {
          // A host without an event target still records the initial state.
        }
        return instance;
      },
    });
  };

  if (NativeAC) window.AudioContext = wrap(NativeAC, 'AudioContext');
  if (NativeWk && NativeWk !== NativeAC) {
    window.webkitAudioContext = wrap(NativeWk, 'webkitAudioContext');
  }
});

function assert(condition, message) {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const report = {
  url: URL,
  before: null,
  after: null,
  sfxCalled: false,
  consoleErrors,
  pageErrors,
};

try {
  await page.goto(URL, { waitUntil: 'load' });
  await page.waitForFunction(
    () => Boolean(window.game) && window.game.isBooted && window.game.scene.isActive('menu'),
    null,
    { timeout: 15000 },
  );
  await sleep(1200);

  report.before = await page.evaluate(() => {
    const engine = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioContexts.total,
      states: window.__audioContexts.instances.map((entry) => entry.state),
      engineCreated: Boolean(engine),
      engineUnlocked: engine?.isUnlocked?.() ?? null,
      engineContextState: engine?.contextState?.() ?? null,
      musicPlaying: engine?.isMusicPlaying?.() ?? null,
    };
  });

  // One real pointer gesture on the menu Start button.
  const rect = await page.evaluate(() => {
    const canvas = document.querySelector('#game canvas');
    const box = canvas.getBoundingClientRect();
    return { left: box.left, top: box.top, width: box.width, height: box.height };
  });
  const clickX = rect.left + (640 / 1280) * rect.width;
  const clickY = rect.top + (500 / 800) * rect.height;
  await page.mouse.click(clickX, clickY);

  await page.waitForFunction(
    () => Boolean(window.__td) && window.game.scene.isActive('play'),
    null,
    { timeout: 15000 },
  );
  await sleep(1500);

  report.after = await page.evaluate(() => {
    const engine = window.game.registry.get('hearthlight.audio');
    return {
      contexts: window.__audioContexts.total,
      states: window.__audioContexts.instances.map((entry) => ({
        label: entry.label,
        initialState: entry.initialState,
        state: entry.state,
        history: entry.history,
      })),
      engineUnlocked: engine?.isUnlocked?.() ?? null,
      engineContextState: engine?.contextState?.() ?? null,
      musicPlaying: engine?.isMusicPlaying?.() ?? null,
      playPhase: window.__td?.snapshot?.().phase ?? null,
    };
  });

  // Exercise one SFX through the public engine. No error is thrown and the console stays clean.
  await page.evaluate(() => {
    window.game.registry.get('hearthlight.audio').play('uiClick');
  });
  await sleep(250);
  report.sfxCalled = true;

  assert(report.before.contexts === 0, 'no AudioContext before any gesture');
  assert(report.before.engineContextState === 'uninitialized', 'engine has no context before gesture');
  assert(report.before.musicPlaying === false, 'music is silent before the gesture');
  assert(report.after.contexts === 1, `exactly one AudioContext after the click (got ${report.after.contexts})`);
  assert(report.after.engineUnlocked === true, 'the game engine owns the unlocked context');
  assert(report.after.engineContextState === 'running', 'the game context is running');
  assert(report.after.musicPlaying === true, 'music is playing');
  assert(
    report.after.states.every((entry) => entry.state === 'running'),
    'every recorded context is running',
  );
  assert(consoleErrors.length === 0, 'no console errors');
  assert(pageErrors.length === 0, 'no page errors');

  report.verdict = 'pass';
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 0;
} catch (error) {
  report.verdict = 'fail';
  report.error = String(error && error.stack ? error.stack : error);
  console.log(JSON.stringify(report, null, 2));
  process.exitCode = 1;
} finally {
  await browser.close();
}
