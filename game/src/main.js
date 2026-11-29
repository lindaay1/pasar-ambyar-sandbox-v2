// main.js — Pintu masuk Pasar Ambyar.
// Loop: langkah fisika (timestep tetap) → skor/tantangan → gambar.
// Menara dihitung dari butir tertinggi — makin tinggi makin besar skor.
// Juga: pratinjau seretan, deteksi buah jatuh dari ketinggian, tombol
// aksi, dan adegan ?shot= untuk screenshot (builder yang sama dengan
// tombol "Contoh" di dalam game).

import { createWorld, stepWorld, triggerQuake, triggerWind, PX_PER_METER } from './physics.js';
import { createState, updateState, showMessage, spawnConfetti } from './state.js';
import { createInput } from './input.js';
import { buildUI, refreshUI } from './ui.js';
import { drawScene } from './render.js';
import { sceneForShot, buildTower } from './shots.js';
import { ensureAudio, playImpact, playQuake, playWind, playWin, isMuted, setMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const app = document.getElementById('app');

const LOGICAL_W = 1280;
const LOGICAL_H = 720;
// Tanah di y=540: strip bawah (~180 px) untuk toolbar, supaya dasar
// menara & buah tidak pernah tertutup tombol.
const GROUND_Y = 540;

const world = createWorld(LOGICAL_W, LOGICAL_H, GROUND_Y);
const state = createState(world);

let challengesDone = 0;

function doQuake() {
  ensureAudio();
  triggerQuake(world, 1, 1.4);
  playQuake();
}

function doWind() {
  ensureAudio();
  triggerWind(world, Math.random() < 0.5 ? -1 : 1, 900, 2.2);
  playWind();
}

function clearWorld() {
  world.points.length = 0;
  world.sticks.length = 0;
  state.builtParts = 0;
  state.score = 0;
  state.bestHeight = 0;
  state.stableTime = 0;
  state.fruitsDropped = 0;
  state.quakesSurvived = 0;
  state.collapsed = false;
  state.balloonHeight = 0;
  state.fx.dust.length = 0;
  state.fx.confetti.length = 0;
  state.fx.bursts.length = 0;
  for (const challenge of state.challenges) challenge.done = false;
  challengesDone = 0;
  showMessage(state, 'Pasar dibersihkan — bangun lagi dari nol!');
}

const ui = buildUI(app, {
  onTool: (id) => { input.tool = id; ensureAudio(); },
  onQuake: doQuake,
  onWind: doWind,
  onDemo: () => {
    clearWorld();
    buildTower(world);
    state.builtParts += 21;
    showMessage(state, 'Contoh menara pasar — lanjutkan atau rombak sesukamu!');
  },
  onClear: clearWorld,
  onHelp: () => document.getElementById('help').classList.remove('hidden'),
  onMute: () => {
    setMuted(!isMuted());
    const b = document.getElementById('btn-mute');
    if (b) b.textContent = isMuted() ? '🔇' : '🔊';
  },
});

const input = createInput(canvas, world, state, {
  onSpawn: () => {},
  onErase: () => {},
  onTool: (id) => { input.tool = id; },
  onQuake: doQuake,
  onWind: doWind,
  onClear: clearWorld,
  onMute: () => {},
  onHelp: () => document.getElementById('help').classList.remove('hidden'),
});

// --- Adegan ?shot= (screenshot; memakai builder yang sama dengan "Contoh") ---
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
// Hitungan bagian untuk HUD (sesuai builder di shots.js, termasuk balon).
function partsForShot(name) {
  const counts = {
    tower: 22,
    cart: 10,
    collapse: 23,
    result: 33,
  };
  return counts[name] ?? 14;
}

if (shot) {
  document.getElementById('help').classList.add('hidden');
  const build = sceneForShot(shot);
  build(world);
  state.builtParts += partsForShot(shot);
  if (shot === 'result') {
    // Beri waktu fisika menata menara, lalu umumkan hasilnya.
    setTimeout(() => {
      const h = state.score.toFixed(1).replace('.', ',');
      showMessage(state, `Menara ${h} m berdiri kokoh! 🎉`, 4);
      spawnConfetti(state.fx, LOGICAL_W / 2, 190, 44);
    }, 1200);
  }
}

function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = LOGICAL_W * dpr;
  canvas.height = LOGICAL_H * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}
