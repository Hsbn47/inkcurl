// Hands INKCURL in: copies the game and its screenshots to the output directory and writes the judge's dossier.
// Try it here with: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

/** The limits the grader applies, so a problem shows up here first. */
const CAPS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1000,
};

const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function copyIn(folder: string): void {
  cpSync(join(import.meta.dirname, folder), join(output, folder), { recursive: true });
}

mkdirSync(output, { recursive: true });
copyIn('game');
copyIn('screenshots');

try {
  const dossier = join(output, 'dossier.json');
  writeFileSync(dossier, buildDossier(output, CAPS));
  console.log(`INKCURL is ready: ${dossier}, ${statSync(dossier).size} bytes`);
} catch (error) {
  if (!(error instanceof DossierError)) throw error;
  console.error(`The dossier was refused. ${error.message}`);
  process.exitCode = 1;
}
