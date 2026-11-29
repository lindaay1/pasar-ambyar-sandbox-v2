// main.ts — Pasar Ambyar: serahkan game ke make.fun (Node 22, stdlib saja).
// Menyalin game/ dan screenshots/ dari repo ini ke /output (atau ke
// MAKEFUN_OUTPUT_DIR di luar grader), lalu menulis /output/dossier.json
// memakai library kit vendor/makefun-game.ts.
// Coba lokal:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Bersihkan output lama supaya dua run berurutan menghasilkan byte yang sama.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// Batas dossier mengikuti gate (lihat RULES.txt): teks 160 KiB, maks 4
// screenshot @ 256 KiB, game/ maks 993 entri & 48 MiB, path maks 1000 byte.
const DOSSIER_LIMITS = {
  game_max_bytes: 50331648,
  game_max_files: 993,
  game_path_max_bytes: 1000,
  screenshots: { max: 4, max_bytes: 262144 },
  text_max_bytes: 163840,
};

try {
  const dossier = buildDossier(outDir, DOSSIER_LIMITS);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  console.log('Pasar Ambyar: dossier.json ditulis ke ' + outDir);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier ditolak: ' + err.message);
  process.exitCode = 1;
}
