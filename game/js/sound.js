// sound.js — all sound is synthesized with WebAudio. No audio files, no network.
let audioCtx = null;
let muted = false;

function ctx() {
  if (!audioCtx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AC();
    } catch (e) {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  return audioCtx;
}

function tone(freq, dur, type, vol, when = 0, slideTo = null) {
  const ac = ctx();
  if (!ac || muted) return;
  try {
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  } catch (e) { /* sound is decoration; never break the game */ }
}

function noise(dur, vol, when = 0, lowpass = 1200) {
  const ac = ctx();
  if (!ac || muted) return;
  try {
    const t0 = ac.currentTime + when;
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start(t0);
  } catch (e) { /* ignore */ }
}

export const sound = {
  unlock() { ctx(); },
  click() { tone(660, 0.07, 'triangle', 0.12); },
  step() { noise(0.05, 0.05, 0, 500); },
  pick() { tone(520, 0.09, 'sine', 0.14); tone(780, 0.1, 'sine', 0.1, 0.06); },
  pour() { noise(0.45, 0.12, 0, 900); tone(300, 0.4, 'sine', 0.05, 0, 180); },
  unlockChest() { tone(392, 0.1, 'square', 0.08); tone(523, 0.12, 'square', 0.08, 0.1); },
  radioStatic() { noise(0.7, 0.1, 0, 2400); },
  wrong() { tone(220, 0.22, 'sawtooth', 0.09, 0, 140); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.5, 'triangle', 0.14, i * 0.13));
    tone(1319, 0.9, 'sine', 0.1, 0.55);
  },
  lose() {
    tone(330, 0.7, 'sine', 0.12, 0, 220);
    tone(220, 1.1, 'sine', 0.12, 0.5, 110);
    noise(1.2, 0.08, 0.2, 600);
  },
};

export function setMuted(value) { muted = !!value; }
