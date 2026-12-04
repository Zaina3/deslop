import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { scan } from '../src/index.js';
import { tmpProject } from './helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const bin = path.join(here, '../bin/deslop.js');
const run = (...a) => spawnSync('node', [bin, ...a], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });

test('exit code is 1 with findings and 0 when clean or --exit-zero', () => {
  assert.equal(run(path.join(here, 'fixtures/slop-app')).status, 1);
  assert.equal(run(path.join(here, 'fixtures/clean-app')).status, 0);
  assert.equal(run(path.join(here, 'fixtures/slop-app'), '--exit-zero').status, 0);
});

test('--json is valid and complete even when large', () => {
  const files = {};
  for (let i = 0; i < 400; i++) files[`p${i}.html`] = '<p>one — two</p>\n'.repeat(20);
  const dir = tmpProject(files);
  const out = run(dir, '--json', '--exit-zero');
  const j = JSON.parse(out.stdout);
  assert.equal(j.count, 8000);
});

test('--fix removes the fixable tells and a second run changes nothing', () => {
  const dir = tmpProject({
    'index.html': '<span class="badge">✨ New</span>\n<p>Fast — simple</p>\n<p>a—b</p>\n',
    'a.css': '.c{border-left:4px solid #3b82f6;border-radius:8px;background:#eef}\n',
    'B.tsx': 'x = <div className="rounded-lg border-l-4 border-blue-500 p-4">y</div>;\n',
  });
  const first = run(dir, '--fix', '--exit-zero');
  assert.match(first.stdout, /Fixed 5 issue/);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.equal(html, '<p>Fast, simple</p>\n<p>a, b</p>\n');
  assert.equal(fs.readFileSync(path.join(dir, 'a.css'), 'utf8'), '.c{border: 1px solid #3b82f6;border-radius:8px;background:#eef}\n');
  assert.equal(fs.readFileSync(path.join(dir, 'B.tsx'), 'utf8'), 'x = <div className="rounded-lg border-blue-500 p-4">y</div>;\n');
  const before = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const second = run(dir, '--fix', '--exit-zero');
  assert.match(second.stdout, /No AI tells found/);
  assert.equal(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), before);
});

test('.deslopignore and .gitignore folders are skipped', () => {
  const dir = tmpProject({ 'src/a.html': '<p>ok</p>', 'vendor-ui/b.html': '<p>x — y</p>', '.deslopignore': 'vendor-ui\n', 'gen/c.html': '<p>x — y</p>', '.gitignore': 'gen/\n' });
  assert.equal(scan(dir).findings.length, 0);
});

test('unknown rule is a usage error', () => {
  assert.equal(run('.', '--rules', 'nope').status, 2);
});
