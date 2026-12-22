// Tiny synthesized sound effects: no audio files, everything is oscillators
// and filtered noise made on the first click (browsers require a gesture).
let ctx = null;
let enabled = true;

export function setSound(on) { enabled = on; }
export function soundOn() { return enabled; }

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type = 'sine', gain = 0.12, delay = 0, slideTo = null) {
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function clunk(delay = 0) {
  // A short burst of lowpassed noise reads as metal on wood.
  if (!enabled) return;
  const ac = ensure();
  if (!ac) return;
  const t0 = ac.currentTime + delay;
  const len = Math.floor(ac.sampleRate * 0.14);
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const g = ac.createGain();
  g.gain.value = 0.5;
  src.connect(filter).connect(g).connect(ac.destination);
  src.start(t0);
  tone(96, 0.22, 'triangle', 0.22, delay, 58);
}

export const sfx = {
  click() { tone(660, 0.06, 'triangle', 0.06); },
  examine() { tone(440, 0.09, 'sine', 0.07); tone(554, 0.12, 'sine', 0.06, 0.07); },
  pickup() { tone(784, 0.1, 'triangle', 0.1); tone(1047, 0.16, 'triangle', 0.1, 0.08); },
  denied() { tone(196, 0.18, 'square', 0.05); tone(185, 0.22, 'square', 0.05, 0.13); },
  keyBeep(n) { tone(520 + n * 46, 0.09, 'sine', 0.09); },
  dialTick() { tone(1180, 0.045, 'square', 0.035); clunk(0.01); },
  unlock() { clunk(); tone(880, 0.14, 'triangle', 0.11, 0.1); tone(1319, 0.24, 'triangle', 0.11, 0.2); },
  creak() { tone(140, 0.7, 'sawtooth', 0.035, 0, 210); tone(97, 0.8, 'triangle', 0.08, 0.05, 130); },
  win() {
    [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.5, 'triangle', 0.12, i * 0.13));
    clunk(0);
  },
};
