// parts.js — Pabrik bagian bangunan Pasar Ambyar.
// Tiap bagian = kumpulan butir verlet + pengikat. Bentuk & warna digambar
// dari sini: bambu beruas, peti kayu, durian berduri, manggis ungu,
// rambutan merah, tong, tali, dan gerobak dorong.
// Tiap bagian punya id sendiri supaya alat Pindah/Hapus utuh.

import { makePoint, makeStick, addPoint, addStick } from './physics.js';

let nextId = 1;
function nid() { return nextId++; }

// Ujung bambu yang baru dipasang harus MENEMPEL pada sambungan yang
// sudah ada, bukan melayang di sebelahnya: cari butir struktur terdekat
// (bambu/peti/tali — bukan buah/tong) untuk dilas ke sana.
export function weldPoint(world, x, y, tol = 12) {
  let best = null;
  let bestDist = tol;
  for (const point of world.points) {
    const structuralTags = ['beam', 'crate', 'rope'];
    if (!structuralTags.includes(point.tag)) continue;
    const d = Math.hypot(point.x - x, point.y - y);
    if (d < bestDist) {
      bestDist = d;
      best = point;
    }
  }
  return best;
}

function beamEnd(world, x, y, id) {
  return weldPoint(world, x, y)
    ?? addPoint(world, makePoint(x, y, { tag: 'beam', color: '#7fae4c', id }));
}

// Satu ruas bambu: dua butir + pengikat yang bisa patah kalau melar 45%.
// Ujungnya dilas ke butir struktur terdekat supaya menara menyatu.
export function makeBeam(world, x1, y1, x2, y2) {
  if (Math.hypot(x2 - x1, y2 - y1) < 12) return null;
  const id = nid();
  const a = beamEnd(world, x1, y1, id);
  const b = beamEnd(world, x2, y2, id);
  if (a === b) return null;
  const link = makeStick(a, b, { kind: 'bamboo', width: 6, breakAt: 1.45, stiffness: 1 });
  addStick(world, link);
  return { kind: 'beam', id, points: [a, b] };
}

// Peti: 4 butir + 4 sisi + 2 diagonal, kaku seperti kotak betulan.
// (Trapesium tanpa diagonal melipat — diagonal membuatnya kaku.)
export function makeCrate(world, cx, cy, size = 56) {
  const half = size / 2;
  const id = nid();
  const corners = [
    addPoint(world, makePoint(cx - half, cy - half, { tag: 'crate', color: '#b98a4a', id })),
    addPoint(world, makePoint(cx + half, cy - half, { tag: 'crate', color: '#b98a4a', id })),
    addPoint(world, makePoint(cx + half, cy + half, { tag: 'crate', color: '#b98a4a', id })),
    addPoint(world, makePoint(cx - half, cy + half, { tag: 'crate', color: '#b98a4a', id })),
  ];
  const edges = [
    [0, 1], [1, 2],
    [2, 3], [3, 0],
    [0, 2], [1, 3],
  ];
  for (const [i, j] of edges) {
    addStick(world, makeStick(corners[i], corners[j], { kind: 'wood', width: 5, stiffness: 1 }));
  }
  return { kind: 'crate', id, points: corners };
}

// Buah: satu lingkaran yang jatuh bebas. Durian besar & berat,
// manggis kecil ringan, rambutan di tengah-tengah.
const FRUIT_DEFS = {
  durian: { radius: 24, invMass: 0.55, color: '#c9a227', friction: 0.55 },
  manggis: { radius: 15, invMass: 1.4, color: '#6b2d5b', friction: 0.25 },
  rambutan: { radius: 13, invMass: 1.6, color: '#d43d2a', friction: 0.3 },
};

export function makeFruit(world, cx, cy, type) {
  const id = nid();
  const def = FRUIT_DEFS[type] ?? FRUIT_DEFS.manggis;
  const point = addPoint(world, makePoint(cx, cy, {
    tag: 'fruit', radius: def.radius, invMass: def.invMass,
    color: def.color, friction: def.friction, id,
  }));
  point.fruit = type;
  return { kind: 'fruit', fruit: type, id, points: [point] };
}

// Tong: lingkaran besar & berat — pemberat yang bagus untuk fondasi.
export function makeBarrel(world, cx, cy) {
  const id = nid();
  const point = addPoint(world, makePoint(cx, cy, {
    tag: 'barrel', radius: 30, invMass: 0.4,
    color: '#7a5a34', friction: 0.6, id,
  }));
  return { kind: 'barrel', id, points: [point] };
}

