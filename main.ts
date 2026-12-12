// Emberfall Deck — make.fun entry hand-in (Node 22, standard library only).
//
// The game itself is the static site in game/ (open game/index.html in desktop
// Chrome; it plays fully offline, no build step, no network request). This
// program hands the entry in: it copies game/ and the screenshots into the
// output directory (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and
// writes dossier.json with the vendored make.fun library, exactly as the
// kit's starter does.
//
// One wrinkle: this repository was pushed through a GitHub connector that
// only carries UTF-8 text, so the JPEG screenshots could not travel as
// binary files. They therefore also live in screenshots.b64.json as base64
// text (the exact bytes of the real browser renders). If screenshots/
// already holds the images — e.g. uploaded by hand — those are copied
// as-is; otherwise the base64 copies are decoded byte-for-byte into
// screenshots/ in the output. Either way the dossier is built from the
// same real screenshots.
//
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });

const shotsDir = join(here, 'screenshots');
const shippedShots = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => /\.(png|jpe?g)$/i.test(name))
  : [];
if (shippedShots.length >= 3) {
  cpSync(shotsDir, join(out, 'screenshots'), { recursive: true });
} else {
  const bundle = JSON.parse(readFileSync(join(here, 'screenshots.b64.json'), 'utf8')) as
    Record<string, string>;
  for (const [name, base64] of Object.entries(bundle)) {
    writeFileSync(join(out, 'screenshots', name), Buffer.from(base64, 'base64'));
  }
}

// The scorer's own caps, as in the kit starter: refuse locally what the
// grader would refuse (more than 4 screenshots or one over 256 KiB, an
// oversized game/ tree, and so on) so a local run surfaces problems first.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log('dossier.json written to ' + out);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error('main.ts: no dossier.json written: ' + err.message);
  process.exitCode = 1;
}
