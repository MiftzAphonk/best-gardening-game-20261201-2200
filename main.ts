// Verdant Hollow — the entry program (Node 22, standard library only).
// It hands the game in: copies game/ and screenshots/ from beside this file
// to /output (or $MAKEFUN_OUTPUT_DIR outside the grader) and writes
// /output/dossier.json with the vendored make.fun library, which is the
// summary the judge reads. Run it locally to check the entry first:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// rest refuse an entry the scorer would refuse (too many screenshots or one
// over 256 KiB; game/ over 993 files or 48 MiB in all, or a path over 1000
// bytes: game/ counts beside /output's own 1000-entry cap, its screenshots/
// and dossier.json).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the copied tree, one line each.
 * buildDossier itself stops at the first, so this walks the whole tree and
 * reports all of them at once. Reads only directory listings and file sizes,
 * plus the first bytes of each screenshot.
 */
function listRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  // game/: plain files and directories only, within the count and size caps.
  let entries = 0;
  let totalBytes = 0;
  let indexBytes: number | null = null;
  const walk = (path: string, rel: string): void => {
    let items;
    try {
      items = readdirSync(path, { withFileTypes: true });
    } catch {
      found.push(`dossier: game/${rel} cannot be read`);
      return;
    }
    for (const item of items) {
      const childRel = rel === '' ? item.name : `${rel}/${item.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        found.push(`dossier cap: game/${childRel} is a path over ${caps.game_path_max_bytes} bytes`);
      }
      const childPath = join(path, item.name);
      if (item.isDirectory()) {
        walk(childPath, childRel);
      } else if (item.isFile()) {
        const size = lstatSync(childPath).size;
        totalBytes += size;
        if (childRel === 'index.html') indexBytes = size;
      } else {
        found.push(`dossier: game/${childRel} is a link or special file (game/ holds plain files only)`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('dossier: game/ is missing (it holds the game, its index.html at its root)');
  } else {
    walk(gameDir, '');
    if (entries > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${entries} files and directories (max ${caps.game_max_files})`);
    }
    if (totalBytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${totalBytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (indexBytes === null) found.push('dossier: game/index.html is missing');
    else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${indexBytes} bytes (max 1048576)`);
  }

  // screenshots/: 3 or 4 PNG or JPEG files, each within the size cap.
  if (!existsSync(shotsDir)) {
    found.push('dossier: screenshots/ is missing (it holds your screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) {
      found.push(`dossier cap: screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
    }
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, not starting with . or -`);
      }
      const path = join(shotsDir, name);
      const bytes = lstatSync(path).size;
      if (bytes > caps.screenshots.max_bytes) {
        found.push(`dossier cap: screenshots/${name} is ${bytes} bytes (max ${caps.screenshots.max_bytes})`);
      }
      const head = readFileSync(path).subarray(0, 8);
      const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
      }
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
