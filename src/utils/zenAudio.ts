// Pure Web Audio Japanese Hirajōshi pentatonic acoustic synthesizer.
// Lazy-initialized only after explicit user opt-in; zero network assets.

const HIRAJOSHI_HZ = [
  293.66, // D4
  329.63, // E4
  349.23, // F4
  440.0,  // A4
  466.16, // Bb4
  587.33, // D5
  659.25, // E5
  698.46, // F5
  880.0,  // A5
];

export function getHirajoshiFrequency(normalizedX: number): number {
  const clamped = Math.max(0, Math.min(1, normalizedX));
  const idx = Math.min(
    HIRAJOSHI_HZ.length - 1,
    Math.floor(clamped * HIRAJOSHI_HZ.length),
  );
  return HIRAJOSHI_HZ[idx];
}

let sharedCtx: AudioContext | null = null;
let lastDropAt = 0;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!sharedCtx) {
    sharedCtx = new Ctor();
  }
  if (sharedCtx.state === 'suspended') {
    void sharedCtx.resume();
  }
  return sharedCtx;
}

export function playWaterDrop(normalizedX: number, enabled: boolean): void {
  if (!enabled) return;
  const nowMs = performance.now();
  if (nowMs - lastDropAt < 95) return;
  lastDropAt = nowMs;

  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const freq = getHirajoshiFrequency(normalizedX);

  const osc = ctx.createOscillator();
  const overtone = ctx.createOscillator();
  const gain = ctx.createGain();
  const overtoneGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq * 1.015, now);
  osc.frequency.exponentialRampToValueAtTime(freq, now + 0.045);

  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.065, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.58);

  overtoneGain.gain.setValueAtTime(0.0001, now);
  overtoneGain.gain.exponentialRampToValueAtTime(0.016, now + 0.01);
  overtoneGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);

  osc.connect(gain);
  overtone.connect(overtoneGain);
  gain.connect(ctx.destination);
  overtoneGain.connect(ctx.destination);

  osc.start(now);
  overtone.start(now);
  osc.stop(now + 0.62);
  overtone.stop(now + 0.28);
}

export function playEnsoBell(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const partials = [
    { freq: 293.66, amp: 0.065, dur: 2.1 },
    { freq: 295.1, amp: 0.032, dur: 1.95 },
    { freq: 587.33, amp: 0.022, dur: 1.4 },
    { freq: 880.0, amp: 0.012, dur: 0.9 },
  ];

  for (const p of partials) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(p.freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(p.amp, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + p.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + p.dur + 0.05);
  }
}

export function playHankoStamp(enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(58, now + 0.09);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.09, now + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.15);
}

/**
 * Synthesized cyberpunk sub-bass drop + cascading digital green pulse for Matrix breach.
 */
export function playMatrixBreach(entering: boolean, enabled: boolean): void {
  if (!enabled) return;
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;

  // Deep sub-bass drop
  const bass = ctx.createOscillator();
  const bassGain = ctx.createGain();
  bass.type = 'sawtooth';
  bass.frequency.setValueAtTime(entering ? 140 : 65, now);
  bass.frequency.exponentialRampToValueAtTime(entering ? 36 : 160, now + 0.65);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(entering ? 900 : 500, now);
  filter.frequency.exponentialRampToValueAtTime(140, now + 0.7);

  bassGain.gain.setValueAtTime(0.0001, now);
  bassGain.gain.exponentialRampToValueAtTime(0.11, now + 0.04);
  bassGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.85);

  bass.connect(filter);
  filter.connect(bassGain);
  bassGain.connect(ctx.destination);
  bass.start(now);
  bass.stop(now + 0.9);

  // Rapid digital arpeggio pings
  const freqs = entering
    ? [220, 330, 440, 659.25, 880, 1174.66, 1760]
    : [1318.5, 880, 587.33, 440, 293.66];
  freqs.forEach((freq, idx) => {
    const start = now + idx * 0.055;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, start);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(0.032, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + 0.16);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + 0.18);
  });
}
