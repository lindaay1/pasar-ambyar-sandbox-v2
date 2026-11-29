// shots.js — Adegan contoh & preset untuk screenshot.
// Dipakai tombol "Contoh" di game (fitur sungguhan) dan parameter ?shot=
// saat mengambil screenshot. Semua adegan dibangun lewat pabrik bagian
// yang sama dengan yang dipakai pemain — bukan gambar tempelan.

import { makeBeam, makeCrate, makeFruit, makeBarrel, makeBalloon, makeRope, makeCart } from './parts.js';
import { triggerQuake, triggerWind } from './physics.js';

// Menara pasar: fondasi peti + rangka bambu segitiga + buah di puncak.
// Dibangun dari bawah ke atas supaya tiap ujung bambu mengelas ke
// sambungan di bawahnya (lihat weldPoint di parts.js).
export function buildTower(world, braced = true) {
  const g = world.groundY;
  const cx = world.width / 2;
  const beam = (x1, y1, x2, y2) => makeBeam(world, x1, y1, x2, y2);
  const crate = (dx, dy, size) => makeCrate(world, cx + dx, g + dy, size);
  const fruit = (dx, dy, type) => makeFruit(world, cx + dx, g + dy, type);
  // Fondasi: dua peti + satu tong pemberat di tengah.
  crate(-120, -28, 56);
  crate(120, -28, 56);
  makeBarrel(world, cx, g - 30);
  // Lantai 1: balok mendatar + tiang miring + balok atas; silang (X)
  // supaya trapesium tidak melipat saat diguncang.
  beam(cx - 148, g - 56, cx + 148, g - 56);
  beam(cx - 148, g - 56, cx - 78, g - 175);
  beam(cx + 148, g - 56, cx + 78, g - 175);
  beam(cx - 78, g - 175, cx + 78, g - 175);
  if (braced) {
    beam(cx - 148, g - 56, cx + 78, g - 175);
    beam(cx + 148, g - 56, cx - 78, g - 175);
  }
  // Lantai 2: segitiga kedua + silang.
  beam(cx - 78, g - 175, cx - 36, g - 285);
  beam(cx + 78, g - 175, cx + 36, g - 285);
  beam(cx - 36, g - 285, cx + 36, g - 285);
  if (braced) {
    beam(cx - 78, g - 175, cx + 36, g - 285);
    beam(cx + 78, g - 175, cx - 36, g - 285);
  }
  // Lantai 3: puncak runcing + tali penahan ke lantai 1.
  beam(cx - 36, g - 285, cx, g - 370);
  beam(cx + 36, g - 285, cx, g - 370);
  makeRope(world, cx - 148, g - 56, cx - 36, g - 285);
  // Buah: durian terjepit di antara dua bambu puncak, manggis &
  // rambutan bertengger di balok datar lantai 2, peti di samping.
  fruit(0, -325, 'durian');
  fruit(-20, -200, 'manggis');
  fruit(40, -200, 'rambutan');
  crate(-195, -200, 48);
  // Balon merah terikat di peti samping — melayang di atas pasar.
  makeBalloon(world, cx - 195, g - 260);
}

// Gerobak penuh buah + tali gantungan — kendaraan pasar.
export function buildCartScene(world) {
  const g = world.groundY;
  const cx = world.width / 2;
  const fruit = (dx, dy, type) => makeFruit(world, cx + dx, g + dy, type);
  const cart = makeCart(world, cx - 60, g);
  void cart;
  fruit(-100, -110, 'durian');
  fruit(-40, -115, 'manggis');
  fruit(-70, -150, 'rambutan');
  fruit(-10, -105, 'manggis');
  makeBarrel(world, cx + 180, g - 30);
  makeCrate(world, cx + 260, g - 28, 56);
  fruit(180, -85, 'durian');
  fruit(260, -85, 'manggis');
  // Balon terikat di tong berat di kanan — melayang di atas tong, tidak
  // menggulingkan gerobak (balon yang terikat di gerobak menumbangkannya).
  makeBalloon(world, cx + 180, g - 130);
}

// Menara yang sama tapi dibangun CEROBOH (tanpa silang) + dibebani durian
// berat di satu sisi, lalu diguncang gempa — untuk shot runtuh.
export function buildCollapse(world) {
  buildTower(world, false);
  // Beban ekstra di puncak supaya runtuhnya dramatis.
  const cx = world.width / 2;
  const g = world.groundY;
  makeFruit(world, cx + 30, g - 400, 'durian');
  makeFruit(world, cx - 60, g - 390, 'durian');
  setTimeout(() => triggerQuake(world, 1, 1.8), 300);
  setTimeout(() => triggerWind(world, 1, 900, 1.8), 700);
}

// Menara tinggi yang sudah berdiri kokoh + skor — hasil konstruksi pemain.
export function buildResult(world) {
  buildTower(world);
  const g = world.groundY;
  const cx = world.width / 2;
  const beam = (x1, y1, x2, y2) => makeBeam(world, x1, y1, x2, y2);
  const crate = (dx, dy, size) => makeCrate(world, cx + dx, g + dy, size);
  const fruit = (dx, dy, type) => makeFruit(world, cx + dx, g + dy, type);
  // Tingkat ekstra: segitiga kecil di atas puncak + silang ke lantai 2.
  beam(cx, g - 370, cx - 18, g - 445);
  beam(cx, g - 370, cx + 18, g - 445);
  beam(cx - 18, g - 445, cx + 18, g - 445);
  beam(cx - 36, g - 285, cx + 18, g - 445);
  beam(cx + 36, g - 285, cx - 18, g - 445);
  fruit(0, -470, 'manggis');
  // Buah & peti di tanah kiri-kanan sebagai "hasil panen".
  fruit(-260, -30, 'durian');
  fruit(260, -30, 'manggis');
  crate(-290, -28, 56);
  crate(290, -28, 56);
  // Balon terikat di peti kanan + balon terikat di peti kiri.
  makeBalloon(world, cx + 290, g - 140);
  makeBalloon(world, cx - 290, g - 140);
}

// Pilih adegan dari ?shot= di URL (screenshot & tombol Contoh).
export function sceneForShot(shot) {
  if (shot === 'collapse') return buildCollapse;
  if (shot === 'cart') return buildCartScene;
  if (shot === 'result') return buildResult;
  return buildTower; // default: 'tower'
}
