// input.js — Kendali mouse + keyboard untuk membangun.
// Bambu (seret garis), peti/buah/tong/balon (klik untuk spawn), tali (seret),
// pindah (seret bagian), hapus (klik bagian). Tombol 0-9 ganti alat,
// G gempa, A angin, C bersihkan, M bisu, H bantuan.

import { makeBeam, makeCrate, makeFruit, makeBarrel, makeBalloon, makeRope, partAt, partPoints } from './parts.js';
import { removePoints, triggerQuake, triggerWind } from './physics.js';
import { playPlace, playPickup, playQuake, playWind } from './audio.js';

export const TOOLS = [
  { id: 'beam', key: '1', label: '🎋 Bambu',
    hint: 'Seret untuk pasang bambu' },
  { id: 'crate', key: '2', label: '📦 Peti',
    hint: 'Klik untuk letakkan peti' },
  { id: 'durian', key: '3', label: 'Durian',
    hint: 'Klik untuk jatuhkan durian' },
  { id: 'manggis', key: '4', label: 'Manggis',
    hint: 'Klik untuk jatuhkan manggis' },
  { id: 'rambutan', key: '5', label: 'Rambutan',
    hint: 'Klik untuk jatuhkan rambutan' },
  { id: 'barrel', key: '6', label: '🛢️ Tong',
    hint: 'Klik untuk letakkan tong' },
  { id: 'rope', key: '7', label: '🪢 Tali',
    hint: 'Seret dari titik gantung' },
  { id: 'move', key: '8', label: '✋ Pindah',
    hint: 'Seret bagian untuk memindah' },
  { id: 'erase', key: '9', label: '🧹 Hapus',
    hint: 'Klik bagian untuk menghapus' },
  { id: 'balloon', key: '0', label: '🎈 Balon',
    hint: 'Klik untuk lepaskan balon — mengangkat beban ringan!' },
];

export function createInput(canvas, world, state, hooks) {
  const input = {
    tool: 'beam',
    mouse: { x: 0, y: 0, down: false },
    dragStart: null, // {x, y} awal seretan bambu/tali
    grabbed: null, // butir yang sedang diseret (alat Pindah)
    grabbedPart: null, // seluruh bagian yang diseret
    eraseHover: null,
  };

  // Koordinat layar -> koordinat dunia (canvas 1280x720 logis).
  function toWorld(e) {
    const r = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - r.left) * (canvas.width / r.width),
      y: (e.clientY - r.top) * (canvas.height / r.height),
    };
  }

  function spawnAt(tool, x, y) {
    let part = null;
    if (tool === 'crate') part = makeCrate(world, x, y);
    else if (tool === 'barrel') part = makeBarrel(world, x, y);
    else if (tool === 'durian' || tool === 'manggis' || tool === 'rambutan') {
      part = makeFruit(world, x, y, tool);
    } else if (tool === 'balloon') {
      part = makeBalloon(world, x, y);
    }
    if (!part) return;
    state.builtParts++;
    playPlace();
    hooks.onSpawn?.(part);
  }

  function beginDrag(p) {
    if (input.tool === 'beam' || input.tool === 'rope') {
      input.dragStart = p;
      return;
    }
    if (input.tool === 'move') {
      const hit = partAt(world, p.x, p.y, 40);
      if (hit) {
        input.grabbed = hit;
        input.grabbedPart = partPoints(world, hit);
        playPickup();
      }
      return;
    }
    if (input.tool === 'erase') {
      const hit = partAt(world, p.x, p.y, 40);
      if (hit) {
        const pts = partPoints(world, hit);
        removePoints(world, pts);
        hooks.onErase?.(pts.length);
        playPlace();
      }
      return;
    }
    spawnAt(input.tool, p.x, p.y);
  }

  function movePointer(p) {
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    if (input.tool === 'erase') input.eraseHover = partAt(world, p.x, p.y, 40);
    const grabbed = input.grabbed;
    if (!grabbed) return;
    // Seret: tarik butir yang dipegang ke arah kursor (pegas kuat),
    // dan bawa serta butir lain dari bagian yang sama (geser utuh).
    const dx = p.x - grabbed.x;
    const dy = p.y - grabbed.y;
    grabbed.px = grabbed.x - dx * 0.35;
    grabbed.py = grabbed.y - dy * 0.35;
    grabbed.x += dx * 0.35;
    grabbed.y += dy * 0.35;
    if (input.grabbedPart) {
      for (const other of input.grabbedPart) {
        if (other === grabbed) continue;
        other.x += dx * 0.12;
        other.y += dy * 0.12;
        other.px += dx * 0.12;
        other.py += dy * 0.12;
      }
    }
  }

  function endDrag() {
    input.mouse.down = false;
    if (input.dragStart) {
      const a = input.dragStart;
      const b = { x: input.mouse.x, y: input.mouse.y };
      let part = null;
      if (input.tool === 'beam') part = makeBeam(world, a.x, a.y, b.x, b.y);
      else if (input.tool === 'rope') part = makeRope(world, a.x, a.y, b.x, b.y);
      if (part) {
        state.builtParts++;
        playPlace();
        hooks.onSpawn?.(part);
      }
      input.dragStart = null;
    }
    input.grabbed = null;
    input.grabbedPart = null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const p = toWorld(e);
    input.mouse.x = p.x;
    input.mouse.y = p.y;
    input.mouse.down = true;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Abaikan: tanpa capture, pointerup tetap sampai ke canvas.
    }
    beginDrag(p);
  });

  canvas.addEventListener('pointermove', (e) => movePointer(toWorld(e)));
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (e) => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    const tool = TOOLS.find((t) => t.key === e.key);
    if (tool) {
      input.tool = tool.id;
      hooks.onTool?.(tool.id);
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'g') {
      triggerQuake(world, 1, 1.4);
      playQuake();
      hooks.onQuake?.();
    }
    if (k === 'a') {
      triggerWind(world, Math.random() < 0.5 ? -1 : 1, 900, 2.2);
      playWind();
      hooks.onWind?.();
    }
    if (k === 'c') hooks.onClear?.();
    if (k === 'm') hooks.onMute?.();
    if (k === 'h') hooks.onHelp?.();
  });

  return input;
}
