/**
 * Dev demo for the audio module. Vite serves it at `/src/audio/demo.html` in dev.
 * It is not linked from the game page. The Playwright helper `shot-extra.mjs`
 * drives this page for the screenshots in `docs/screenshots/`.
 */

import { loadSave, saveSettings } from '../game/rules/save';
import type { Settings } from '../game/types';
import {
  SOUND_DESIGN,
  SOUND_IDS,
  createAudio,
  formatDb,
  valueToGain,
  type AudioBus,
  type MixGains,
  type SoundId,
} from './index';

function must<T extends HTMLElement>(id: string): T {
  const element = document.getElementById(id);
  if (!element) throw new Error(`Missing element #${id}`);
  return element as T;
}

let settings: Settings = loadSave().settings;
const audio = createAudio();

const enableButton = must<HTMLButtonElement>('enable');
const muteButton = must<HTMLButtonElement>('mute');
const musicButton = must<HTMLButtonElement>('music-toggle');
const statusLine = must<HTMLParagraphElement>('status');
const soundGrid = must<HTMLDivElement>('sounds');

let musicOn = true;

interface SliderSpec {
  input: string;
  output: string;
  bus: AudioBus;
  key: 'masterVolume' | 'sfxVolume' | 'musicVolume';
}

const SLIDERS: readonly SliderSpec[] = [
  { input: 'vol-master', output: 'out-master', bus: 'master', key: 'masterVolume' },
  { input: 'vol-sfx', output: 'out-sfx', bus: 'sfx', key: 'sfxVolume' },
  { input: 'vol-music', output: 'out-music', bus: 'music', key: 'musicVolume' },
];

const sliderInputs = SLIDERS.map((spec) => {
  const input = must<HTMLInputElement>(spec.input);
  const output = must<HTMLOutputElement>(spec.output);
  input.value = String(settings[spec.key]);
  paintSlider(input, output);
  input.addEventListener('input', () => {
    settings[spec.key] = Number(input.value);
    audio.setBusVolume(spec.bus, settings[spec.key]);
    paintSlider(input, output);
    saveSettings(settings);
    refresh();
  });
  return input;
});

function paintSlider(
  input: HTMLInputElement,
  output: HTMLOutputElement,
): void {
  const value = Number(input.value);
  const percent = Math.round(value * 100);
  output.textContent = `${percent}% / ${formatDb(valueToGain(value))}`;
}

for (const id of SOUND_IDS) {
  const design = SOUND_DESIGN[id];
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'sound';
  button.dataset.sound = id;
  button.title = design.description;
  button.setAttribute('aria-label', `Play ${design.label} (${id})`);

  const name = document.createElement('span');
  name.className = 'name';
  name.textContent = design.label;
  const code = document.createElement('span');
  code.className = 'id';
  code.textContent = id;

  button.append(name, code);
  button.addEventListener('click', () => playNow(id));
  soundGrid.append(button);
}

function playNow(id: SoundId): void {
  if (!audio.isUnlocked()) {
    audio.unlock();
    window.setTimeout(() => {
      audio.play(id);
      refresh();
    }, 80);
    return;
  }
  audio.play(id);
  refresh();
}

enableButton.addEventListener('click', () => {
  audio.unlock();
  enableButton.disabled = true;
  enableButton.textContent = 'Audio enabled';
  window.setTimeout(() => {
    audio.play('uiClick');
    refresh();
  }, 80);
});

muteButton.addEventListener('click', () => {
  settings.muted = !settings.muted;
  audio.setMuted(settings.muted);
  saveSettings(settings);
  paintMute();
  refresh();
});

function paintMute(): void {
  muteButton.textContent = settings.muted ? 'Unmute' : 'Mute';
  muteButton.setAttribute('aria-pressed', String(settings.muted));
}

musicButton.addEventListener('click', () => {
  musicOn = !musicOn;
  if (musicOn) audio.startMusic();
  else audio.stopMusic();
  musicButton.textContent = `Music: ${musicOn ? 'on' : 'off'}`;
  musicButton.setAttribute('aria-pressed', String(musicOn));
  refresh();
});

function refresh(): void {
  const gains = audio.getMixGains();
  const music = audio.isMusicPlaying()
    ? 'playing'
    : musicOn
      ? 'ready'
      : 'off';
  statusLine.textContent = [
    `Context: ${audio.contextState()}`,
    `master ${formatDb(gains.master)}`,
    `SFX ${formatDb(gains.sfx)}`,
    `music ${formatDb(gains.music)}`,
    gains.muted ? 'muted' : 'unmuted',
    `music ${music}`,
  ].join(' | ');
}

interface AudioDemoState {
  contextState: string;
  muted: boolean;
  musicPlaying: boolean;
  gains: MixGains;
  gainDb: { master: string; sfx: string; music: string };
  sounds: number;
  sliders: { master: number; sfx: number; music: number };
  settings: Settings;
}

declare global {
  interface Window {
    __audioDemo?: () => AudioDemoState;
  }
}

window.__audioDemo = () => {
  const gains = audio.getMixGains();
  return {
    contextState: audio.contextState(),
    muted: audio.isMuted(),
    musicPlaying: audio.isMusicPlaying(),
    gains,
    gainDb: {
      master: formatDb(gains.master),
      sfx: formatDb(gains.sfx),
      music: formatDb(gains.music),
    },
    sounds: SOUND_IDS.length,
    sliders: {
      master: sliderInputs[0]?.valueAsNumber ?? 0,
      sfx: sliderInputs[1]?.valueAsNumber ?? 0,
      music: sliderInputs[2]?.valueAsNumber ?? 0,
    },
    settings: { ...settings },
  };
};

paintMute();
refresh();
window.setInterval(refresh, 200);
