// Zero-dependency Web Audio API synthesized arcade SFX engine
let audioCtx: AudioContext | null = null;

export function unlockAudioContext(): void {
  if (typeof window === 'undefined') return;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
}

function getCtx(): AudioContext | null {
  unlockAudioContext();
  return audioCtx;
}

export type SfxType =
  | 'pop'
  | 'correct'
  | 'wrong'
  | 'flip'
  | 'laser'
  | 'slash'
  | 'bomb'
  | 'hit'
  | 'coin'
  | 'shield'
  | 'fog'
  | 'countdown'
  | 'start'
  | 'levelup'
  | 'chest';

export function playSfx(type: SfxType, enabled = true): void {
  if (!enabled) return;
  const ctx = getCtx();
  if (!ctx) return;

  const now = ctx.currentTime;

  const tone = (
    freq: number,
    endFreq: number,
    duration: number,
    wave: OscillatorType = 'sine',
    gainVal = 0.12,
    delay = 0
  ) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now + delay);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + delay + duration);
    }
    gain.gain.setValueAtTime(gainVal, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now + delay);
    osc.stop(now + delay + duration);
  };

  const noiseBurst = (duration: number, gainVal = 0.08, delay = 0) => {
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(gainVal, now + delay);
    gain.gain.exponentialRampToValueAtTime(0.001, now + delay + duration);
    noise.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now + delay);
  };

  switch (type) {
    case 'pop':
      tone(420, 680, 0.055, 'sine', 0.08, 0);
      break;
    case 'correct':
      tone(523.25, 659.25, 0.11, 'triangle', 0.12, 0);
      tone(659.25, 880, 0.16, 'triangle', 0.13, 0.075);
      break;
    case 'wrong':
      tone(210, 130, 0.18, 'sawtooth', 0.09, 0);
      tone(150, 95, 0.2, 'square', 0.06, 0.09);
      break;
    case 'flip':
      tone(380, 560, 0.065, 'sine', 0.06, 0);
      break;
    case 'laser':
      tone(1150, 210, 0.17, 'sawtooth', 0.09, 0);
      tone(760, 140, 0.14, 'triangle', 0.07, 0.03);
      break;
    case 'slash':
      noiseBurst(0.09, 0.11, 0);
      tone(620, 180, 0.14, 'sawtooth', 0.1, 0.02);
      break;
    case 'bomb':
      noiseBurst(0.42, 0.18, 0);
      tone(160, 32, 0.45, 'sawtooth', 0.16, 0);
      tone(88, 26, 0.38, 'square', 0.12, 0.06);
      break;
    case 'hit':
      noiseBurst(0.08, 0.09, 0);
      tone(240, 85, 0.16, 'square', 0.11, 0);
      break;
    case 'coin':
      tone(987.77, 987.77, 0.07, 'sine', 0.11, 0);
      tone(1318.51, 1318.51, 0.22, 'sine', 0.12, 0.07);
      break;
    case 'shield':
      tone(330, 660, 0.2, 'sine', 0.11, 0);
      tone(495, 990, 0.22, 'triangle', 0.09, 0.06);
      break;
    case 'fog':
      noiseBurst(0.28, 0.07, 0);
      tone(260, 160, 0.28, 'sine', 0.07, 0);
      break;
    case 'countdown':
      tone(440, 440, 0.09, 'triangle', 0.1, 0);
      break;
    case 'start':
      tone(587.33, 587.33, 0.09, 'triangle', 0.12, 0);
      tone(880, 880, 0.24, 'triangle', 0.14, 0.09);
      break;
    case 'levelup':
      tone(523.25, 523.25, 0.09, 'triangle', 0.12, 0);
      tone(659.25, 659.25, 0.09, 'triangle', 0.12, 0.09);
      tone(783.99, 783.99, 0.09, 'triangle', 0.12, 0.18);
      tone(1046.5, 1046.5, 0.28, 'triangle', 0.15, 0.27);
      break;
    case 'chest':
      tone(440, 554.37, 0.11, 'triangle', 0.1, 0);
      tone(554.37, 659.25, 0.11, 'triangle', 0.1, 0.1);
      tone(659.25, 880, 0.2, 'triangle', 0.13, 0.2);
      tone(880, 1174.66, 0.35, 'sine', 0.14, 0.34);
      break;
  }
}
