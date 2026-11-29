// render.js — Menggambar Pasar Ambyar di canvas 2D.
// Latar pasar sore (langit, tenda garis merah-putih, tanah), lalu semua
// bagian dengan tekstur prosedural: bambu beruas, peti berplank, durian
// berduri, manggis bermahkota, rambutan berambut, tong berjeruji.
// Plus debu tumbukan & garis angin.

export function drawScene(ctx, world, view, fx) {
  const { w, h, groundY, shakeX } = view;
  ctx.save();
  ctx.translate(shakeX, 0);
  drawSky(ctx, w, groundY);
  drawStalls(ctx, w, groundY);
  drawGround(ctx, w, h, groundY);
  drawLinks(ctx, world);
  drawCrates(ctx, world);
  drawRoundParts(ctx, world);
  drawFx(ctx, fx);
  ctx.restore();
}

function drawSky(ctx, w, groundY) {
  const g = ctx.createLinearGradient(0, 0, 0, groundY);
  g.addColorStop(0, '#ffe3a3');
  g.addColorStop(0.55, '#ffc98a');
  g.addColorStop(1, '#f7a86b');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, groundY + 2);
  // Matahari sore + halo.
  const sx = w * 0.82;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(sx, 92, 44, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ctx.beginPath(); ctx.arc(sx, 92, 62, 0, Math.PI * 2); ctx.fill();
  // Burung jauh (coretan sayap).
  ctx.strokeStyle = 'rgba(90,60,40,0.55)';
  ctx.lineWidth = 2;
  const birds = [[w * 0.2, 90, 10], [w * 0.3, 70, 8], [w * 0.62, 120, 9]];
  for (const [bx, by, s] of birds) {
    ctx.beginPath();
    ctx.moveTo(bx - s, by);
    ctx.quadraticCurveTo(bx - s / 2, by - s * 0.7, bx, by);
    ctx.quadraticCurveTo(bx + s / 2, by - s * 0.7, bx + s, by);
    ctx.stroke();
  }
}

