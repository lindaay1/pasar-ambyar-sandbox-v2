// physics.js — Mesin fisika verlet Pasar Ambyar, ditulis dari nol.
// Dunia berisi butir (partikel) dan pengikat (stick). Tiap langkah:
// gerakkan butir (verlet + gravitasi + angin + gempa), lalu rilekskan
// pengikat dan selesaikan tumbukan beberapa kali sampai stabil.
// Satuan: piksel; 40 piksel = 1 meter.

export const PX_PER_METER = 40; // skala dunia -> meter (untuk skor)
export const GRAVITY = 1500; // px/detik^2: buah jatuh terasa berat ("duk")

// Satu butir dunia. px/py = posisi langkah sebelumnya (untuk verlet).
// invMass 0 = dipatok (tidak bergerak). radius > 0 = lingkaran (buah/tong).
export function makePoint(x, y, opts = {}) {
  const p = {
    x, y, px: x, py: y,
    invMass: opts.pinned ? 0 : (opts.invMass ?? 1),
    radius: opts.radius ?? 0,
    tag: opts.tag ?? 'beam',
    color: opts.color ?? '#8a6b3d',
    id: opts.id ?? 0,
    friction: opts.friction ?? 0.2,
    sleeping: false,
  };
  return p;
}

// Satu pengikat antara dua butir. breakAt 0 = tak terpatahkan;
// 1.45 = patah kalau melar 45% (bambu ambyar saat gempa).
export function makeStick(a, b, opts = {}) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    a, b,
    rest: Math.hypot(dx, dy),
    stiffness: opts.stiffness ?? 1,
    breakAt: opts.breakAt ?? 0,
    broken: false,
    kind: opts.kind ?? 'bamboo',
    width: opts.width ?? 5,
  };
}

export function createWorld(width, height, groundY) {
  return {
    width, height, groundY,
    points: [],
    sticks: [],
    wind: 0, // percepatan angin sekarang (px/detik^2), meluruh sendiri
    windTime: 0,
    quake: 0, // kekuatan gempa sekarang, 0..1
    quakeTime: 0,
    quakePhase: 0,
    time: 0,
    impacts: [], // tumbukan keras frame ini: {x, y, power, kind}
  };
}

export function addPoint(world, p) { world.points.push(p); return p; }
export function addStick(world, s) { world.sticks.push(s); return s; }

// Guncang tanah selama `seconds` detik, kekuatan 0..1.
export function triggerQuake(world, strength = 1, seconds = 1.4) {
  world.quake = Math.max(world.quake, strength);
  world.quakeTime = Math.max(world.quakeTime, seconds);
}

// Tiup semua butir ke arah `dir` (-1 kiri, +1 kanan).
export function triggerWind(world, dir = 1, strength = 900, seconds = 2.2) {
  world.wind = dir * strength;
  world.windTime = seconds;
}

// Integrasi verlet satu sub-langkah: kecepatan tersirat dari selisih
// posisi sekarang vs sebelumnya, diredam 0.5% biar tidak bergetar liar.
function advancePoints(world, dt) {
  const sideways = world.quake > 0
    ? Math.sin(world.quakePhase * 34) * world.quake * 2600
    : 0;
  for (const p of world.points) {
    if (p.invMass === 0) continue;
    const vx = (p.x - p.px) * 0.995;
    const vy = (p.y - p.py) * 0.995;
    p.px = p.x;
    p.py = p.y;
    const ax = world.wind * p.invMass * 0.35 + sideways * p.invMass;
    p.x += vx + ax * dt * dt;
    p.y += vy + GRAVITY * dt * dt;
  }
}

// Tarik tiap pengikat kembali ke panjang istirahatnya; yang melar
// melewati batas patahnya putus (dengan efek 'snap').
function relaxLinks(world) {
  for (const s of world.sticks) {
    if (s.broken) continue;
    const dx = s.b.x - s.a.x;
    const dy = s.b.y - s.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    if (s.breakAt > 0 && dist > s.rest * s.breakAt) {
      s.broken = true;
      world.impacts.push({
        x: (s.a.x + s.b.x) / 2,
        y: (s.a.y + s.b.y) / 2,
        power: 1, kind: 'snap',
      });
      continue;
    }
    const wA = s.a.invMass;
    const wB = s.b.invMass;
    const wSum = wA + wB;
    if (wSum === 0) continue;
    const k = s.stiffness * 0.5;
    const adjust = (dist - s.rest) / dist;
    const ox = dx * adjust * k;
    const oy = dy * adjust * k;
    s.a.x += ox * (wA / wSum);
    s.a.y += oy * (wA / wSum);
    s.b.x -= ox * (wB / wSum);
    s.b.y -= oy * (wB / wSum);
  }
}

