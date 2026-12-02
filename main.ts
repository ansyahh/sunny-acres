// Sunny Acres — make.fun entry program (Node 22, standard library only).
//
// The game lives in game/ next to this file: plain static files that a
// desktop browser opens offline (game/index.html plus its classic scripts,
// no libraries, no network requests). This program is the hand-in step: it
// copies game/ and screenshots/ into the grader's output directory and
// writes dossier.json there, the summary the AI judge reads, using the
// vendored make.fun library in vendor/makefun-game.ts.
//
// Run it locally with MAKEFUN_OUTPUT_DIR standing in for /output:
//   rm -rf out && mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// (Node 22.18 or later. The file is a TypeScript module; run it with a
// TypeScript-aware runner, e.g. node --experimental-strip-types, or the
// toolchain the kit documents.)

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

// Where the game and the screenshots live (beside this file) and where the
// hand-in goes (the grader's /output, or MAKEFUN_OUTPUT_DIR when testing).
const repoRoot = resolve(fileURLToPath(new URL('.', import.meta.url)));
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's caps for this bounty (from the kit's reference/gate.json):
// at most 163,840 bytes of source text in the dossier, 4 screenshots of at
// most 256 KiB each, game/ at most 993 entries and 48 MiB, and no path
// under game/ longer than 1,000 bytes. Anything over a cap is a refusal,
// and the entry is not handed in.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// --- 1. The inputs have to be there before anything is copied. -----------

const gameDir = join(repoRoot, 'game');
const shotsDir = join(repoRoot, 'screenshots');
if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing — the page a browser opens has to be at game/\'s root.');
}
if (!existsSync(shotsDir)) fail('screenshots/ is missing — it holds the game\'s screenshots, the first by name the cover.');

const shotNames = readdirSync(shotsDir)
  .filter((name) => !name.startsWith('.') && lstatSync(join(shotsDir, name)).isFile())
  .sort();
if (shotNames.length < 3 || shotNames.length > 4) {
  fail(`screenshots/ holds ${shotNames.length} images; this bounty wants 3 or 4.`);
}

// --- 2. Copy the game and the screenshots into the output directory. -----

mkdirSync(outDir, { recursive: true });
mkdirSync(join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
cpSync(gameDir, join(outDir, 'game'), { recursive: true });
cpSync(shotsDir, join(outDir, 'screenshots'), { recursive: true });

// --- 3. Build the dossier the judge reads. -------------------------------

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  // buildDossier stops at the first thing it refuses, so audit the output
  // directory ourselves and list every problem, then exit without a
  // dossier. A local run is where this is read; the grader keeps a run's
  // output from you.
  const problems = auditOutput(outDir);
  console.error(`main.ts: no dossier.json written — buildDossier refuses this entry (${problems.length} problem${problems.length === 1 ? '' : 's'}):`);
  for (const problem of problems) console.error(`  ${problem}`);
  console.error(`(buildDossier stopped at the first it met: ${error.message})`);
  process.exit(1);
}

console.log(`main.ts: handed in game/ (${shotNames.length} screenshots) + dossier.json to ${outDir}`);

// --- Audit: every refusal buildDossier could make, one line each. ---------
//
// Walks the output directory the way buildDossier walks it: game/ as a
// tree of plain files and directories, screenshots/ as image files by
// name. Only directory listings and each screenshot's first bytes are
// read, so this stays cheap.

function auditOutput(dir: string): string[] {
  const problems: string[] = [];
  const pretty = (n: number): string => n.toLocaleString('en-US');

  // game/: plain files only, within the entry and byte caps, index.html
  // present and within its own cap, no path over the path cap.
  const treeRoot = join(dir, 'game');
  let entries = 0;
  let totalBytes = 0;
  const largest: Array<{ path: string; bytes: number }> = [];
  const walk = (relative: string): void => {
    let listing;
    try {
      listing = readdirSync(relative === '' ? treeRoot : join(treeRoot, relative), { withFileTypes: true });
    } catch {
      problems.push(`dossier: game/${relative === '' ? '' : `${relative}/`} cannot be read`);
      return;
    }
    for (const entry of listing) {
      const relPath = relative === '' ? entry.name : `${relative}/${entry.name}`;
      if (Buffer.byteLength(relPath) > GAME_PATH_MAX_BYTES) {
        problems.push(`dossier cap: game/${relPath} is a path of ${pretty(Buffer.byteLength(relPath))} bytes (max ${pretty(GAME_PATH_MAX_BYTES)})`);
      }
      entries += 1;
      const full = join(treeRoot, relPath);
      const stat = lstatSync(full);
      if (stat.isDirectory()) walk(relPath);
      else if (stat.isFile()) {
        totalBytes += stat.size;
        largest.push({ path: relPath, bytes: stat.size });
      } else {
        problems.push(`dossier: game/${relPath} is a symbolic link or special file (game/ holds plain files and directories only)`);
      }
    }
  };
  if (!existsSync(treeRoot)) {
    problems.push('dossier: game/ is missing or not a directory');
  } else {
    walk('');
    if (entries > caps.game_max_files) {
      problems.push(`dossier cap: game/ has ${pretty(entries)} files and directories (max ${pretty(caps.game_max_files)})`);
    }
    if (totalBytes > caps.game_max_bytes) {
      largest.sort((a, b) => b.bytes - a.bytes);
      const top = largest.slice(0, 3).map((f) => `game/${f.path} (${pretty(f.bytes)} bytes)`).join(', ');
      problems.push(`dossier cap: game/'s files come to ${pretty(totalBytes)} bytes (max ${pretty(caps.game_max_bytes)}); the largest: ${top}`);
    }
    const index = join(treeRoot, 'index.html');
    if (!existsSync(index)) problems.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) {
      problems.push(`dossier cap: game/index.html is ${pretty(lstatSync(index).size)} bytes (max ${pretty(INDEX_HTML_MAX_BYTES)})`);
    }
  }

  // screenshots/: 3 to 4 images, each within the byte cap, each a whole
  // PNG or JPEG, each name letters, digits and . _ - only.
  const shotsRoot = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(shotsRoot)) {
    problems.push('dossier: screenshots/ is missing or not a directory');
  } else {
    const names = readdirSync(shotsRoot)
      .filter((name) => !name.startsWith('.') && lstatSync(join(shotsRoot, name)).isFile())
      .sort();
    if (names.length === 0) problems.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (names.length > maxShots) {
      problems.push(`dossier cap: screenshots/ has ${pretty(names.length)} files (max ${pretty(maxShots)}): ${names.join(', ')}`);
    }
    const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of names) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const file = join(shotsRoot, name);
      if (lstatSync(file).size > maxShotBytes) {
        problems.push(`dossier cap: screenshots/${name} is ${pretty(lstatSync(file).size)} bytes (max ${pretty(maxShotBytes)})`);
      }
      const head = readFileSync(file).subarray(0, 8);
      const isPng = head.equals(pngMagic);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) {
        problems.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  return problems;
}