function drawStalls(ctx, w, groundY) {
  // Deretan tenda warung di kejauhan: atap garis + tiang + meja dagangan.
  const stallW = 190;
  const segW = (stallW - 24) / 6;
  for (let i = 0; i * stallW < w + stallW; i++) {
    const x = i * stallW + 20;
    const y = groundY - 118;
    ctx.fillStyle = '#8a6b3d';
    ctx.fillRect(x + 8, y + 26, 7, 92);
    ctx.fillRect(x + stallW - 40, y + 26, 7, 92);
    for (let s = 0; s < 6; s++) {
      ctx.fillStyle = s % 2 === 0 ? '#d43d2a' : '#fff6e8';
      const sx = x + s * segW;
      ctx.beginPath();
      ctx.moveTo(sx, y + 26);
      ctx.lineTo(sx + segW, y + 26);
      ctx.lineTo(sx + segW + 10, y);
      ctx.lineTo(sx + 10, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#a9804f';
    ctx.fillRect(x + 14, y + 78, stallW - 52, 40);
    const goods = [
      { color: '#c9a227', dx: 40, dy: 72, r: 9 },
      { color: '#6b2d5b', dx: 68, dy: 74, r: 7 },
      { color: '#d43d2a', dx: 94, dy: 73, r: 8 },
    ];
    for (const g of goods) {
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.arc(x + g.dx, y + g.dy, g.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawGround(ctx, w, h, groundY) {
  const g = ctx.createLinearGradient(0, groundY, 0, h);
  g.addColorStop(0, '#c99a5b');
  g.addColorStop(1, '#8f6a38');
  ctx.fillStyle = g;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = 'rgba(90,60,30,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, groundY); ctx.lineTo(w, groundY); ctx.stroke();
  // Batu-batu kecil (posisi tetap, dari indeks — bukan acak tiap frame).
  ctx.fillStyle = 'rgba(90,60,30,0.35)';
  for (let i = 0; i < 40; i++) {
    const x = ((i * 173) % w) + 12;
    const y = groundY + 14 + ((i * 41) % (h - groundY - 24));
    ctx.beginPath();
    ctx.ellipse(x, y, 5 + (i % 3), 2.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBamboo(ctx, a, b, width) {
  ctx.strokeStyle = '#7fae4c';
  ctx.lineWidth = width + 2;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = '#a8cf7a';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  // Ruas bambu di sepertiga & dua pertiga panjang.
  ctx.strokeStyle = '#5d8a35';
  ctx.lineWidth = 2;
  const ang = Math.atan2(b.y - a.y, b.x - a.x) + Math.PI / 2;
  for (const t of [1 / 3, 2 / 3]) {
    const nx = a.x + (b.x - a.x) * t;
    const ny = a.y + (b.y - a.y) * t;
    ctx.beginPath();
    ctx.moveTo(nx - Math.cos(ang) * 4, ny - Math.sin(ang) * 4);
    ctx.lineTo(nx + Math.cos(ang) * 4, ny + Math.sin(ang) * 4);
    ctx.stroke();
  }
}

function drawLinks(ctx, world) {
  for (const s of world.sticks) {
    if (s.broken) continue;
    if (s.kind === 'bamboo') drawBamboo(ctx, s.a, s.b, s.width);
    else if (s.kind === 'rope') {
      ctx.strokeStyle = '#c9b083';
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(s.a.x, s.a.y); ctx.lineTo(s.b.x, s.b.y); ctx.stroke();
    }
    // 'wood' digambar sebagai kotak terisi di drawCrates.
  }
}

function drawCrates(ctx, world) {
  // Kelompokkan butir peti per id, gambar tiap peti sebagai kotak kayu.
  const byId = new Map();
  for (const p of world.points) {
    if (p.tag !== 'crate') continue;
    if (!byId.has(p.id)) byId.set(p.id, []);
    byId.get(p.id).push(p);
  }
  for (const nodes of byId.values()) {
    if (nodes.length < 4) continue;
    const cx = nodes.reduce((s, p) => s + p.x, 0) / nodes.length;
    const cy = nodes.reduce((s, p) => s + p.y, 0) / nodes.length;
    // Urutkan sudut berlawanan jarum jam dari pusat.
    const corners = [...nodes].sort((p, q) =>
      Math.atan2(p.y - cy, p.x - cx) - Math.atan2(q.y - cy, q.x - cx));
    const trace = () => {
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (const p of corners.slice(1)) ctx.lineTo(p.x, p.y);
      ctx.closePath();
    };
    trace();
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
    for (const yy of [-14, 0, 14]) {
      ctx.beginPath();
      ctx.moveTo(-40, yy);
      ctx.lineTo(40, yy);
      ctx.stroke();
    }
    ctx.restore();
    trace();
    ctx.strokeStyle = '#8a6b3d';
    ctx.lineWidth = 3;
    ctx.stroke();
    // Paku di tiap sudut.
    ctx.fillStyle = '#5d4426';
    for (const p of corners) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawRoundParts(ctx, world) {
  for (const p of world.points) {
    if (p.radius <= 0) continue;
    if (p.tag === 'fruit') drawFruit(ctx, p);
    else if (p.tag === 'barrel') drawBarrel(ctx, p);
  }
}

function drawDurian(ctx, p) {
  const r = p.radius;
  // Duri segitiga mengelilingi badan, lalu badan kuning + bayangan.
  ctx.fillStyle = '#b8a13a';
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + p.x * 0.01;
    const tip = a + 0.13;
    const x1 = p.x + Math.cos(a) * r;
    const y1 = p.y + Math.sin(a) * r;
    const x2 = p.x + Math.cos(a + 0.26) * r;
    const y2 = p.y + Math.sin(a + 0.26) * r;
    const xm = p.x + Math.cos(tip) * (r + 8);
    const ym = p.y + Math.sin(tip) * (r + 8);
    ctx.moveTo(x1, y1);
    ctx.lineTo(xm, ym);
    ctx.lineTo(x2, y2);
  }
  ctx.fill();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8f7a1e';
  ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.4, 0, Math.PI * 2); ctx.fill();
}

function drawManggis(ctx, p) {
  const r = p.radius;
  ctx.fillStyle = '#6b2d5b';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8a3f74';
  ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.35, r * 0.45, 0, Math.PI * 2); ctx.fill();
  // Mahkota hijau khas manggis di atas buah.
  ctx.fillStyle = '#4e7a35';
  ctx.beginPath();
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i / 5) * Math.PI * 2;
    ctx.moveTo(p.x, p.y - r * 0.4);
    ctx.lineTo(p.x + Math.cos(a) * 6, p.y - r * 0.4 + Math.sin(a) * 6);
  }
  ctx.fill();
  ctx.beginPath(); ctx.arc(p.x, p.y - r * 0.4, 4, 0, Math.PI * 2); ctx.fill();
}

function drawRambutan(ctx, p) {
  const r = p.radius;
  ctx.fillStyle = '#d43d2a';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  // Rambut-rambut pendek mengelilingi badan.
  ctx.strokeStyle = '#e86a4a';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + 0.3;
    ctx.beginPath();
    ctx.moveTo(p.x + Math.cos(a) * r * 0.7, p.y + Math.sin(a) * r * 0.7);
    ctx.lineTo(p.x + Math.cos(a) * (r + 5), p.y + Math.sin(a) * (r + 5));
    ctx.stroke();
  }
}

function drawFruit(ctx, p) {
  if (p.fruit === 'durian') drawDurian(ctx, p);
  else if (p.fruit === 'manggis') drawManggis(ctx, p);
  else drawRambutan(ctx, p);
}

function drawBarrel(ctx, p) {
  const r = p.radius;
  ctx.fillStyle = '#8a6a3e';
  ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#a9804f';
  ctx.beginPath(); ctx.arc(p.x, p.y, r * 0.82, 0, Math.PI * 2); ctx.fill();
  // Jeruji besi melingkar.
  ctx.strokeStyle = '#4a3a24';
  ctx.lineWidth = 3;
  for (const rr of [0.82, 0.55, 0.2]) {
    ctx.beginPath(); ctx.arc(p.x, p.y, r * rr, 0, Math.PI * 2); ctx.stroke();
  }
}

// Debu tumbukan + garis angin (fx hidup di state.js, digambar di sini).
export function drawFx(ctx, fx) {
  for (const d of fx.dust) {
    ctx.fillStyle = `rgba(190,160,110,${d.life})`;
    ctx.beginPath(); ctx.arc(d.x, d.y, d.size * d.life + 1, 0, Math.PI * 2); ctx.fill();
  }
  if (fx.windDir !== 0) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 2;
    for (const w of fx.windLines) {
      ctx.beginPath();
      ctx.moveTo(w.x, w.y);
      ctx.lineTo(w.x + fx.windDir * 46, w.y);
      ctx.stroke();
    }
  }
}
