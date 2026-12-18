// audio.js — procedural village sounds, no audio files: pentatonic
// plucks like a small gamelan, a hand-drum thump for damage, soft rain
// noise for the golden trick. Everything is synthesized on the fly.

let ctx = null;
let muted = false;

// Pelog-flavoured ladder the plucks climb.
const SCALE = [262, 294, 330, 392, 440, 523, 587, 659, 784];

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}
export const isMuted = () => muted;

// One plucked string: fundamental plus a quiet octave, fast decay.
function pluck(freq, when, gain = 0.16, length = 0.5) {
  const t = ctx.currentTime + when;
  for (const [mult, level] of [[1, 1], [2, 0.35], [3.01, 0.12]]) {
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq * mult;
    amp.gain.setValueAtTime(gain * level, t);
    amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }
}

// A low hand-drum: pitch drops as it rings.
function drum(when, gain = 0.3) {
  const t = ctx.currentTime + when;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(55, t + 0.22);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.35);
}

// Filtered noise, for rain and for a card sliding over the mat.
function wash(when, length, freq, gain = 0.08) {
  const t = ctx.currentTime + when;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.05);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  src.connect(filter).connect(amp).connect(ctx.destination);
  src.start(t);
}

export const sound = {
  unlock() { if (!muted) ensure(); },
  pick() { if (!muted && ensure()) pluck(SCALE[4], 0, 0.07, 0.25); },
  play(value) {
    if (muted || !ensure()) return;
    wash(0, 0.18, 1800, 0.05);
    pluck(SCALE[Math.min(SCALE.length - 1, value - 1)], 0.03, 0.15, 0.6);
  },
  foePlay(value) {
    if (muted || !ensure()) return;
    wash(0, 0.18, 1200, 0.05);
    pluck(SCALE[Math.min(SCALE.length - 1, value - 1)] / 2, 0.03, 0.14, 0.6);
  },
  clash(big) {
    if (muted || !ensure()) return;
    drum(0, big ? 0.4 : 0.26);
    if (big) drum(0.14, 0.3);
  },
  heal() {
    if (muted || !ensure()) return;
    wash(0, 0.7, 3200, 0.06);
    pluck(SCALE[5], 0.05, 0.1, 0.7);
    pluck(SCALE[7], 0.18, 0.1, 0.8);
  },
  season() { if (!muted && ensure()) { pluck(SCALE[0], 0, 0.1, 0.8); pluck(SCALE[3], 0.12, 0.1, 0.8); } },
  win() {
    if (muted || !ensure()) return;
    [0, 2, 4, 5, 7, 8].forEach((step, i) => pluck(SCALE[step], i * 0.13, 0.16, 0.9));
    drum(0, 0.25); drum(0.4, 0.25); drum(0.78, 0.35);
  },
  lose() {
    if (muted || !ensure()) return;
    [4, 3, 2, 0].forEach((step, i) => pluck(SCALE[step] / 2, i * 0.2, 0.15, 0.9));
    drum(0.7, 0.3);
  },
};
