// render.js — Gambar Pasar Ambyar di canvas 2D.
// Latar pasar sore yang HIDUP: langit senja bergradasi dengan matahari
// bersinar, awan yang bergerak pelan, siluet atap kampung + kubah masjid
// dan menara di kejauhan, dua lapis warung beratap warna-warni dengan
// lampu gantung dan dagangan, tanah paving + daun + tikar anyaman, dan
// penggaris meter di sisi kanan. Lalu tiap bagian dengan tekstur
// prosedural: bambu beruas, peti berplank, durian berduri, manggis
// bermahkota, rambutan berambut, tong berjeruji, balon merah.
// Efek: debu tumbukan berwarna, garis angin, confetti, ledakan daun.
// Semua digambar tiap frame dari state dunia — tanpa aset luar.

export function drawScene(ctx, world, view, fx) {
  const { w, h, groundY, shakeX } = view;
  ctx.save();
  ctx.translate(shakeX, 0);
  drawSky(ctx, world, w, groundY);
  drawSkyline(ctx, w, groundY);
  drawBackStalls(ctx, w, groundY);
  drawStalls(ctx, w, groundY);
  drawGround(ctx, w, h, groundY);
  drawLinks(ctx, world);
  drawCrates(ctx, world);
  drawRoundParts(ctx, world);
  drawRuler(ctx, w, groundY);
  drawFx(ctx, fx);
  ctx.restore();
}

// --- Langit: senja oranye-merah muda, matahari bersinar, awan bergerak. ---
function drawSky(ctx, world, w, groundY) {
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, '#ff7e5f');
  grad.addColorStop(0.5, '#feb47b');
  grad.addColorStop(1, '#ffe29a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, groundY + 2);
  // Matahari sore + sinar + halo.
  const sunX = w * 0.82;
  const sunY = 92;
  ctx.strokeStyle = 'rgba(255,243,196,0.6)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.moveTo(sunX + Math.cos(a) * 56, sunY + Math.sin(a) * 56);
    ctx.lineTo(sunX + Math.cos(a) * 76, sunY + Math.sin(a) * 76);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 66, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  drawClouds(ctx, world, w);
  drawBirds(ctx, world, w);
}