// Balon: lingkaran ringan yang mengapung ke atas, diikat tali ke bagian
// terdekat di bawahnya (atau menggantung bebas kalau tidak ada). Tali
// menyalurkan daya angkat — balon bisa mengangkat buah ringan, menarik
// gerobak, atau sekadar bergoyang di atas menara.
export function makeBalloon(world, cx, cy) {
  const id = nid();
  const envelope = addPoint(world, makePoint(cx, cy, {
    tag: 'balloon', radius: 22, invMass: 1.8,
    color: '#e8446c', friction: 0.1, id,
  }));
  // Kaitkan ujung tali ke butir struktur di bawah balon (jarak 80 px).
  // Kalau tidak ada, coba kaitkan ke tong berat di bawahnya (tong tidak
  // bisa dilas bambu, tapi cukup berat untuk menahan balon di tempat).
  let anchor = weldPoint(world, cx, cy + 52, 80);
  if (!anchor) {
    let bestDist = 80;
    for (const point of world.points) {
      if (point.tag !== 'barrel') continue;
      const d = Math.hypot(point.x - cx, point.y - (cy + 52));
      if (d < bestDist) {
        bestDist = d;
        anchor = point;
      }
    }
  }
  const knot = anchor ?? addPoint(world, makePoint(cx, cy + 52, {
    tag: 'rope', color: '#d8c49a', id, invMass: 1.2,
  }));
  addStick(world, makeStick(envelope, knot, { kind: 'rope', width: 2, stiffness: 0.9 }));
  return { kind: 'balloon', id, points: [envelope, knot] };
}

// Tali: rantai butir kecil. Ujung awal dipatok di titik klik; ujung akhir
// dilas ke bagian terdekat kalau ada (buat ayunan / gantungan).
export function makeRope(world, x1, y1, x2, y2) {
  if (Math.hypot(x2 - x1, y2 - y1) < 24) return null;
  const id = nid();
  const n = Math.max(3, Math.round(Math.hypot(x2 - x1, y2 - y1) / 16));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const wx = x1 + (x2 - x1) * t;
    const wy = y1 + (y2 - y1) * t;
    const welded = (i === n) ? weldPoint(world, wx, wy) : null;
    const bead = welded ?? addPoint(world, makePoint(wx, wy, {
      tag: 'rope', color: '#d8c49a', id,
      pinned: i === 0, invMass: 1.2,
    }));
    pts.push(bead);
  }
  for (let i = 0; i < n; i++) {
    const link = makeStick(pts[i], pts[i + 1], { kind: 'rope', width: 2, stiffness: 0.9 });
    addStick(world, link);
  }
  return { kind: 'rope', id, points: pts };
}

// Gerobak dorong: dua roda + bak kayu — kendaraan kecil yang bisa
// didorong dan ditumpuki buah. (Dipakai tombol "Contoh" & shot cart.)
export function makeCart(world, cx, groundY) {
  const id = nid();
  const wheelR = 20;
  const y = groundY - wheelR;
  const wheel = (x) => addPoint(world, makePoint(x, y, {
    tag: 'barrel', radius: wheelR, invMass: 0.9,
    color: '#4a3220', friction: 0.4, id,
  }));
  const corner = (x, dy) => addPoint(world, makePoint(x, y + dy, {
    tag: 'crate', color: '#b98a4a', id,
  }));
  const w1 = wheel(cx - 42);
  const w2 = wheel(cx + 42);
  const b1 = corner(cx - 58, -46);
  const b2 = corner(cx + 58, -46);
  const b3 = corner(cx + 58, -6);
  const b4 = corner(cx - 58, -6);
  const links = [
    [w1, b4], [w2, b3],
    [b1, b2], [b2, b3], [b3, b4], [b4, b1],
    [b1, b3], [b2, b4],
  ];
  for (const [a, b] of links) {
    addStick(world, makeStick(a, b, { kind: 'wood', width: 5, stiffness: 1 }));
  }
  return { kind: 'cart', id, points: [w1, w2, b1, b2, b3, b4] };
}

// Bagian yang butirnya paling dekat dengan (x, y) — untuk alat Pindah/Hapus.
export function partAt(world, x, y, maxDist = 34) {
  let best = null;
  let bestDist = maxDist;
  for (const point of world.points) {
    const d = Math.hypot(point.x - x, point.y - y) - (point.radius || 0);
    if (d < bestDist) {
      bestDist = d;
      best = point;
    }
  }
  return best;
}

// Semua butir yang satu id dengan butir `p` (satu bagian utuh).
export function partPoints(world, p) {
  if (!p) return [];
  return world.points.filter((other) => other.id === p.id);
}