// Lingkaran saling dorong sampai tidak tumpang tindih. Butir struktur
// (bambu/peti/tali) diberi radius kecil 4 px supaya bisa saling menopang.
function separateBodies(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i];
    const ra = a.radius > 0 ? a.radius : 4;
    for (let j = i + 1; j < pts.length; j++) {
      const b = pts[j];
      const rb = b.radius > 0 ? b.radius : 4;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const min = ra + rb;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const overlap = (min - d) / d;
      const wA = a.invMass;
      const wB = b.invMass;
      const wSum = wA + wB;
      if (wSum === 0) continue;
      const ox = dx * overlap * 0.5;
      const oy = dy * overlap * 0.5;
      a.x -= ox * (wA / wSum) * 2;
      a.y -= oy * (wA / wSum) * 2;
      b.x += ox * (wB / wSum) * 2;
      b.y += oy * (wB / wSum) * 2;
    }
  }
}

// Buah/tong (lingkaran) harus bertumpu pada ruas bambu/peti (segmen),
// bukan cuma pada ujungnya — kalau tidak, buah jatuh menembus bambu.
function restOnBeams(world) {
  for (const p of world.points) {
    if (p.radius <= 0) continue;
    for (const s of world.sticks) {
      if (s.broken) continue;
      const ax = s.a.x, ay = s.a.y;
      const bx = s.b.x, by = s.b.y;
      const dx = bx - ax, dy = by - ay;
      const len2 = dx * dx + dy * dy;
      if (len2 === 0) continue;
      let t = ((p.x - ax) * dx + (p.y - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + dx * t;
      const cy = ay + dy * t;
      let nx = p.x - cx;
      let ny = p.y - cy;
      const d = Math.hypot(nx, ny);
      if (d >= p.radius || d === 0) continue;
      nx /= d;
      ny /= d;
      const pen = p.radius - d;
      const wP = p.invMass;
      const wA = s.a.invMass;
      const wB = s.b.invMass;
      const wSeg = (wA + wB) / 2;
      const wSum = wP + wSeg;
      if (wSum === 0) continue;
      p.x += nx * pen * (wP / wSum);
      p.y += ny * pen * (wP / wSum);
      const push = pen * (wSeg / wSum);
      const tot = wA + wB || 1;
      s.a.x -= nx * push * (wA / tot);
      s.a.y -= ny * push * (wA / tot);
      s.b.x -= nx * push * (wB / tot);
      s.b.y -= ny * push * (wB / tot);
    }
  }
}

// Lantai, dinding, dan langit-langit. Mendarat keras di tanah = 'thud'.
function clampToBounds(world) {
  for (const p of world.points) {
    const r = p.radius;
    if (p.y + r > world.groundY) {
      const impact = Math.abs(p.y - p.py);
      if (impact > 6 && r > 0) {
        world.impacts.push({
          x: p.x, y: world.groundY,
          power: Math.min(1, impact / 22), kind: 'thud',
        });
      }
      p.y = world.groundY - r;
      // gesekan tanah: redam gerak horizontal
      p.px = p.x - (p.x - p.px) * (1 - p.friction);
    }
    if (p.x - r < 0) p.x = r;
    if (p.x + r > world.width) p.x = world.width - r;
    if (p.y - r < -400) p.y = -400 + r;
  }
}

// Satu langkah penuh. dt detik; substep + 5 iterasi menjaga menara stabil.
export function stepWorld(world, dt) {
  world.time += dt;
  if (world.quakeTime > 0) {
    world.quakeTime -= dt;
    world.quakePhase += dt;
    if (world.quakeTime <= 0) world.quake = 0;
  }
  if (world.windTime > 0) {
    world.windTime -= dt;
    if (world.windTime <= 0) world.wind = 0;
  }
  world.impacts.length = 0;
  const h = dt / 2;
  for (let s = 0; s < 2; s++) {
    advancePoints(world, h);
    for (let i = 0; i < 5; i++) {
      relaxLinks(world);
      separateBodies(world);
      restOnBeams(world);
      clampToBounds(world);
    }
  }
  // Pengikat patah dikeluarkan dari daftar aktif (render tak lagi menggambarnya).
  if (world.sticks.some((s) => s.broken)) {
    world.sticks = world.sticks.filter((s) => !s.broken);
  }
}

// Hapus semua butir & pengikat milik satu bagian (alat Hapus).
export function removePoints(world, points) {
  const set = new Set(points);
  world.points = world.points.filter((p) => !set.has(p));
  world.sticks = world.sticks.filter((s) => !set.has(s.a) && !set.has(s.b));
}

// y terkecil (paling tinggi) dari butir yang bisa bergerak.
export function highestPointY(world) {
  let best = Infinity;
  for (const p of world.points) {
    if (p.invMass === 0) continue;
    if (p.y < best) best = p.y;
  }
  return best;
}
