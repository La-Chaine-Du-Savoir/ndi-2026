import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [command, ...extraArgs] = process.argv.slice(2);

if (!command) {
  console.error('Usage: node scripts/run-ng.mjs <build|serve> [...ngArgs]');
  process.exit(1);
}

const rawAssetsDir = (process.env.ASSETS_DIR ?? 'assets').trim().replace(/^\/+|\/+$/g, '');
const assetsDir = rawAssetsDir || 'assets';

if (assetsDir.includes('/') || assetsDir.includes('\\') || assetsDir.includes('..')) {
  console.error(`ASSETS_DIR invalide : "${assetsDir}" (nom de dossier simple attendu dans public/).`);
  process.exit(1);
}

const publicAssetsPath = path.join(rootDir, 'public', assetsDir);
if (!existsSync(publicAssetsPath)) {
  console.error(`Dossier d'assets introuvable : ${publicAssetsPath}`);
  process.exit(1);
}

const ngBin = path.join(rootDir, 'node_modules', '.bin', process.platform === 'win32' ? 'ng.cmd' : 'ng');
const ngArgs = [command, `--define=__ASSETS_DIR__=${JSON.stringify(assetsDir)}`, ...extraArgs];

const result = spawnSync(ngBin, ngArgs, {
  cwd: rootDir,
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  process.exit(result.status ?? 1);
}

// Après un build (hors mode watch), supprime les autres variantes public/assets* de dist/
if (command === 'build' && !extraArgs.includes('--watch')) {
  const distBrowserDir = path.join(rootDir, 'dist', 'ndi2026', 'browser');
  if (existsSync(distBrowserDir)) {
    for (const entry of readdirSync(distBrowserDir, { withFileTypes: true })) {
      if (entry.isDirectory() && /^assets(-|$)/.test(entry.name) && entry.name !== assetsDir) {
        rmSync(path.join(distBrowserDir, entry.name), { recursive: true, force: true });
      }
    }
  }
}
