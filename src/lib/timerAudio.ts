// Shared Web Audio utility for On the Clock and Workout Rest & Interval Timer

const STOPWATCH_SOUND_URL = '/sounds/stopwatch-tick.mp3';
/** Soft background volume for the mechanical stopwatch loop. */
export const STOPWATCH_VOLUME = 0.07;
/** Gentle high-frequency roll-off (Hz) to simulate distant placement. */
export const STOPWATCH_LOWPASS_HZ = 2000;
const STOPWATCH_FADE_SEC = 0.02;

let sharedAudioCtx: AudioContext | null = null;
const activeTimeouts = new Set<number>();
const activeOscillators = new Set<OscillatorNode>();

let cachedStopwatchCtx: AudioContext | null = null;
let cachedStopwatchBuffer: AudioBuffer | null = null;
let stopwatchLoadPromise: Promise<AudioBuffer | null> | null = null;

let activeStopwatchSource: AudioBufferSourceNode | null = null;
let activeStopwatchFilter: BiquadFilterNode | null = null;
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

/**
 * Builds a phase-aligned, gapless loop buffer from an MP3-decoded AudioBuffer by:
 * 1) Skipping MP3 encoder start/end padding (working inside [2.0s, duration - 2.0s]),
 * 2) Choosing `startSample` inside 2.0s–2.6s at the end of a quiet valley just before a tick transient,
 * 3) Finding the highest-correlation matching tick-tack phase `endSample` inside [duration - 6.0s, duration - 2.0s]
 *    using a 1.5s normalized envelope cross-correlation + ±5ms full-sample waveform refinement,
 * 4) Copying [startSample, endSample) and applying a 15ms linear crossfade across the final F samples.
 */
