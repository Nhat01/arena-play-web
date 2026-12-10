let audioCtx: AudioContext | null = null;
let sfxMuted = false;

function getCtx(): AudioContext | null {
  if (sfxMuted || typeof window === 'undefined') return null;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    try {
      audioCtx = new Ctor();
    } catch {
      return null;
    }
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxMuted(muted: boolean) {
  sfxMuted = muted;
}

export function isSfxMuted(): boolean {
  return sfxMuted;
}

export function playTone(
  freq: number,
  durationMs = 70,
  type: OscillatorType = 'sine',
  gainPeak = 0.06,
  endFreq?: number,
) {
  const ctx = getCtx();
  if (!ctx) return;
  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + durationMs / 1000);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.01);
  } catch {
    // Ignore audio context errors in restricted browsers
  }
}

export function playTapSfx() {
  playTone(460, 48, 'triangle', 0.045, 560);
}

export function playMergeSfx(tier = 1) {
  const base = 320 + Math.min(10, tier) * 45;
  playTone(base, 85, 'sine', 0.055, base * 1.28);
}

export function playClearSfx(combo = 1) {
  const pitch = 440 + Math.min(6, combo) * 65;
  playTone(pitch, 95, 'triangle', 0.07, pitch * 1.35);
  window.setTimeout(() => playTone(pitch * 1.25, 110, 'sine', 0.055, pitch * 1.5), 55);
}

export function playWinSfx() {
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    window.setTimeout(() => playTone(n, 130, 'triangle', 0.06), idx * 75);
  });
}
