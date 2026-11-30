/**
 * A tiny fake WebAudio graph for the engine tests. It records node creation so the
 * tests can prove the unlock gate and the scheduling without a browser.
 */

import type {
  AudioBufferLike,
  AudioCtx,
  AudioNodeLike,
  AudioParamLike,
  BiquadFilterLike,
  BufferSourceLike,
  CompressorLike,
  GainLike,
  OscillatorLike,
} from '../../src/audio/webaudio';

export class FakeParam implements AudioParamLike {
  value = 1;
  calls: Array<{ method: string; value: number; time: number }> = [];

  setValueAtTime(value: number, time: number): void {
    this.value = value;
    this.calls.push({ method: 'set', value, time });
  }

  linearRampToValueAtTime(value: number, time: number): void {
    this.value = value;
    this.calls.push({ method: 'linear', value, time });
  }

  exponentialRampToValueAtTime(value: number, time: number): void {
    this.value = value;
    this.calls.push({ method: 'exponential', value, time });
  }

  cancelScheduledValues(time: number): void {
    this.calls.push({ method: 'cancel', value: 0, time });
  }
}

export class FakeNode implements AudioNodeLike {
  readonly connections: AudioNodeLike[] = [];
  disconnectCount = 0;

  connect(destination: AudioNodeLike): AudioNodeLike {
    this.connections.push(destination);
    return destination;
  }

  disconnect(): void {
    this.disconnectCount += 1;
    this.connections.length = 0;
  }
}

export class FakeGain extends FakeNode implements GainLike {
  gain = new FakeParam();
}

export class FakeOscillator extends FakeNode implements OscillatorLike {
  type: OscillatorType = 'sine';
  frequency = new FakeParam();
  detune = new FakeParam();
  onended: (() => void) | null = null;
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(when = 0): void {
    this.stoppedAt = when;
    this.onended?.();
  }
}

export class FakeFilter extends FakeNode implements BiquadFilterLike {
  type: BiquadFilterType = 'lowpass';
  frequency = new FakeParam();
  Q = new FakeParam();
  gain = new FakeParam();
}

export class FakeBuffer implements AudioBufferLike {
  private readonly channels: Float32Array[];

  constructor(numberOfChannels: number, length: number) {
    this.channels = Array.from(
      { length: Math.max(1, numberOfChannels) },
      () => new Float32Array(length),
    );
  }

  getChannelData(channel: number): Float32Array {
    return this.channels[channel] ?? this.channels[0] ?? new Float32Array(1);
  }
}

export class FakeBufferSource extends FakeNode implements BufferSourceLike {
  buffer: AudioBufferLike | null = null;
  loop = false;
  onended: (() => void) | null = null;
  startedAt: number | null = null;
  stoppedAt: number | null = null;

  start(when = 0): void {
    this.startedAt = when;
  }

  stop(when = 0): void {
    this.stoppedAt = when;
    this.onended?.();
  }
}

export class FakeCompressor extends FakeNode implements CompressorLike {
  threshold = new FakeParam();
  knee = new FakeParam();
  ratio = new FakeParam();
  attack = new FakeParam();
  release = new FakeParam();
  readonly reduction = 0;
}

/** The fake context. `state` and `currentTime` are mutable for the tests. */
export class FakeAudioContext implements AudioCtx {
  readonly sampleRate = 48000;
  currentTime = 0;
  state = 'suspended';
  readonly destination = new FakeNode();

  readonly gains: FakeGain[] = [];
  readonly oscillators: FakeOscillator[] = [];
  readonly filters: FakeFilter[] = [];
  readonly sources: FakeBufferSource[] = [];
  readonly buffers: FakeBuffer[] = [];
  readonly compressors: FakeCompressor[] = [];

  resumeCalls = 0;
  closeCalls = 0;

  createGain(): FakeGain {
    const node = new FakeGain();
    this.gains.push(node);
    return node;
  }

  createOscillator(): FakeOscillator {
    const node = new FakeOscillator();
    this.oscillators.push(node);
    return node;
  }

  createBiquadFilter(): FakeFilter {
    const node = new FakeFilter();
    this.filters.push(node);
    return node;
  }

  createBuffer(
    numberOfChannels: number,
    length: number,
    _sampleRate: number,
  ): FakeBuffer {
    const buffer = new FakeBuffer(numberOfChannels, length);
    this.buffers.push(buffer);
    return buffer;
  }

  createBufferSource(): FakeBufferSource {
    const node = new FakeBufferSource();
    this.sources.push(node);
    return node;
  }

  createDynamicsCompressor(): FakeCompressor {
    const node = new FakeCompressor();
    this.compressors.push(node);
    return node;
  }

  resume(): Promise<void> {
    this.resumeCalls += 1;
    this.state = 'running';
    return Promise.resolve();
  }

  close(): Promise<void> {
    this.closeCalls += 1;
    this.state = 'closed';
    return Promise.resolve();
  }

  /** Total voices currently created, for the "no-op before unlock" assertions. */
  voiceCount(): number {
    return this.oscillators.length + this.sources.length;
  }
}