function createSeamlessLoopBuffer(
  ctx: AudioContext,
  rawBuffer: AudioBuffer,
): AudioBuffer {
  const sampleRate = rawBuffer.sampleRate;
  const numChannels = rawBuffer.numberOfChannels;
  const totalSamples = rawBuffer.length;
  const F = Math.round(sampleRate * 0.015);

  if (
    rawBuffer.duration <= 8 ||
    totalSamples <= Math.round(sampleRate * 8) ||
    numChannels === 0 ||
    F <= 0
  ) {
    return rawBuffer;
  }

  try {
    const channels: Float32Array[] = [];
    for (let c = 0; c < numChannels; c++) {
      channels.push(rawBuffer.getChannelData(c));
    }

    // 1. Compute lightweight mono amplitude envelope (~2 ms hop / ~500 Hz)
    const hop = Math.max(1, Math.round(sampleRate * 0.002));
    const envLen = Math.floor(totalSamples / hop);
    const env = new Float32Array(envLen);

    for (let i = 0; i < envLen; i++) {
      const base = i * hop;
      let sumAbs = 0;
      for (let j = 0; j < hop; j++) {
        let mono = 0;
        for (let c = 0; c < numChannels; c++) {
          mono += channels[c][base + j];
        }
        sumAbs += Math.abs(mono / numChannels);
      }
      env[i] = sumAbs / hop;
    }

    // 2. Find clean startSample inside [2.0s, 2.6s] at the end of a quiet valley right before a tick transient
    const startMinEnv = Math.max(
      Math.ceil(F / hop) + 1,
      Math.floor((2.0 * sampleRate) / hop),
    );
    const startMaxEnv = Math.min(
      envLen - Math.round(2.0 / 0.002),
      Math.floor((2.6 * sampleRate) / hop),
    );
    const fadeHops = Math.max(1, Math.round(F / hop));
    const aheadHops = Math.max(3, Math.round((0.025 * sampleRate) / hop));

    let peakStartEnv = 0;
    for (let e = startMinEnv; e <= startMaxEnv; e++) {
      if (env[e] > peakStartEnv) peakStartEnv = env[e];
    }

    const preWindowEnergy = (idx: number): number => {
      let sum = 0;
      for (let k = 1; k <= fadeHops; k++) {
        sum += env[idx - k];
      }
      return sum / fadeHops;
    };

    let minPre = Infinity;
    let quietestIdx = startMinEnv;
    for (let e = startMinEnv; e <= startMaxEnv; e++) {
      const pre = preWindowEnergy(e);
      if (pre < minPre) {
        minPre = pre;
        quietestIdx = e;
      }
    }

    // Prefer the end of a quiet valley (minimal [start-F, start] energy) immediately preceding a transient rise
    let bestStartEnv = quietestIdx;
    let bestStartScore = -Infinity;
    const transientThreshold = peakStartEnv * 0.22;

    for (let e = startMinEnv; e <= startMaxEnv - aheadHops; e++) {
      const pre = preWindowEnergy(e);
      let nextPeak = 0;
      for (let k = 0; k < aheadHops; k++) {
        if (env[e + k] > nextPeak) nextPeak = env[e + k];
      }
      if (nextPeak >= transientThreshold && env[e] <= transientThreshold * 0.85) {
        // High contrast between quiet [start-F, start] and upcoming tick impulse
        const score = nextPeak - pre * 3.5;
        if (score > bestStartScore) {
          bestStartScore = score;
          bestStartEnv = e;
        }
      }
    }

    const startSample = Math.max(F, bestStartEnv * hop);

    // 3. Normalized cross-correlation on a 1.5s envelope template starting at startSample
    const templateHops = Math.round((1.5 * sampleRate) / hop);
    const endMinEnv = Math.max(
      bestStartEnv + Math.round((2.0 * sampleRate) / hop),
      Math.floor((totalSamples - Math.round(6.0 * sampleRate)) / hop),
    );
    const endMaxEnv = Math.min(
      envLen - templateHops - 1,
      Math.floor((totalSamples - Math.round(2.0 * sampleRate)) / hop),
    );

    if (endMaxEnv <= endMinEnv || templateHops <= 0) {
      return rawBuffer;
    }

    let tmplMean = 0;
    for (let k = 0; k < templateHops; k++) {
      tmplMean += env[bestStartEnv + k];
    }
    tmplMean /= templateHops;

    let tmplNormSq = 0;
    const tmplCentered = new Float32Array(templateHops);
    for (let k = 0; k < templateHops; k++) {
      const d = env[bestStartEnv + k] - tmplMean;
      tmplCentered[k] = d;
      tmplNormSq += d * d;
    }
    if (tmplNormSq <= 1e-12) {
      return rawBuffer;
    }

    let bestEndEnv = endMinEnv;
    let bestCorr = -Infinity;

    for (let cand = endMinEnv; cand <= endMaxEnv; cand++) {
      let candSum = 0;
      for (let k = 0; k < templateHops; k++) {
        candSum += env[cand + k];
      }
      const candMean = candSum / templateHops;

      let dot = 0;
      let candNormSq = 0;
      for (let k = 0; k < templateHops; k++) {
        const dc = env[cand + k] - candMean;
        dot += tmplCentered[k] * dc;
        candNormSq += dc * dc;
      }

      if (candNormSq <= 1e-12) continue;
      const ncc = dot / Math.sqrt(tmplNormSq * candNormSq);
      if (ncc > bestCorr) {
        bestCorr = ncc;
        bestEndEnv = cand;
      }
    }

    // 4. Refine endSample at full sample resolution within ±5 ms for maximum waveform alignment
    const coarseEndSample = bestEndEnv * hop;
    const refineRadius = Math.round(sampleRate * 0.005);
    const lookAheadSamples = Math.round(sampleRate * 0.025);
    const cmpBefore = F;
    const cmpAfter = Math.min(lookAheadSamples, totalSamples - coarseEndSample - refineRadius - 1);
    const cmpLen = cmpBefore + Math.max(0, cmpAfter);

    let endSample = coarseEndSample;

    if (cmpLen > F && startSample - cmpBefore >= 0 && startSample + cmpAfter < totalSamples) {
      // Precompute mono reference snippet around startSample
      const refMono = new Float32Array(cmpLen);
      let refNormSq = 0;
      for (let i = 0; i < cmpLen; i++) {
        const sIdx = startSample - cmpBefore + i;
        let m = 0;
        for (let c = 0; c < numChannels; c++) {
          m += channels[c][sIdx];
        }
        m /= numChannels;
        refMono[i] = m;
        refNormSq += m * m;
      }

      const minOffset = Math.max(startSample + F * 2 - coarseEndSample, -refineRadius);
      const maxOffset = Math.min(totalSamples - 1 - Math.max(0, cmpAfter) - coarseEndSample, refineRadius);

      let bestSampleScore = -Infinity;
      for (let delta = minOffset; delta <= maxOffset; delta++) {
        const candEnd = coarseEndSample + delta;
        let dot = 0;
        let candNormSq = 0;
        for (let i = 0; i < cmpLen; i++) {
          const eIdx = candEnd - cmpBefore + i;
          let m = 0;
          for (let c = 0; c < numChannels; c++) {
            m += channels[c][eIdx];
          }
          m /= numChannels;
          dot += refMono[i] * m;
          candNormSq += m * m;
        }
        const denom = Math.sqrt((refNormSq + 1e-12) * (candNormSq + 1e-12));
        const score = dot / denom;
        if (score > bestSampleScore) {
          bestSampleScore = score;
          endSample = candEnd;
        }
      }
    }

    const L = endSample - startSample;
    if (L <= F * 2 || endSample > totalSamples) {
      return rawBuffer;
    }

    // 5 & 6. Copy [startSample, endSample) and apply 15 ms linear crossfade across final F samples
    const outBuffer = ctx.createBuffer(numChannels, L, sampleRate);
    for (let c = 0; c < numChannels; c++) {
      const raw = channels[c];
      const out = outBuffer.getChannelData(c);
      out.set(raw.subarray(startSample, endSample));
      for (let k = 0; k < F; k++) {
        const alpha = k / F;
        out[L - F + k] =
          (1 - alpha) * raw[endSample - F + k] + alpha * raw[startSample - F + k];
      }
    }

    return outBuffer;
  } catch {
    return rawBuffer;
  }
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
      const seamless = createSeamlessLoopBuffer(ctx, decoded);
      if (cachedStopwatchCtx === ctx) {
        cachedStopwatchBuffer = seamless;
      }
      return seamless;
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
  filter: BiquadFilterNode | null,
  gain: GainNode,
): void {
  try {
    source.onended = null;
    source.disconnect();
  } catch {
    // Source already disconnected
  }
  try {
    filter?.disconnect();
  } catch {
    // Filter already disconnected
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

    const now = ctx.currentTime;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;

    const lowpassFilter = ctx.createBiquadFilter();
    lowpassFilter.type = 'lowpass';
    lowpassFilter.frequency.setValueAtTime(STOPWATCH_LOWPASS_HZ, now);
    lowpassFilter.Q.setValueAtTime(0.7, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(STOPWATCH_VOLUME, now + STOPWATCH_FADE_SEC);

    source.connect(lowpassFilter);
    lowpassFilter.connect(gain);
    gain.connect(ctx.destination);

    activeStopwatchSource = source;
    activeStopwatchFilter = lowpassFilter;
    activeStopwatchGain = gain;

    source.onended = () => {
      if (activeStopwatchSource === source) {
        activeStopwatchSource = null;
        activeStopwatchFilter = null;
        activeStopwatchGain = null;
      }
      disconnectStopwatchNodes(source, lowpassFilter, gain);
    };

    source.start(now);
  } catch {
    activeStopwatchSource = null;
    activeStopwatchFilter = null;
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
  const filter = activeStopwatchFilter;
  const gain = activeStopwatchGain;
  activeStopwatchSource = null;
  activeStopwatchFilter = null;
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
      disconnectStopwatchNodes(source, filter, gain);
    }
  } catch {
    disconnectStopwatchNodes(source, filter, gain);
  }
}
