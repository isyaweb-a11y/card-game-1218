// Panen Raya — hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html plus its ES
// modules; it loads nothing from the network). This program copies game/
// and screenshots/ into the output directory and writes dossier.json there
// with the vendored make.fun library, which is the summary the judge
// reads. The grader runs it twice in a fresh container with /output
// writable; locally, MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Everything it writes is a byte-for-byte copy of files in this repository
// plus the dossier the library derives from them, so both runs agree.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: at most 4 screenshots of 256 KiB, a
// game/ tree of at most 993 entries and 48 MiB, paths up to 1000 bytes,
// and a dossier text of 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// Fail loudly and early, before anything is copied, if the entry on disk
// is not the shape the bounty asks for: a game page, and 3 or 4
// screenshots each within the 256 KiB cap. The library would refuse the
// dossier anyway; naming the problem here is kinder when running locally.
function preflight(): string[] {
  const problems: string[] = [];
  if (!existsSync(join(repoRoot, 'game', 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(repoRoot, 'screenshots');
  const shots = existsSync(shotsDir)
    ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
    : [];
  if (shots.length < 3 || shots.length > 4) {
    problems.push(`screenshots/ holds ${shots.length} images, the bounty wants 3 or 4`);
  }
  for (const name of shots) {
    const bytes = statSync(join(shotsDir, name)).size;
    if (bytes > caps.screenshots!.max_bytes!) {
      problems.push(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
    }
  }
  return problems;
}

function handIn(): void {
  const problems = preflight();
  if (problems.length > 0) {
    for (const problem of problems) console.error(`Panen Raya preflight: ${problem}`);
    process.exitCode = 1;
    return;
  }
  mkdirSync(outputDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(outputDir, 'game'), { recursive: true });
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  const shots = join(repoRoot, 'screenshots');
  if (existsSync(shots)) {
    cpSync(shots, join(outputDir, 'screenshots'), { recursive: true });
  }
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, 'dossier.json'), dossier);
  const handed = readdirSync(join(outputDir, 'screenshots')).sort();
  console.log(
    `Panen Raya: ${handed.length} screenshots (${handed.join(', ')}), `
    + `dossier.json ${Buffer.byteLength(dossier)} bytes.`,
  );
}

try {
  handIn();
  if (!process.exitCode) {
    console.log('Panen Raya handed in: game/, screenshots/ and dossier.json written.');
  }
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Panen Raya refused by the dossier caps: ${err.message}`);
    console.error('Fix the named file, then run again locally with MAKEFUN_OUTPUT_DIR set.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
