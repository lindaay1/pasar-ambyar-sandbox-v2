// audio.js — Bunyi sintetis WebAudio (tanpa file suara).
// "Duk" buah jatuh, "krek" bambu patah, "pling" gamelan kecil saat
// tantangan selesai. Diam total kalau pengguna menekan M (bisukan).

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }

// Satu nada osilator dengan slide frekuensi + peluruhan gain.
function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const o = ac.createOscillator();
  const g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g).connect(ac.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

// Desis noise yang dilembutkan lowpass (untuk duk/krek/gempa/angin).
function noiseBurst(dur, gain, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const t = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const f = ac.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = lowpass;
  const g = ac.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(ac.destination);
  src.start(t);
}

// Bunyi per peristiwa fisika (dipanggil main.js saat impacts muncul).
export function playImpact(power, kind) {
  if (kind === 'snap') {
    noiseBurst(0.12, 0.25, 1800); // krek! bambu patah
    blip(220, 0.1, 'square', 0.08, 90);
  } else if (power > 0.7) {
    noiseBurst(0.16, 0.3, 500); // DUK keras
    blip(90, 0.18, 'sine', 0.22, 45);
  } else if (power > 0.35) {
    noiseBurst(0.09, 0.16, 700); // duk pelan
  }
}

export function playPlace() { blip(520, 0.07, 'triangle', 0.12, 660); }
export function playPickup() { blip(330, 0.08, 'triangle', 0.1, 440); }

export function playQuake() {
  noiseBurst(0.7, 0.22, 300);
  blip(55, 0.7, 'sine', 0.18, 38);
}

export function playWind() { noiseBurst(0.9, 0.12, 1200); }

// Pling gamelan kecil: 5 nada naik.
export function playWin() {
  const notes = [523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => setTimeout(() => blip(f, 0.35, 'sine', 0.14), i * 90));
}