// Awan putih hangat yang melayang pelan mengikuti waktu dunia.
function drawClouds(ctx, world, w) {
  const clouds = [
    { baseX: 80, y: 60, s: 1.0, speed: 7 },
    { baseX: 420, y: 110, s: 0.7, speed: 5 },
    { baseX: 760, y: 48, s: 1.2, speed: 9 },
    { baseX: 1080, y: 130, s: 0.8, speed: 6 },
    { baseX: 620, y: 170, s: 0.6, speed: 4 },
  ];
  ctx.fillStyle = 'rgba(255,240,220,0.9)';
  for (const c of clouds) {
    const x = ((c.baseX + world.time * c.speed) % (w + 360)) - 180;
    const y = c.y;
    const s = c.s;
    ctx.beginPath();
    ctx.ellipse(x, y, 46 * s, 16 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x - 28 * s, y + 6 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 30 * s, y + 5 * s, 28 * s, 13 * s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

// Burung jauh yang melayang + kepak sayap pelan.
function drawBirds(ctx, world, w) {
  ctx.strokeStyle = 'rgba(90,60,40,0.55)';
  ctx.lineWidth = 2;
  const birds = [
    { baseX: 240, y: 90, s: 10, speed: 12, phase: 0 },
    { baseX: 380, y: 70, s: 8, speed: 10, phase: 1.3 },
    { baseX: 790, y: 120, s: 9, speed: 14, phase: 2.1 },
    { baseX: 1050, y: 80, s: 7, speed: 11, phase: 0.7 },
  ];
  for (const b of birds) {
    const bx = ((b.baseX + world.time * b.speed) % (w + 120)) - 60;
    const flap = Math.sin(world.time * 6 + b.phase) * b.s * 0.35;
    ctx.beginPath();
    ctx.moveTo(bx - b.s, b.y);
    ctx.quadraticCurveTo(bx - b.s / 2, b.y - b.s * 0.7 - flap, bx, b.y);
    ctx.quadraticCurveTo(bx + b.s / 2, b.y - b.s * 0.7 - flap, bx + b.s, b.y);
    ctx.stroke();
  }
}

// --- Siluet kampung di kejauhan: atap genteng + kubah masjid + menara. ---
function drawSkyline(ctx, w, groundY) {
  const base = groundY - 118;
  ctx.fillStyle = 'rgba(146,84,66,0.5)';
  // Deretan rumah beratap segitiga.
  for (let i = 0; i < 11; i++) {
    const x = i * 118 + 8;
    const houseH = 34 + ((i * 37) % 42);
    ctx.fillRect(x, base - houseH, 96, houseH);
    ctx.beginPath();
    ctx.moveTo(x - 6, base - houseH);
    ctx.lineTo(x + 48, base - houseH - 26);
    ctx.lineTo(x + 102, base - houseH);
    ctx.closePath();
    ctx.fill();
  }
  // Kubah masjid + menara di kiri, kubah kecil di kanan.
  ctx.fillStyle = 'rgba(120,66,80,0.55)';
  ctx.beginPath();
  ctx.arc(185, base - 52, 30, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(155, base - 52, 60, 52);
  ctx.fillRect(228, base - 118, 10, 118);
  ctx.beginPath();
  ctx.arc(233, base - 118, 9, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1065, base - 40, 20, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(1045, base - 40, 40, 40);
}

// --- Warung lapis belakang (lebih kecil, warna redup) untuk kedalaman. ---
function drawBackStalls(ctx, w, groundY) {
  const stallWidth = 150;
  const y = groundY - 158;
  for (let i = 0; i * stallWidth < w + stallWidth; i++) {
    const x = i * stallWidth + 40;
    ctx.fillStyle = 'rgba(122,84,52,0.85)';
    ctx.fillRect(x + 6, y + 20, 5, 52);
    ctx.fillRect(x + stallWidth - 30, y + 20, 5, 52);
    for (let seg = 0; seg < 5; seg++) {
      ctx.fillStyle = seg % 2 === 0 ? 'rgba(178,74,58,0.8)' : 'rgba(255,240,220,0.8)';
      const sx = x + seg * ((stallWidth - 20) / 5);
      ctx.beginPath();
      ctx.moveTo(sx, y + 20);
      ctx.lineTo(sx + (stallWidth - 20) / 5, y + 20);
      ctx.lineTo(sx + (stallWidth - 20) / 5 + 8, y);
      ctx.lineTo(sx + 8, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(140,100,60,0.85)';
    ctx.fillRect(x + 10, y + 52, stallWidth - 40, 20);
  }
}

// Palet atap warung depan: merah-putih, hijau, kuning, ungu.
const AWNINGS = [
  ['#d43d2a', '#fff6e8'],
  ['#2e7d32', '#fff6e8'],
  ['#c9a227', '#fff6e8'],
  ['#6b2d5b', '#ffd166'],
];

function drawStalls(ctx, w, groundY) {
  // Deretan tenda warung: atap garis + tiang + meja dagangan + lampion.
  const stallWidth = 190;
  const segWidth = (stallWidth - 24) / 6;
  for (let i = 0; i * stallWidth < w + stallWidth; i++) {
    const x = i * stallWidth + 20;
    const y = groundY - 118;
    const palette = AWNINGS[i % AWNINGS.length];
    ctx.fillStyle = '#8a6b3d';
    ctx.fillRect(x + 8, y + 26, 7, 92);
    ctx.fillRect(x + stallWidth - 40, y + 26, 7, 92);
    for (let seg = 0; seg < 6; seg++) {
      ctx.fillStyle = palette[seg % 2];
      const sx = x + seg * segWidth;
      ctx.beginPath();
      ctx.moveTo(sx, y + 26);
      ctx.lineTo(sx + segWidth, y + 26);
      ctx.lineTo(sx + segWidth + 10, y);
      ctx.lineTo(sx + 10, y);
      ctx.closePath();
      ctx.fill();
    }
    // Lampion merah menggantung di bawah atap.
    for (const lx of [x + 34, x + stallWidth - 58]) {
      ctx.strokeStyle = '#8a6b3d';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(lx, y + 26);
      ctx.lineTo(lx, y + 36);
      ctx.stroke();
      ctx.fillStyle = '#e8443a';
      ctx.beginPath();
      ctx.ellipse(lx, y + 44, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(lx - 1, y + 52, 2, 6);
    }
    // Meja warung + dagangan.
    ctx.fillStyle = '#a9804f';
    ctx.fillRect(x + 14, y + 78, stallWidth - 52, 40);
    const goods = [
      { color: '#c9a227', dx: 40, dy: 72, r: 9 },
      { color: '#6b2d5b', dx: 68, dy: 74, r: 7 },
      { color: '#d43d2a', dx: 94, dy: 73, r: 8 },
      { color: '#2e7d32', dx: 118, dy: 74, r: 7 },
    ];
    for (const g of goods) {
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(x + g.dx, y + g.dy, g.r, 0, Math.PI * 2);
      ctx.fill();
    }
    drawStringLights(ctx, x + 8, y + 4, stallWidth - 40);
  }
}

// Lampu gantung kuning yang melengkung di antara tiang warung.
function drawStringLights(ctx, x0, y0, span) {
  ctx.strokeStyle = 'rgba(120,80,35,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.quadraticCurveTo(x0 + span / 2, y0 + 18, x0 + span, y0);
  ctx.stroke();
  for (let d = 12; d < span - 6; d += 20) {
    const t = d / span;
    const lx = x0 + d;
    // Titik pada kurva kuadratik: y0 + 36 * t * (1 - t).
    const ly = y0 + 36 * t * (1 - t);
    ctx.fillStyle = 'rgba(255,209,102,0.4)';
    ctx.beginPath();
    ctx.arc(lx, ly, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(lx, ly, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
}

// --- Tanah: paving + daun jatuh + tikar anyaman di sudut kiri. ---
function drawGround(ctx, w, h, groundY) {
  const grad = ctx.createLinearGradient(0, groundY, 0, h);
  grad.addColorStop(0, '#c99a5b');
  grad.addColorStop(1, '#8f6a38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundY, w, h - groundY);
  // Paving: baris batu berselang-seling.
  for (let row = 0; row < 5; row++) {
    const y0 = groundY + 8 + row * 34;
    const off = (row % 2) * 34;
    for (let col = -1; col < 20; col++) {
      const x0 = off + col * 68;
      ctx.fillStyle = (row + col) % 2 === 0
        ? 'rgba(120,80,35,0.22)'
        : 'rgba(90,60,30,0.16)';
      ctx.fillRect(x0, y0, 62, 26);
    }
  }
  // Tikar anyaman di sudut kiri.
  ctx.fillStyle = '#b98a4a';
  ctx.fillRect(90, groundY + 16, 230, 64);
  for (let s = 0; s < 8; s++) {
    ctx.fillStyle = s % 2 === 0 ? '#a87a3e' : '#c89a5e';
    ctx.fillRect(90, groundY + 16 + s * 8, 230, 8);
  }
  ctx.strokeStyle = '#8a6b3d';
  ctx.lineWidth = 3;
  ctx.strokeRect(90, groundY + 16, 230, 64);
  // Daun jatuh (posisi tetap dari indeks).
  const leafColors = ['#7fae4c', '#e8a33d', '#c9a227'];
  for (let i = 0; i < 14; i++) {
    const x = ((i * 211 + 60) % w) + 12;
    const y = groundY + 22 + ((i * 53) % 140);
    ctx.fillStyle = leafColors[i % leafColors.length];
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 3.5, (i % 5) * 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  // Garis batas tanah.
  ctx.strokeStyle = 'rgba(90,60,30,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();
}

// --- Penggaris meter di sisi kanan: hasil bangunan langsung terbaca. ---
function drawRuler(ctx, w, groundY) {
  const x = w - 26;
  const top = groundY - 480; // 12 meter
  ctx.save();
  ctx.strokeStyle = 'rgba(61,44,23,0.6)';
  ctx.fillStyle = 'rgba(255,248,235,0.75)';
  ctx.fillRect(x - 14, top - 16, 22, groundY - top + 22);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, groundY);
  ctx.lineTo(x, top);
  ctx.stroke();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'right';
  for (let m = 0; m <= 12; m++) {
    const y = groundY - m * 40;
    const long = m % 2 === 0;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (long ? 12 : 7), y);
    ctx.stroke();
    if (long && m > 0) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(61,44,23,0.8)';
      ctx.strokeText(`${m} m`, x - 4, y + 4);
      ctx.fillStyle = '#fff';
      ctx.fillText(`${m} m`, x - 4, y + 4);
      ctx.strokeStyle = 'rgba(61,44,23,0.6)';
      ctx.lineWidth = 2;
    }
  }
  ctx.restore();
}

function drawBamboo(ctx, a, b, width) {
  ctx.strokeStyle = '#7fae4c';
  ctx.lineWidth = width + 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  ctx.strokeStyle = '#a8cf7a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(a.x, a.y);
  ctx.lineTo(b.x, b.y);
  ctx.stroke();
  // Ruas bambu di sepertiga & dua pertiga panjang.
  ctx.strokeStyle = '#5d8a35';
  ctx.lineWidth = 2;
  const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
  const jointFractions = [1 / 3, 2 / 3];
  for (const t of jointFractions) {
    const nx = a.x + (b.x - a.x) * t;
    const ny = a.y + (b.y - a.y) * t;
    ctx.beginPath();
    ctx.moveTo(nx - Math.cos(ang) * 4, ny - Math.sin(ang) * 4);
    ctx.lineTo(nx + Math.cos(ang) * 4, ny + Math.sin(ang) * 4);
    ctx.stroke();
  }
}

function drawLinks(ctx, world) {
  for (const link of world.sticks) {
    if (link.broken) continue;
    if (link.kind === 'bamboo') drawBamboo(ctx, link.a, link.b, link.width);
    else if (link.kind === 'rope') {
      ctx.strokeStyle = '#c9b083';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(link.a.x, link.a.y);
      ctx.lineTo(link.b.x, link.b.y);
      ctx.stroke();
    }
    // 'wood' digambar sebagai kotak terisi di drawCrates.
  }
}

function drawCrates(ctx, world) {
  // Kelompokkan butir peti per id, gambar tiap peti sebagai kotak kayu.
  const grouped = new Map();
  for (const point of world.points) {
    if (point.tag !== 'crate') continue;
    if (!grouped.has(point.id)) grouped.set(point.id, []);
    grouped.get(point.id).push(point);
  }
  for (const group of grouped.values()) {
    if (group.length < 4) continue;
    const cx = group.reduce((sum, point) => sum + point.x, 0) / group.length;
    const cy = group.reduce((sum, point) => sum + point.y, 0) / group.length;
    // Urutkan sudut berlawanan jarum jam dari pusat.
    const corners = [...group].sort((a, b) => {
      const angleA = Math.atan2(a.y - cy, a.x - cx);
      const angleB = Math.atan2(b.y - cy, b.x - cx);
      return angleA - angleB;
    });
    const outline = () => {
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (const point of corners.slice(1)) ctx.lineTo(point.x, point.y);
      ctx.closePath();
    };
    outline();
    ctx.fillStyle = '#c89a5e';
    ctx.fill();
    // Plank horizontal mengikuti rotasi kotak.
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(120,80,35,0.55)';
    ctx.lineWidth = 1.5;
    const tilt = Math.atan2(corners[1].y - corners[0].y, corners[1].x - corners[0].x);
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    const plankOffsets = [-14, 0, 14];
    for (const yy of plankOffsets) {
      ctx.beginPath();
      ctx.moveTo(-40, yy);
      ctx.lineTo(40, yy);
      ctx.stroke();
    }
    ctx.restore();
    outline();
    ctx.strokeStyle = '#8a6b3d';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Paku di tiap sudut.
    ctx.fillStyle = '#5d4426';
    for (const point of corners) {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoundParts(ctx, world) {
  for (const part of world.points) {
    if (part.radius <= 0) continue;
    if (part.tag === 'fruit') drawFruit(ctx, part);
    else if (part.tag === 'barrel') drawBarrel(ctx, part);
    else if (part.tag === 'balloon') drawBalloon(ctx, part);
  }
}

// Balon merah muda: badan lonjong + kilau + simpul di bawah.
function drawBalloon(ctx, part) {
  const r = part.radius;
  ctx.fillStyle = '#e8446c';
  ctx.beginPath();
  ctx.ellipse(part.x, part.y, r, r * 1.18, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c22a52';
  ctx.beginPath();
  ctx.ellipse(part.x, part.y + r * 0.55, r * 0.55, r * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.beginPath();
  ctx.ellipse(part.x - r * 0.35, part.y - r * 0.45, r * 0.28, r * 0.38, -0.4, 0, Math.PI * 2);
  ctx.fill();
  // Simpul segitiga di bawah balon.
  ctx.fillStyle = '#c22a52';
  ctx.beginPath();
  ctx.moveTo(part.x - 5, part.y + r * 1.1);
  ctx.lineTo(part.x + 5, part.y + r * 1.1);
  ctx.lineTo(part.x, part.y + r * 1.35);
  ctx.closePath();
  ctx.fill();
}

function drawDurian(ctx, part) {
  const r = part.radius;
  // Duri segitiga mengelilingi badan, lalu badan kuning + bayangan.
  ctx.fillStyle = '#b8a13a';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + part.x * 0.01;
    const tip = a + 0.13;
    const x1 = part.x + Math.cos(a) * r;
    const y1 = part.y + Math.sin(a) * r;
    const x2 = part.x + Math.cos(a + 0.26) * r;
    const y2 = part.y + Math.sin(a + 0.26) * r;
    const xm = part.x + Math.cos(tip) * (r + 8);
    const ym = part.y + Math.sin(tip) * (r + 8);
    ctx.moveTo(x1, y1);
    ctx.lineTo(xm, ym);
    ctx.lineTo(x2, y2);
  }
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath();
  ctx.arc(part.x, part.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8f7a1e';
  ctx.beginPath();
  ctx.arc(part.x - r * 0.3, part.y - r * 0.3, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

function drawManggis(ctx, part) {
  const r = part.radius;
  ctx.fillStyle = '#6b2d5b';
  ctx.beginPath();
  ctx.arc(part.x, part.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#8a3f74';
  ctx.beginPath();
  ctx.arc(part.x - r * 0.3, part.y - r * 0.35, r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  // Mahkota hijau khas manggis di atas buah.
  ctx.fillStyle = '#4e7a35';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    ctx.moveTo(part.x, part.y - r * 0.4);
    ctx.lineTo(part.x + Math.cos(a) * 6, part.y - r * 0.4 + Math.sin(a) * 6);
  }
  ctx.fill();
  ctx.beginPath();
  ctx.arc(part.x, part.y - r * 0.4, 4, 0, Math.PI * 2);
  ctx.fill();
}

function drawRambutan(ctx, part) {
  const r = part.radius;
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath();
  ctx.arc(part.x, part.y, r, 0, Math.PI * 2);
  ctx.fill();
  // Rambut-rambut pendek mengelilingi badan.
  ctx.strokeStyle = '#e86a4a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(part.x + Math.cos(a) * r * 0.7, part.y + Math.sin(a) * r * 0.7);
    ctx.lineTo(part.x + Math.cos(a) * (r + 5), part.y + Math.sin(a) * (r + 5));
    ctx.stroke();
  }
}

function drawFruit(ctx, part) {
  if (part.fruit === 'durian') drawDurian(ctx, part);
  else if (part.fruit === 'manggis') drawManggis(ctx, part);
  else drawRambutan(ctx, part);
}

function drawBarrel(ctx, part) {
  const r = part.radius;
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath();
  ctx.arc(part.x, part.y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#a9804f';
  ctx.beginPath();
  ctx.arc(part.x, part.y, r * 0.82, 0, Math.PI * 2);
  ctx.fill();
  // Jeruji besi melingkar.
  ctx.strokeStyle = '#4a3a24';
  ctx.lineWidth = 3;
  const hoopRadii = [0.82, 0.55, 0.2];
  for (const rr of hoopRadii) {
    ctx.beginPath();
    ctx.arc(part.x, part.y, r * rr, 0, Math.PI * 2);
    ctx.stroke();
  }
}

// Debu + garis angin + confetti + ledakan daun (fx hidup di state.js).
export function drawFx(ctx, fx) {
  for (const mote of fx.dust) {
    ctx.fillStyle = mote.color
      ? `rgba(${hexToRgb(mote.color)},${mote.life})`
      : `rgba(190,160,110,${mote.life})`;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size * mote.life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const bit of fx.bursts) {
    ctx.fillStyle = `rgba(${hexToRgb(bit.color)},${Math.max(0, bit.life)})`;
    ctx.beginPath();
    ctx.arc(bit.x, bit.y, bit.size * bit.life + 0.5, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const piece of fx.confetti) {
    ctx.save();
    ctx.translate(piece.x, piece.y);
    ctx.rotate(piece.rot);
    ctx.globalAlpha = Math.max(0, piece.life);
    ctx.fillStyle = piece.color;
    ctx.fillRect(-piece.size / 2, -piece.size / 4, piece.size, piece.size / 2);
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (fx.windDir !== 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (const line of fx.windLines) {
      ctx.beginPath();
      ctx.moveTo(line.x, line.y);
      ctx.lineTo(line.x + fx.windDir * 46, line.y);
      ctx.stroke();
    }
  }
}

// '#rrggbb' -> 'r,g,b' untuk rgba() dengan alpha dinamis.
function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return `${(n >> 16) & 255},${(n >> 8) & 255},${n & 255}`;
}
