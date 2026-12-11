// CRUMB & CROWN — original synthesised WebAudio only. No samples, no
// commercial music, never blocks load: the context is created lazily on the
// first user gesture and every voice is a short oscillator envelope.
const VOICES = {
  flipper: { freq: 220, dur: 0.07, type: 'square', vol: 0.12 },
  bumper:  { freq: 520, dur: 0.12, type: 'sine',   vol: 0.20 },
  ramp:    { freq: 660, dur: 0.18, type: 'triangle', vol: 0.18 },
  lane:    { freq: 440, dur: 0.10, type: 'triangle', vol: 0.15 },
  serve:   { freq: 880, dur: 0.30, type: 'sine',   vol: 0.22 },
  burn:    { freq: 110, dur: 0.40, type: 'sawtooth', vol: 0.18 },
  jackpot: { freq: 1046, dur: 0.45, type: 'sine',  vol: 0.25 },
  save:    { freq: 740, dur: 0.20, type: 'sine',   vol: 0.18 },
  tilt:    { freq: 90,  dur: 0.50, type: 'sawtooth', vol: 0.22 },
  special: { freq: 988, dur: 0.25, type: 'triangle', vol: 0.18 },
  lock:    { freq: 587, dur: 0.15, type: 'square', vol: 0.15 },
  skill:   { freq: 784, dur: 0.22, type: 'sine',   vol: 0.20 },
};

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (ctx || muted) return;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) { muted = true; return; }
    ctx = new AC();
  } catch { muted = true; }
}

export function playVoice(name) {
  if (!ctx || muted) return;
  const v = VOICES[name];
  if (!v) return;
  try {
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = v.type;
    osc.frequency.value = v.freq;
    const t = ctx.currentTime;
    gain.gain.setValueAtTime(v.vol, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + v.dur);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + v.dur + 0.02);
  } catch { /* audio must never break the game */ }
}

export function playArpeggio(freqs, dur = 0.12) {
  if (!ctx || muted) return;
  try {
    freqs.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      const t = ctx.currentTime + i * dur;
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    });
  } catch { /* audio must never break the game */ }
}
