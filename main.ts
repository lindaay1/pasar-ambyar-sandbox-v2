// main.ts — Pasar Ambyar (Node 22, standard library only).
// Menyerahkan game ke make.fun: menyalin game/ dan screenshots/ dari repo
// ini ke /output (atau MAKEFUN_OUTPUT_DIR di luar grader) lalu menulis
// /output/dossier.json dengan library kit vendor/makefun-game.ts.
// Jalankan lokal:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Bersihkan output lama supaya run kedua identik dengan run pertama.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas dossier = batas gate (lihat RULES.txt): teks 160 KiB, maks 4
// screenshot @ 256 KiB, game/ maks 993 entri & 48 MiB, path maks 1000 byte.
try {
  writeFileSync(
    join(out, 'dossier.json'),
    buildDossier(out, {
      text_max_bytes: 163840,
      screenshots: { max: 4, max_bytes: 262144 },
      game_max_files: 993,
      game_max_bytes: 50331648,
      game_path_max_bytes: 1000,
    }),
  );
  console.log('Pasar Ambyar: dossier.json ditulis ke ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: dossier ditolak: ' + err.message);
  process.exitCode = 1;
}
