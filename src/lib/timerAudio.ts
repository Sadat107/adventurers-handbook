// Shared Web Audio utility for On the Clock and Workout Rest & Interval Timer

const STOPWATCH_SOUND_URL = '/sounds/stopwatch-tick.mp3';
const STOPWATCH_VOLUME = 0.65;
const STOPWATCH_FADE_SEC = 0.02;

let sharedAudioCtx: AudioContext | null = null;
const activeTimeouts = new Set<number>();
const activeOscillators = new Set<OscillatorNode>();

let cachedStopwatchCtx: AudioContext | null = null;
let cachedStopwatchBuffer: AudioBuffer | null = null;
let stopwatchLoadPromise: Promise<AudioBuffer | null> | null = null;

let activeStopwatchSource: AudioBufferSourceNode | null = null;
let activeStopwatchGain: GainNode | null = null;
let swDesiredPlaying = false;
let swPlaybackToken = 0;

function getAudioContextConstructor(): typeof AudioContext | null {
  if (typeof window === 'undefined') return null;
  return (
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext ||
    null
  );
}

function getOrCreateAudioContext(): AudioContext | null {
  const Ctor = getAudioContextConstructor();
  if (!Ctor) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
    sharedAudioCtx = new Ctor();
  }
  return sharedAudioCtx;
}

/**
 * Lazily initializes and resumes the shared AudioContext inside a user click gesture
 * so iOS Safari and Android Chrome allow Web Audio playback when timers finish.
 */
export function unlockTimerAudio(): void {
  try {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
  } catch {
    // Ignore autoplay / hardware audio restrictions
  }
}

/**
 * Immediately clears pending scheduled chime rings and stops any active oscillators.
 */
export function stopChimes(): void {
  if (typeof window !== 'undefined') {
    activeTimeouts.forEach(id => {
      window.clearTimeout(id);
    });
  }
  activeTimeouts.clear();

  activeOscillators.forEach(osc => {
    try {
      osc.stop();
      osc.disconnect();
    } catch {
      // Oscillator already stopped
    }
  });
  activeOscillators.clear();
}

function playSingleChimeHit(ctx: AudioContext, notes: number[]): void {
  const now = ctx.currentTime;
  notes.forEach((freq, idx) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const start = now + idx * 0.11;
    const stop = start + 1.45;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(0.18, start + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, stop);

    osc.connect(gain);
    gain.connect(ctx.destination);
    activeOscillators.add(osc);
    osc.onended = () => {
      activeOscillators.delete(osc);
    };
    osc.start(start);
    osc.stop(stop);
  });
}

/**
 * Plays 3 distinct pleasant chimes spread across ~5 seconds (t = 0.0s, 1.7s, 3.4s).
 * Cancels any previously ringing chimes first and returns a cancel handle.
 */
export function playTripleChime(): () => void {
  if (typeof window === 'undefined') return () => {};
  stopChimes();

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return () => {};
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const schedule: { delayMs: number; notes: number[] }[] = [
      { delayMs: 0, notes: [880, 1108.73, 1318.51] },
      { delayMs: 1700, notes: [880, 1108.73, 1318.51] },
      { delayMs: 3400, notes: [987.77, 1318.51, 1760.0] },
    ];

    schedule.forEach(({ delayMs, notes }) => {
      if (delayMs === 0) {
        playSingleChimeHit(ctx, notes);
      } else {
        const timeoutId = window.setTimeout(() => {
          activeTimeouts.delete(timeoutId);
          const currentCtx = getOrCreateAudioContext();
          if (currentCtx && currentCtx.state !== 'closed') {
            if (currentCtx.state === 'suspended') {
              void currentCtx.resume().catch(() => {});
            }
            playSingleChimeHit(currentCtx, notes);
          }
        }, delayMs);
        activeTimeouts.add(timeoutId);
      }
    });
  } catch {
    // Ignore audio context errors when blocked
  }

  return stopChimes;
}

