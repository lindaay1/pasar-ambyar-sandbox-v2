// state.js — Skor, tantangan, dan efek Pasar Ambyar.
// Skor = tinggi menara tertinggi dalam meter (40 px = 1 m) — plus status
// "Kokoh N dtk" kalau puncak menara nyaris diam. Tantangan memberi target
// di luar main bebas: bangun tinggi, tahan gempa, jatuhkan buah.

import { PX_PER_METER, highestPointY } from './physics.js';

export function createState(world) {
  const challenges = [
    { id: 'tower3', text: 'Bangun menara 3 m', done: false,
      check: (s) => s.score >= 3 },
    { id: 'tower5', text: 'Bangun menara 5 m', done: false,
      check: (s) => s.score >= 5 },
    { id: 'quake', text: 'Tahan gempa 1x', done: false,
      check: (s) => s.quakesSurvived >= 1 },
    { id: 'fruit5', text: 'Jatuhkan 5 buah dari menara', done: false,
      check: (s) => s.fruitsDropped >= 5 },
    { id: 'stable', text: 'Menara berdiri kokoh 5 detik', done: false,
      check: (s) => s.stableTime >= 5 },
  ];
  return {
    world,
    score: 0, // tinggi terbaik (meter, 1 desimal)
    bestHeight: 0, // px di atas tanah
    stableTime: 0, // detik puncak nyaris diam
    stableBonus: 0,
    standing: false, // menara sedang kokoh?
    builtParts: 0, // bagian yang dipasang pemain
    fruitsDropped: 0, // buah jatuh dari ketinggian
    quakesSurvived: 0, // gempa yang dilewati menara tetap berdiri
    quakeRunning: false,
    quakePeak: 0, // tinggi menara saat gempa mulai
    collapsed: false, // menara sempat runtuh total
    message: '', // banner tengah layar
    messageTime: 0,
    challenges,
    fx: { dust: [], windLines: [], windDir: 0 },
  };
}

export function showMessage(state, text, seconds = 2.5) {
  state.message = text;
  state.messageTime = seconds;
}

// Tinggi menara sekarang dalam meter (0 kalau dunia kosong).
function towerHeightM(state) {
  const world = state.world;
  const top = highestPointY(world);
  const px = Number.isFinite(top) ? world.groundY - top : 0;
  return Math.max(0, px / PX_PER_METER);
}

// Cari butir teratas (yang menentukan skor) untuk mengukur geraknya.
function topmostPoint(world) {
  const top = highestPointY(world);
  for (const point of world.points) {
    if (point.invMass !== 0 && point.y === top) return point;
  }
  return null;
}

function trackHeightAndStability(state, dt, heightM) {
  if (heightM > state.score) {
    state.score = Math.round(heightM * 10) / 10;
    state.bestHeight = heightM * PX_PER_METER;
  }
  const tip = topmostPoint(state.world);
  const speed = tip
    ? Math.hypot(tip.x - tip.px, tip.y - tip.py) / Math.max(dt, 0.001)
    : 999;
  // Puncak diam (gerak < 90 px/detik) + tinggi >= 2 m = kokoh.
  const steady = heightM >= 2 && speed < 90;
  if (steady) {
    state.stableTime += dt;
    state.standing = true;
  } else {
    state.stableTime = Math.max(0, state.stableTime - dt * 2);
    state.standing = false;
  }
}

function trackQuake(state, heightM) {
  const world = state.world;
  if (world.quakeTime > 0 && !state.quakeRunning) {
    state.quakeRunning = true;
    state.quakePeak = heightM;
  }
  if (world.quakeTime <= 0 && state.quakeRunning) {
    state.quakeRunning = false;
    if (state.quakePeak >= 2 && heightM >= state.quakePeak * 0.7) {
      state.quakesSurvived++;
      showMessage(state, 'Menara tahan gempa! Kokoh tenan! 💪');
    } else if (state.quakePeak >= 2) {
      state.collapsed = true;
      showMessage(state, 'Ambyar! Menara runtuh… bangun lagi, yuk!');
    }
  }
}

function trackChallenges(state) {
  for (const challenge of state.challenges) {
    if (challenge.done) continue;
    if (!challenge.check(state)) continue;
    challenge.done = true;
    showMessage(state, `Tantangan selesai: ${challenge.text} ✓`);
  }
}

function updateFx(state, dt) {
  const world = state.world;
  // Debu dari tumbukan keras.
  for (const impact of world.impacts) {
    if (impact.power < 0.35) continue;
    const count = Math.round(impact.power * 6);
    for (let i = 0; i < count; i++) {
      state.fx.dust.push({
        life: 1,
        size: 3 + Math.random() * 5,
        x: impact.x + (Math.random() - 0.5) * 26,
        y: impact.y - Math.random() * 6,
      });
    }
  }
  for (const mote of state.fx.dust) {
    mote.life -= dt * 1.6;
    mote.y -= dt * 12;
  }
  state.fx.dust = state.fx.dust.filter((mote) => mote.life > 0);

  // Garis angin kalau sedang berangin.
  state.fx.windDir = world.windTime > 0 ? Math.sign(world.wind) : 0;
  if (state.fx.windDir !== 0) {
    if (state.fx.windLines.length < 14 && Math.random() < 0.4) {
      state.fx.windLines.push({
        y: 60 + Math.random() * (world.groundY - 140),
        x: Math.random() * world.width,
      });
    }
  } else {
    state.fx.windLines.length = 0;
  }
  for (const line of state.fx.windLines) {
    line.x += state.fx.windDir * 700 * dt;
  }
  state.fx.windLines = state.fx.windLines.filter(
    (line) => line.x > -60 && line.x < world.width + 60);
}

export function updateState(state, dt) {
  if (state.messageTime > 0) state.messageTime -= dt;
  const heightM = towerHeightM(state);
  trackHeightAndStability(state, dt, heightM);
  trackQuake(state, heightM);
  trackChallenges(state);
  updateFx(state, dt);
}

// Buah mendarat setelah jatuh dari ketinggian (dipanggil main.js).
export function noteFruitLanded(state, fruitPoint, fallDistancePx) {
  if (fallDistancePx > 3 * PX_PER_METER) {
    state.fruitsDropped++;
  }
}
