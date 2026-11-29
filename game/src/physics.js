// physics.js — Mesin fisika verlet Pasar Ambyar, ditulis dari nol.
// Dunia berisi butir (partikel) dan pengikat (stick). Setiap langkah:
// gerakkan butir (verlet + gravitasi + angin + gempa), lalu rilekskan
// pengikat dan selesaikan tumbukan berulang kali sampai stabil.
// Satuan: piksel; 40 piksel = 1 meter.
// Butir dipatok (invMass 0) jadi jangkar yang tak bergeser.

export const PX_PER_METER = 40; // skala dunia -> meter (untuk skor)
export const GRAVITY = 1500; // px/detik^2: buah jatuh terasa berat ("duk")

// Satu butir dunia. px/py = posisi langkah sebelumnya (untuk verlet).
// invMass 0 = dipatok (tidak bergerak). radius > 0 = lingkaran (buah/tong).
export function makePoint(x, y, opts = {}) {
  const point = {
    x, y, px: x, py: y,
    invMass: opts.pinned ? 0 : (opts.invMass ?? 1),
    radius: opts.radius ?? 0,
    tag: opts.tag ?? 'beam',
    color: opts.color ?? '#8a6b3d',
    id: opts.id ?? 0,
    friction: opts.friction ?? 0.2,
    sleeping: false,
  };
  return point;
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

export function addPoint(world, point) {
  world.points.push(point);
  return point;
}

export function addStick(world, link) {
  world.sticks.push(link);
  return link;
}

// Guncang tanah selama `seconds` detik, kekuatan 0..1.
export function triggerQuake(world, force = 1, seconds = 1.4) {
  world.quake = Math.max(world.quake, force);
  world.quakeTime = Math.max(world.quakeTime, seconds);
}

// Tiup semua butir ke arah `dir` (-1 kiri, +1 kanan).
export function triggerWind(world, dir = 1, force = 900, seconds = 2.2) {
  world.wind = dir * force;
  world.windTime = seconds;
}

// Integrasi verlet satu sub-langkah: kecepatan tersirat dari selisih
// posisi sekarang vs sebelumnya, diredam 0.5% biar tidak bergetar liar.
function advancePoints(world, dt) {
  const sideways = world.quake > 0
    ? Math.sin(world.quakePhase * 34) * world.quake * 2600
    : 0;
  for (const point of world.points) {
    if (point.invMass === 0) continue;
    const vx = (point.x - point.px) * 0.995;
    const vy = (point.y - point.py) * 0.995;
    point.px = point.x;
    point.py = point.y;
    const ax = world.wind * point.invMass * 0.35 + sideways * point.invMass;
    point.x += vx + ax * dt * dt;
    // Balon: daya angkat ke atas (lebih kuat dari gravitasi) — bisa
    // mengangkat beban ringan (manggis/rambutan), tapi bukan peti berat.
    const lift = point.tag === 'balloon' ? -GRAVITY * 1.9 : 0;
    point.y += vy + (GRAVITY + lift) * dt * dt;
  }
}

// Tarik tiap pengikat kembali ke panjang istirahatnya; yang melar
// melewati batas patahnya putus (dengan efek 'snap').
function relaxLinks(world) {
  for (const link of world.sticks) {
    if (link.broken) continue;
    const dx = link.b.x - link.a.x;
    const dy = link.b.y - link.a.y;
    const dist = Math.hypot(dx, dy) || 0.0001;
    if (link.breakAt > 0 && dist > link.rest * link.breakAt) {
      link.broken = true;
      world.impacts.push({
        x: (link.a.x + link.b.x) / 2,
        y: (link.a.y + link.b.y) / 2,
        power: 1, kind: 'snap',
      });
      continue;
    }
    const wa = link.a.invMass;
    const wb = link.b.invMass;
    const wTot = wa + wb;
    if (wTot === 0) continue;
    const k = link.stiffness * 0.5;
    const stretch = (dist - link.rest) / dist;
    const ox = dx * stretch * k;
    const oy = dy * stretch * k;
    link.a.x += ox * (wa / wTot);
    link.a.y += oy * (wa / wTot);
    link.b.x -= ox * (wb / wTot);
    link.b.y -= oy * (wb / wTot);
  }
}

// Lingkaran saling dorong sampai tidak tumpang tindih. Butir struktur
// (bambu/peti/tali) diberi radius kecil 4 px supaya bisa saling menopang.
function separateBodies(world) {
  const pts = world.points;
  for (let i = 0; i < pts.length; i++) {
    const first = pts[i];
    const r1 = first.radius > 0
      ? first.radius
      : 4;
    for (let j = i + 1; j < pts.length; j++) {
      const second = pts[j];
      const r2 = second.radius > 0
        ? second.radius
        : 4;
      const dx = second.x - first.x;
      const dy = second.y - first.y;
      const min = r1 + r2;
      const d2 = dx * dx + dy * dy;
      if (d2 >= min * min || d2 === 0) continue;
      const d = Math.sqrt(d2);
      const overlap = (min - d) / d;
      const wa = first.invMass;
      const wb = second.invMass;
      const wTot = wa + wb;
      if (wTot === 0) continue;
      const ox = dx * overlap * 0.5;
      const oy = dy * overlap * 0.5;
      first.x -= ox * (wa / wTot) * 2;
      first.y -= oy * (wa / wTot) * 2;
      second.x += ox * (wb / wTot) * 2;
      second.y += oy * (wb / wTot) * 2;
    }
  }
}

// Buah/tong (lingkaran) harus bertumpu pada ruas bambu/peti (segmen),
// bukan cuma pada ujungnya — kalau tidak, buah jatuh menembus bambu.
function restOnBeams(world) {
  for (const ball of world.points) {
    if (ball.radius <= 0) continue;
    for (const link of world.sticks) {
      if (link.broken) continue;
      const ax = link.a.x;
      const ay = link.a.y;
      const bx = link.b.x;
      const by = link.b.y;
      const dx = bx - ax;
      const dy = by - ay;
      const len2 = dx * dx + dy * dy;
      if (len2 === 0) continue;
      let t = ((ball.x - ax) * dx + (ball.y - ay) * dy) / len2;
      t = Math.max(0, Math.min(1, t));
      const cx = ax + dx * t;
      const cy = ay + dy * t;
      let nx = ball.x - cx;
      let ny = ball.y - cy;
      const d = Math.hypot(nx, ny);
      if (d >= ball.radius || d === 0) continue;
      nx /= d;
      ny /= d;
      const pen = ball.radius - d;
      const wBall = ball.invMass;
      const wA = link.a.invMass;
      const wB = link.b.invMass;
      const wSeg = (wA + wB) / 2;
      const wSum = wBall + wSeg;
      if (wSum === 0) continue;
      ball.x += nx * pen * (wBall / wSum);
      ball.y += ny * pen * (wBall / wSum);
      const push = pen * (wSeg / wSum);
      const tot = wA + wB || 1;
      link.a.x -= nx * push * (wA / tot);
      link.a.y -= ny * push * (wA / tot);
      link.b.x -= nx * push * (wB / tot);
      link.b.y -= ny * push * (wB / tot);
    }
  }
}

// Lantai, dinding, dan langit-langit. Mendarat keras di tanah = 'thud'.
function clampToBounds(world) {
  for (const point of world.points) {
    const r = point.radius;
    if (point.y + r > world.groundY) {
      const impact = Math.abs(point.y - point.py);
      if (impact > 6 && r > 0) {
        world.impacts.push({
          x: point.x, y: world.groundY,
          power: Math.min(1, impact / 22), kind: 'thud',
        });
      }
      point.y = world.groundY - r;
      // gesekan tanah: redam gerak horizontal
      point.px = point.x - (point.x - point.px) * (1 - point.friction);
    }
    if (point.x - r < 0) point.x = r;
    if (point.x + r > world.width) point.x = world.width - r;
    if (point.y - r < -400) point.y = -400 + r;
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
  for (let sub = 0; sub < 2; sub++) {
    advancePoints(world, h);
    for (let iter = 0; iter < 5; iter++) {
      relaxLinks(world);
      separateBodies(world);
      restOnBeams(world);
      clampToBounds(world);
    }
  }
  // Pengikat patah dikeluarkan dari daftar aktif (render tak lagi menggambarnya).
  if (world.sticks.some((link) => link.broken)) {
    world.sticks = world.sticks.filter((link) => !link.broken);
  }
}

// Hapus semua butir & pengikat milik satu bagian (alat Hapus).
export function removePoints(world, points) {
  const set = new Set(points);
  world.points = world.points.filter((point) => !set.has(point));
  world.sticks = world.sticks.filter((link) => !set.has(link.a) && !set.has(link.b));
}

// y terkecil (paling tinggi) dari butir yang bisa bergerak — balon
// TIDAK dihitung (balon terbang bukan menara; kalau dihitung, skor
// menara menggelembung hanya karena balon naik).
export function highestPointY(world) {
  let best = Infinity;
  for (const point of world.points) {
    if (point.invMass === 0) continue;
    if (point.tag === 'balloon') continue;
    if (point.y < best) best = point.y;
  }
  return best;
}
