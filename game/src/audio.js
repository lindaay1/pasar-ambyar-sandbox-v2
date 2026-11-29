// audio.js — Bunyi sintetis WebAudio (tanpa file suara).
// "Duk" buah jatuh, "krek" bambu patah, "pling" gamelan kecil saat
// tantangan selesai. Diam total kalau pengguna menekan M (bisukan).
// Semua nada dibangkitkan dari osilator — tanpa file audio.

let audioCtx = null;
let muted = false;

export function ensureAudio() {
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      audioCtx = null;
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function setMuted(flag) { muted = flag; }
export function isMuted() { return muted; }

// Satu nada osilator dengan slide frekuensi + peluruhan gain.
function blip(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

// Desis noise yang dilembutkan lowpass (untuk duk/krek/gempa/angin).
function noiseBurst(dur, gain, lowpass) {
  if (muted) return;
  const ac = ensureAudio();
  if (!ac) return;
  const now = ac.currentTime;
  const len = Math.max(1, Math.floor(ac.sampleRate * dur));
  const buf = ac.createBuffer(1, len, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = lowpass;
  const amp = ac.createGain();
  amp.gain.value = gain;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start(now);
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
  const scale = [
    523, 659, 784,
    1047, 1319,
  ];
  scale.forEach((freq, i) => setTimeout(() => blip(freq, 0.35, 'sine', 0.14), i * 90));
}
