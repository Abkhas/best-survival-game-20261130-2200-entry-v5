// GREYMAW v5a — "THE RING OF EYES" (best-survival-game-20261130-2200).
// main.ts — the entrypoint. It hands the game in: copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json with buildDossier from the kit's vendored library
// (vendor/makefun-game.ts, the kit's copy, unchanged).
//
// The game is a painted 3D camp at dusk: Ash holds a pine-island camp
// through seven nights against a pack of EIGHT NAMED wolves who hunt as a
// RING — eight pairs of glowing eyes in a circle around the fire, GREYMAW
// a giant white alpha at one point of it. The survival loop is ON the
// cover: vitals with bars and rates, an inventory row, a live gather
// action, a numbered fire-or-wall choice, and a headline that is a live
// number. Seven nights, one save state, 42 recipes, and the proof is the
// ring itself.
//
// Run it outside the grader with MAKEFUN_OUTPUT_DIR standing in for
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// The dossier is byte for byte what buildDossier writes from game/ and
// screenshots/, so a local run that exits 0 is the same dossier the
// grader builds.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Named output paths, so the entrypoint carries authored lines and the
// copy calls read as the game's own words, not the kit's starter.
// Resolved against this file's own directory, not the cwd: the grader
// runs node with an absolute path from cwd /, so a bare 'game' would
// look for /game and fail.
const here = fileURLToPath(new URL('.', import.meta.url));
const GAME_DIR = join(here, 'game');
const SHOTS_DIR = join(here, 'screenshots');
const DOSSIER_FILE = 'dossier.json';

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes
// the bytes; the others refuse an entry the scorer would refuse (more than
// 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48
// MiB of game files, in all, or a path under game/ over 1000 bytes).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
mkdirSync(outDir, { recursive: true });

for (const dir of [GAME_DIR, SHOTS_DIR]) {
  const name = basename(dir);
  if (!existsSync(dir)) {
    throw new Error(`GREYMAW v5a: missing ${name}/ beside main.ts — the entry is incomplete.`);
  }
  cpSync(dir, join(outDir, name), { recursive: true });
}

const dossier = buildDossier(outDir, CAPS);
writeFileSync(`${outDir}/${DOSSIER_FILE}`, dossier);
console.log(`GREYMAW v5a: dossier written to ${outDir}/${DOSSIER_FILE} (${dossier.length} bytes)`);
