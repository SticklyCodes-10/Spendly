// Copies the static web app into dist/ (Capacitor's webDir). No bundler needed.
import { cpSync, rmSync, mkdirSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const entries = ['index.html', 'sw.js', 'css', 'js', 'assets'];

rmSync(dist, { recursive: true, force: true });
mkdirSync(dist, { recursive: true });

for (const entry of entries) {
  const from = join(root, entry);
  if (!existsSync(from)) {
    console.error(`Missing required entry: ${entry}`);
    process.exit(1);
  }
  cpSync(from, join(dist, entry), { recursive: true });
}
console.log(`Built Spendly web assets into ${dist}`);
