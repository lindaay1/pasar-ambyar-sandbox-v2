// state.js — Skor, tantangan, dan efek Pasar Ambyar.
// Skor = tinggi menara tertinggi dalam meter (40 px = 1 m) — plus status
// "Kokoh N dtk" kalau puncak menara nyaris diam. Tantangan memberi target
// di luar main bebas: bangun tinggi, tahan gempa, jatuhkan buah, terbangkan
// balon. Efek: debu tumbukan, garis angin, confetti kemenangan, dan
// ledakan daun saat menara runtuh.

import { PX_PER_METER, highestPointY } from './physics.js';

// Warna confetti pasar: merah, kuning, hijau, ungu, oranye, biru.
const CONFETTI_COLORS = ['#d43d2a', '#c9a227', '#2e7d32', '#6b2d5b', '#ff8c42', '#4fc3f7'];

// Semburan kertas warna-warni dari satu titik (saat tantangan selesai).
export function spawnConfetti(fx, x, y, count = 36) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 120 + Math.random() * 260;
    fx.confetti.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 140,
      size: 4 + Math.random() * 5,
      rot: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 12,
      color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
      life: 1,
    });
  }
}

// Semburan titik-titik warna tertentu (daun/debu saat runtuh).
export function spawnBurst(fx, x, y, color, count = 22) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 60 + Math.random() * 200;
    fx.bursts.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 60,
      size: 2 + Math.random() * 4,
      color,
      life: 1,
    });
  }
}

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
    { id: 'balloon', text: 'Terbangkan balon 3 m', done: false,
      check: (s) => s.balloonHeight >= 3 },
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
    balloonHeight: 0, // tinggi balon tertinggi (meter)
    message: '', // banner tengah layar
    messageTime: 0,
    challenges,
    fx: { dust: [], windLines: [], windDir: 0, confetti: [], bursts: [] },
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

// Tinggi balon tertinggi dalam meter (0 kalau belum ada balon).
function balloonHeightM(state) {
  const world = state.world;
  let best = 0;
  for (const point of world.points) {
    if (point.tag !== 'balloon') continue;
    best = Math.max(best, (world.groundY - point.y) / PX_PER_METER);
  }
  return best;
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
  // Balon: simpan ketinggian terbaiknya.
  const bh = balloonHeightM(state);
  if (bh > state.balloonHeight) state.balloonHeight = Math.round(bh * 10) / 10;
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
      spawnConfetti(state.fx, world.width / 2, world.groundY - state.quakePeak * PX_PER_METER, 30);
    } else if (state.quakePeak >= 2) {
      state.collapsed = true;
      showMessage(state, 'Ambyar! Menara runtuh… bangun lagi, yuk!');
      // Ledakan daun + debu di tempat menara dulu berdiri.
      const burstY = world.groundY - state.quakePeak * PX_PER_METER;
      spawnBurst(state.fx, world.width / 2, burstY, '#7fae4c', 26);
      spawnBurst(state.fx, world.width / 2, burstY, '#c9a227', 18);
    }
  }
}

function trackChallenges(state) {
  for (const challenge of state.challenges) {
    if (challenge.done) continue;
    if (!challenge.check(state)) continue;
    challenge.done = true;
    showMessage(state, `Tantangan selesai: ${challenge.text} ✓`);
    spawnConfetti(state.fx, state.world.width / 2, 190, 40);
  }
}

function updateFx(state, dt) {
  const world = state.world;
  // Debu dari tumbukan keras (patah bambu = serpihan kayu cokelat).
  for (const impact of world.impacts) {
    if (impact.power < 0.35) continue;
    const count = Math.round(impact.power * 6);
    const color = impact.kind === 'snap' ? '#a9804f' : '#d8c49a';
    for (let i = 0; i < count; i++) {
      state.fx.dust.push({
        life: 1,
        size: 3 + Math.random() * 5,
        color,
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

  // Confetti: jatuh pelan sambil berputar & bergoyang.
  for (const piece of state.fx.confetti) {
    piece.life -= dt * 0.45;
    piece.vy += 260 * dt;
    piece.vx *= 0.985;
    piece.x += piece.vx * dt + Math.sin(piece.life * 14) * 22 * dt;
    piece.y += piece.vy * dt;
    piece.rot += piece.vr * dt;
  }
  state.fx.confetti = state.fx.confetti.filter((piece) => piece.life > 0 && piece.y < world.groundY + 30);

  // Ledakan daun/debu: menyebar lalu memudar.
  for (const bit of state.fx.bursts) {
    bit.life -= dt * 1.1;
    bit.vy += 320 * dt;
    bit.x += bit.vx * dt;
    bit.y += bit.vy * dt;
  }
  state.fx.bursts = state.fx.bursts.filter((bit) => bit.life > 0);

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