function loadStopwatchBuffer(ctx: AudioContext): Promise<AudioBuffer | null> {
  if (cachedStopwatchCtx === ctx && cachedStopwatchBuffer) {
    return Promise.resolve(cachedStopwatchBuffer);
  }
  if (cachedStopwatchCtx === ctx && stopwatchLoadPromise) {
    return stopwatchLoadPromise;
  }

  cachedStopwatchCtx = ctx;
  cachedStopwatchBuffer = null;

  const promise = (async (): Promise<AudioBuffer | null> => {
    try {
      const response = await fetch(STOPWATCH_SOUND_URL);
      if (!response.ok) return null;
      const arrayBuffer = await response.arrayBuffer();
      if (ctx.state === 'closed') return null;
      const decoded = await ctx.decodeAudioData(arrayBuffer);
      if (cachedStopwatchCtx === ctx) {
        cachedStopwatchBuffer = decoded;
      }
      return decoded;
    } catch {
      return null;
    } finally {
      if (cachedStopwatchCtx === ctx) {
        stopwatchLoadPromise = null;
      }
    }
  })();

  stopwatchLoadPromise = promise;
  return promise;
}

function disconnectStopwatchNodes(
  source: AudioBufferSourceNode,
  gain: GainNode,
): void {
  try {
    source.onended = null;
    source.disconnect();
  } catch {
    // Source already disconnected
  }
  try {
    gain.disconnect();
  } catch {
    // Gain already disconnected
  }
}

function beginStopwatchLoop(
  ctx: AudioContext,
  buffer: AudioBuffer,
  token: number,
): void {
  if (!swDesiredPlaying || token !== swPlaybackToken || ctx.state === 'closed') {
    return;
  }
  if (activeStopwatchSource) {
    return;
  }

  try {
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const gain = ctx.createGain();
    const now = ctx.currentTime;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(STOPWATCH_VOLUME, now + STOPWATCH_FADE_SEC);

    source.connect(gain);
    gain.connect(ctx.destination);

    activeStopwatchSource = source;
    activeStopwatchGain = gain;

    source.onended = () => {
      if (activeStopwatchSource === source) {
        activeStopwatchSource = null;
        activeStopwatchGain = null;
      }
      disconnectStopwatchNodes(source, gain);
    };

    source.start(now);
  } catch {
    activeStopwatchSource = null;
    activeStopwatchGain = null;
  }
}

/**
 * Fetches/decodes `/sounds/stopwatch-tick.mp3` once and loops it smoothly with a ~20 ms fade-in.
 * Fails silently if fetching or decoding is unavailable.
 */
export function startMechanicalStopwatchTick(): void {
  if (typeof window === 'undefined') return;
  if (swDesiredPlaying) return;

  swPlaybackToken += 1;
  const token = swPlaybackToken;
  swDesiredPlaying = true;

  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx || ctx.state === 'closed') {
      swDesiredPlaying = false;
      return;
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }

    if (cachedStopwatchCtx === ctx && cachedStopwatchBuffer) {
      beginStopwatchLoop(ctx, cachedStopwatchBuffer, token);
      return;
    }

    void loadStopwatchBuffer(ctx).then(buffer => {
      if (!buffer) {
        if (token === swPlaybackToken) {
          swDesiredPlaying = false;
        }
        return;
      }
      beginStopwatchLoop(ctx, buffer, token);
    });
  } catch {
    swDesiredPlaying = false;
    // Graceful silent fallback if Web Audio is unavailable
  }
}

/**
 * Immediately fades out (~20 ms), stops, and disconnects any active looping stopwatch sound,
 * and cancels any pending async buffer loads from starting a stale loop.
 */
export function stopMechanicalStopwatchTick(): void {
  swDesiredPlaying = false;
  swPlaybackToken += 1;

  const source = activeStopwatchSource;
  const gain = activeStopwatchGain;
  activeStopwatchSource = null;
  activeStopwatchGain = null;

  if (!source || !gain) return;

  try {
    const ctx = sharedAudioCtx;
    if (ctx && ctx.state === 'running') {
      const now = ctx.currentTime;
      const stopAt = now + STOPWATCH_FADE_SEC;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(0.0001, gain.gain.value), now);
      gain.gain.linearRampToValueAtTime(0.0001, stopAt);
      source.stop(stopAt + 0.004);
    } else {
      source.stop();
      disconnectStopwatchNodes(source, gain);
    }
  } catch {
    disconnectStopwatchNodes(source, gain);
  }
}