resize();
window.addEventListener('resize', resize);

// --- Buah jatuh dari ketinggian (tantangan "Jatuhkan 5 buah") ---
// Simpan y tertinggi tiap buah saat jatuh; kalau mendarat di tanah
// setelah jatuh > 3 m, hitung satu.
const fruitFallStart = new Map(); // id butir -> y tertinggi saat jatuh
function trackFruits() {
  for (const point of world.points) {
    if (point.tag !== 'fruit') continue;
    const prev = fruitFallStart.get(point.id);
    if (prev === undefined) {
      fruitFallStart.set(point.id, point.y);
      continue;
    }
    if (point.y < prev) fruitFallStart.set(point.id, point.y);
    const landed = point.y + point.radius >= world.groundY - 1;
    const fellFar = prev < world.groundY - 3 * PX_PER_METER;
    if (!landed || !fellFar) continue;
    if (world.groundY - prev > 3 * PX_PER_METER) {
      state.fruitsDropped++;
      fruitFallStart.set(point.id, point.y);
    }
  }
}

let last = performance.now();
let acc = 0;
const STEP = 1 / 60;

function frame(now) {
  requestAnimationFrame(frame);
  let dt = (now - last) / 1000;
  last = now;
  if (dt > 0.1) dt = 0.1;
  acc += dt;
  while (acc >= STEP) {
    stepWorld(world, STEP);
    acc -= STEP;
  }
  trackFruits();
  updateState(state, dt);

  // Bunyi tumbukan dari fisika.
  for (const impact of world.impacts) playImpact(impact.power, impact.kind);

  // Pling gamelan + confetti saat tantangan baru selesai.
  const finished = state.challenges.filter((c) => c.done).length;
  if (finished > challengesDone) {
    challengesDone = finished;
    playWin();
    spawnConfetti(state.fx, LOGICAL_W / 2, 170, 36);
  }

  // Gambar (dengan goyangan layar saat gempa).
  const shakeX = world.quakeTime > 0
    ? Math.sin(world.quakePhase * 40) * world.quake * 7
    : 0;
  ctx.clearRect(0, 0, LOGICAL_W, LOGICAL_H);
  const view = {
    w: LOGICAL_W,
    h: LOGICAL_H,
    groundY: GROUND_Y,
    shakeX,
  };
  drawScene(ctx, world, view, state.fx);
  drawPreview(ctx);
  refreshUI(ui, state, input);
}

// Pratinjau garis saat menyeret bambu/tali + sorot hapus/pindah.
function drawDragPreview(ctx) {
  const a = input.dragStart;
  const b = input.mouse;
  ctx.save();
  ctx.setLineDash([8, 6]);
  ctx.strokeStyle = input.tool === 'beam' ? 'rgba(127,174,76,0.9)' : 'rgba(201,176,131,0.9)';
  ctx.lineWidth = input.tool === 'beam' ? 6 : 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(a.x, a.y, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
  ctx.fill();
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  ctx.fillStyle = '#3d2c17';
  ctx.font = 'bold 15px system-ui, sans-serif';
  const label = `${(len / PX_PER_METER).toFixed(1)} m`;
  ctx.fillText(label, (a.x + b.x) / 2 + 10, (a.y + b.y) / 2 - 8);
  ctx.restore();
}

function drawHoverRings(ctx) {
  if (input.tool === 'erase' && input.eraseHover) {
    ctx.save();
    ctx.strokeStyle = 'rgba(212,61,42,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.eraseHover.x, input.eraseHover.y, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  if (input.grabbed) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(input.grabbed.x, input.grabbed.y, 18, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawPreview(ctx) {
  const dragging = input.dragStart && input.mouse.down
    && (input.tool === 'beam' || input.tool === 'rope');
  if (dragging) drawDragPreview(ctx);
  drawHoverRings(ctx);
}

requestAnimationFrame(frame);

// Pegangan debug untuk play-test (tidak memengaruhi permainan).
window.__pasar = { world, state, input };

// Status untuk screen reader & alat uji: tinggi menara saat ini.
const statusEl = document.getElementById('status');
setInterval(() => {
  if (statusEl) {
    statusEl.textContent = `Pasar Ambyar: menara ${state.score.toFixed(1)} meter, ${state.builtParts} bagian dipasang.`;
  }
}, 1000);
