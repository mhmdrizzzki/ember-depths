// main.ts — Ember Depths' hand-in program: Node 22.18 or later, the standard library only, nothing to
// install and no build step. The game itself is the static files under game/ (game/index.html and its
// ES modules, drawn on one canvas, loaded offline with no network request). This program copies game/
// and screenshots/ from beside this file into the output directory and writes out/dossier.json — the
// summary an AI judge reads — using the vendored make.fun library, byte for byte as the library writes
// it. Both runs of this program write the same bytes, so the hand-in is reproducible.
//
// Serve the game while building it with `node serve.ts` and open http://localhost:8080 to play it.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's own caps for this bounty (its gate.json): only text_max_bytes shapes the dossier's
// bytes; the rest refuse an entry the scorer would refuse, so a local run fails where the scorer would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Counts the regular files under a directory and their total bytes, for the hand-in log line. */
function countTree(dir: string): { files: number; bytes: number } {
  let files = 0;
  let bytes = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop() as string;
    for (const entry of readdirSync(current, { withFileTypes: true })) {
      const path = join(current, entry.name);
      if (entry.isDirectory()) stack.push(path);
      else if (entry.isFile()) { files += 1; bytes += statSync(path).size; }
    }
  }
  return { files, bytes };
}

/** A byte count as a short human string, for the log line. */
function human(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KiB`;
  return `${(n / (1024 * 1024)).toFixed(2)} MiB`;
}

// The whole of game/ and screenshots/ beside this file are the entry: copy them, then describe them.
mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const game = countTree(join(outDir, 'game'));
  const shots = countTree(join(outDir, 'screenshots'));
  console.log(`Ember Depths handed in: game/ ${game.files} files, ${human(game.bytes)}; screenshots/ ${shots.files} files, ${human(shots.bytes)}; dossier.json ${human(dossier.byteLength)}.`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; say which file and which cap it was over.
  console.error(`Ember Depths: no dossier.json written — the hand-in was refused: ${err.message}`);
  process.exitCode = 1;
}
