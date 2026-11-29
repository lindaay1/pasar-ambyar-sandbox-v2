// render.js — Gambar Pasar Ambyar di canvas 2D.
// Latar pasar sore (langit, tenda garis merah-putih, tanah), lalu tiap
// bagian dengan tekstur prosedural: bambu beruas, peti berplank, durian
// berduri, manggis bermahkota, rambutan berambut, tong berjeruji.
// Juga debu tumbukan & garis angin.
// Semua digambar tiap frame dari state dunia — tanpa aset luar.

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
  const grad = ctx.createLinearGradient(0, 0, 0, groundY);
  grad.addColorStop(0, '#ffe3a3');
  grad.addColorStop(0.55, '#ffc98a');
  grad.addColorStop(1, '#f7a86b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, groundY + 2);
  // Matahari sore + halo.
  const sunX = w * 0.82;
  const sunY = 92;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 44, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,243,196,0.35)';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 62, 0, Math.PI * 2);
  ctx.fill();
  // Burung jauh (coretan sayap).
  ctx.strokeStyle = 'rgba(90,60,40,0.55)';
  ctx.lineWidth = 2;
  const birds = [
    [w * 0.2, 90, 10],
    [w * 0.3, 70, 8],
    [w * 0.62, 120, 9],
  ];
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
  const stallWidth = 190;
  const segWidth = (stallWidth - 24) / 6;
  for (let i = 0; i * stallWidth < w + stallWidth; i++) {
    const x = i * stallWidth + 20;
    const y = groundY - 118;
    ctx.fillStyle = '#8a6b3d';
    ctx.fillRect(x + 8, y + 26, 7, 92);
    ctx.fillRect(x + stallWidth - 40, y + 26, 7, 92);
    for (let seg = 0; seg < 6; seg++) {
      ctx.fillStyle = seg % 2 === 0 ? '#d43d2a' : '#fff6e8';
      const sx = x + seg * segWidth;
      ctx.beginPath();
      ctx.moveTo(sx, y + 26);
      ctx.lineTo(sx + segWidth, y + 26);
      ctx.lineTo(sx + segWidth + 10, y);
      ctx.lineTo(sx + 10, y);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#a9804f';
    ctx.fillRect(x + 14, y + 78, stallWidth - 52, 40);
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
  const grad = ctx.createLinearGradient(0, groundY, 0, h);
  grad.addColorStop(0, '#c99a5b');
  grad.addColorStop(1, '#8f6a38');
  ctx.fillStyle = grad;
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.strokeStyle = 'rgba(90,60,30,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, groundY);
  ctx.lineTo(w, groundY);
  ctx.stroke();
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
  }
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

// Debu tumbukan + garis angin (fx hidup di state.js, digambar di sini).
export function drawFx(ctx, fx) {
  for (const mote of fx.dust) {
    ctx.fillStyle = `rgba(190,160,110,${mote.life})`;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.size * mote.life + 1, 0, Math.PI * 2);
    ctx.fill();
  }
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
