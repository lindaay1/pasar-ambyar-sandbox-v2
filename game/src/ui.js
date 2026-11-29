// ui.js — Toolbar & HUD Pasar Ambyar (DOM di atas canvas).
// Toolbar bawah: 9 alat + tombol aksi (Gempa, Angin, Contoh, Bersihkan).
// Semua teks antarmuka berbahasa Indonesia — pasar sore yang ramah.
// HUD atas: tinggi menara, jumlah bagian, status kokoh, daftar tantangan,
// banner pesan tengah layar, dan panel bantuan.

import { TOOLS } from './input.js';

const HELP_HTML = [
  '<div class="help-card">',
  '  <h2>🎪 Cara Main — Pasar Ambyar</h2>',
  '  <p>Bangun menara setinggi mungkin dari bambu, peti, dan buah di pasar.',
  '  Menara yang tetap berdiri setelah <b>gempa</b> dan <b>angin</b> itulah juaranya.</p>',
  '  <ul>',
  '    <li><b>🎋 Bambu (1):</b> seret untuk pasang ruas bambu — sambung ujung ke ujung biar kuat.</li>',
  '    <li><b>📦 Peti (2) / 🛢️ Tong (6):</b> klik untuk letakkan, jadi fondasi &amp; pemberat.</li>',
  '    <li><b>Durian (3) / Manggis (4) / Rambutan (5):</b> klik untuk jatuhkan buah ke menara.</li>',
  '    <li><b>🪢 Tali (7):</b> seret dari titik gantung untuk mengikat.</li>',
  '    <li><b>🎈 Balon (0):</b> klik untuk lepaskan balon — talinya mengikat bagian terdekat &amp; mengangkat beban ringan!</li>',
  '    <li><b>✋ Pindah (8):</b> seret bagian untuk menggeser. <b>🧹 Hapus (9):</b> klik bagian.</li>',
  '    <li><b>G:</b> gempa &nbsp; <b>A:</b> angin &nbsp; <b>C:</b> bersihkan &nbsp; <b>M:</b> bisu</li>',
  '  </ul>',
  '  <p class="help-tip">Tips: segitiga bambu paling kuat. Durian berat — jangan taruh di puncak kalau belum kokoh! Balon bisa mengangkat manggis &amp; rambutan, tapi tidak kuat mengangkat peti.</p>',
  '  <button id="help-close">Mulai Membangun →</button>',
  '</div>',
].join('\n');

function hudHTML() {
  return [
    '<div class="hud-left">',
    '  <div class="title">🎪 PASAR AMBYAR</div>',
    '  <div class="subtitle">Sandbox fisika pasar tradisional</div>',
    '</div>',
    '<div class="hud-right">',
    '  <div class="meter"><span class="meter-label">Menara tertinggi</span><span id="height" class="meter-value">0,0 m</span></div>',
    '  <div class="meter"><span class="meter-label">Bagian dipasang</span><span id="parts" class="meter-value">0</span></div>',
    '  <div class="meter"><span class="meter-label">Stabil</span><span id="stable" class="meter-value">—</span></div>',
    '</div>',
  ].join('\n');
}

function toolbarHTML() {
  const toolsHtml = TOOLS.map((t) =>
    `<button class="tool" data-tool="${t.id}" title="${t.hint} (tombol ${t.key})">${t.label}<span class="key">${t.key}</span></button>`).join('');
  return [
    `<div class="tools">${toolsHtml}</div>`,
    '<div class="actions">',
    '  <button id="btn-quake" title="Guncang pasar! (G)">🌋 Gempa</button>',
    '  <button id="btn-wind" title="Hembuskan angin (A)">💨 Angin</button>',
    '  <button id="btn-demo" title="Bangun contoh menara pasar">🏗️ Contoh</button>',
    '  <button id="btn-clear" title="Bersihkan semua (C)">🧹 Bersihkan</button>',
    '  <button id="btn-help" title="Bantuan (H)">❓</button>',
    '  <button id="btn-mute" title="Bisu (M)">🔊</button>',
    '</div>',
  ].join('\n');
}

export function buildUI(root, callbacks) {
  const hud = document.createElement('div');
  hud.id = 'hud';
  hud.innerHTML = hudHTML();
  root.appendChild(hud);

  const challenges = document.createElement('div');
  challenges.id = 'challenges';
  challenges.innerHTML = '<div class="ch-title">🎯 Tantangan</div><ul id="challenge-list"></ul>';
  root.appendChild(challenges);

  const banner = document.createElement('div');
  banner.id = 'banner';
  root.appendChild(banner);

  const help = document.createElement('div');
  help.id = 'help';
  help.innerHTML = HELP_HTML;
  root.appendChild(help);

  const toolbar = document.createElement('div');
  toolbar.id = 'toolbar';
  toolbar.innerHTML = toolbarHTML();
  root.appendChild(toolbar);

  toolbar.querySelectorAll('.tool').forEach((btn) => {
    btn.addEventListener('click', () => callbacks.onTool(btn.dataset.tool));
  });
  toolbar.querySelector('#btn-quake').addEventListener('click', callbacks.onQuake);
  toolbar.querySelector('#btn-wind').addEventListener('click', callbacks.onWind);
  toolbar.querySelector('#btn-demo').addEventListener('click', callbacks.onDemo);
  toolbar.querySelector('#btn-clear').addEventListener('click', callbacks.onClear);
  toolbar.querySelector('#btn-help').addEventListener('click', callbacks.onHelp);
  toolbar.querySelector('#btn-mute').addEventListener('click', callbacks.onMute);
  help.querySelector('#help-close').addEventListener('click', () => { help.classList.add('hidden'); });

  return { hud, challenges, banner, help, toolbar };
}

function refreshMeters(state) {
  const heightEl = document.getElementById('height');
  if (heightEl) {
    heightEl.textContent = `${state.score.toFixed(1).replace('.', ',')} m`;
  }
  const partsEl = document.getElementById('parts');
  if (partsEl) partsEl.textContent = String(state.builtParts);
  const stableEl = document.getElementById('stable');
  if (stableEl) {
    stableEl.textContent = state.standing
      ? `Kokoh ${Math.floor(state.stableTime)} dtk`
      : '—';
    stableEl.classList.toggle('ok', state.standing);
  }
}

function refreshChallengeList(state) {
  const list = document.getElementById('challenge-list');
  if (!list) return;
  list.innerHTML = state.challenges.map((challenge) => {
    const mark = challenge.done ? '✅' : '⬜';
    const cls = challenge.done ? 'done' : '';
    return `<li class="${cls}">${mark} ${challenge.text}</li>`;
  }).join('');
}

function refreshBanner(state) {
  const banner = document.getElementById('banner');
  if (!banner) return;
  if (state.messageTime > 0) {
    banner.textContent = state.message;
    banner.classList.add('show');
  } else {
    banner.classList.remove('show');
  }
}

function refreshToolButtons(input) {
  // Tandai alat aktif + tampilkan hint-nya.
  document.querySelectorAll('.tool').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === input.tool);
  });
  const hint = TOOLS.find((t) => t.id === input.tool);
  const hintEl = document.getElementById('tool-hint');
  if (hintEl && hint) hintEl.textContent = hint.hint;
}

export function refreshUI(ui, state, input) {
  refreshMeters(state);
  refreshChallengeList(state);
  refreshBanner(state);
  refreshToolButtons(input);
}
