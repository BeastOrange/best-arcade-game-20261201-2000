// Entry packaging script for LUMEN TIDE (Node 22, standard library only).
// Stages game/ and screenshots/ into an isolated temporary directory, builds dossier.json
// deterministically via ./vendor/makefun-game.ts, and publishes the result to /output
// (or MAKEFUN_OUTPUT_DIR when running locally outside the grader).

import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function populateTree(targetDir: string): void {
  mkdirSync(targetDir, { recursive: true });
  cpSync(join(repoRoot, 'game'), join(targetDir, 'game'), { recursive: true });
  const shotsSrc = join(repoRoot, 'screenshots');
  const shotsDst = join(targetDir, 'screenshots');
  mkdirSync(shotsDst, { recursive: true });
  if (existsSync(shotsSrc)) {
    cpSync(shotsSrc, shotsDst, { recursive: true });
  }
}

function writeDossierFile(targetDir: string): boolean {
  try {
    const dossierBytes = buildDossier(targetDir, CAPS);
    writeFileSync(join(targetDir, 'dossier.json'), dossierBytes);
    return true;
  } catch (err) {
    if (err instanceof DossierError) {
      const limitLabel = err.limit ? ` [${err.limit}]` : '';
      console.error(`main.ts: dossier refused${limitLabel}: ${err.message}`);
      process.exitCode = 1;
      return false;
    }
    throw err;
  }
}

function run(): void {
  let stageDir: string | null = null;
  let stagedOk = false;

  try {
    stageDir = mkdtempSync(join(tmpdir(), 'lumen-tide-stage-'));
    populateTree(stageDir);
    const dossierOk = writeDossierFile(stageDir);
    if (!dossierOk) return;

    mkdirSync(outDir, { recursive: true });
    cpSync(join(stageDir, 'game'), join(outDir, 'game'), { recursive: true });
    cpSync(join(stageDir, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
    cpSync(join(stageDir, 'dossier.json'), join(outDir, 'dossier.json'));
    stagedOk = true;
  } catch (err) {
    console.warn(`main.ts: staging failed (${(err as Error).message}); falling back to direct output`);
  } finally {
    if (stageDir !== null) {
      try {
        rmSync(stageDir, { recursive: true, force: true });
      } catch {
        // Best-effort cleanup of temp staging directory.
      }
    }
  }

  if (!stagedOk && process.exitCode !== 1) {
    populateTree(outDir);
    writeDossierFile(outDir);
  }
}

run();
