// Lantern Lane — Spot the Difference (make.fun entry, Node 22, standard library only).
//
// The playable game lives in game/ as plain static files (index.html plus ES modules,
// no build step, no network). This program hands it in: it copies game/ and
// screenshots/ into the output directory and writes dossier.json there using the
// vendored make.fun library, which is exactly the summary the judge reads.
//
// Local check (MAKEFUN_OUTPUT_DIR stands in for /output outside the grader):
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally with `node serve.ts`, then open http://localhost:8080.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Caps mirror the bounty's gate.json. Only text_max_bytes shapes the dossier bytes;
// the rest make this program refuse locally anything the scorer would refuse later
// (too many or too large screenshots, an oversized game/ tree), so a clean local
// run means the hand-in is clean too.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(out, { recursive: true });
// game/ is the whole entry as far as the player is concerned: index.html, its two
// ES modules, nothing fetched from the network and no build step to reproduce.
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // Byte count is a quick sanity signal: a dossier near the 163840-byte text cap
  // would mean the game source has grown too chatty for the judge to read whole.
  console.log(`dossier.json written (${dossier.length} bytes) to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
