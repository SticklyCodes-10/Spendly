import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = join(fileURLToPath(new URL('.', import.meta.url)), '..');
const dist = join(root, 'dist');

test('production build creates the website files required for hosting', () => {
  const build = spawnSync(process.execPath, ['scripts/build.js'], {
    cwd: root,
    encoding: 'utf8'
  });

  assert.equal(build.status, 0, build.stderr || build.stdout);
  assert.ok(existsSync(join(dist, 'index.html')), 'dist/index.html should exist');

  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  assert.match(html, /Spendly|<html/i, 'built HTML should contain the app document');
  assert.ok(existsSync(join(dist, 'js', 'main.js')), 'main application script should be copied');
  assert.ok(existsSync(join(dist, 'css')), 'application styles should be copied');
  assert.ok(existsSync(join(dist, 'sw.js')), 'service worker should be copied');
});
