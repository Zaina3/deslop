import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan } from '../src/index.js';
import { tmpProject } from './helpers.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const ids = (r) => [...new Set(r.findings.map((f) => f.rule))].sort();
const one = (files, rule) => scan(tmpProject(files), { rules: [rule] }).findings;

test('slop fixture trips all seven rules', () => {
  const r = scan(path.join(here, 'fixtures/slop-app'));
  assert.deepEqual(ids(r), ['default-inter', 'em-dash', 'empty-badge', 'glass-everything', 'icon-box-trio', 'left-border-card', 'purple-gradient']);
});

test('clean fixture has no findings', () => {
  assert.equal(scan(path.join(here, 'fixtures/clean-app')).findings.length, 0);
});

test('purple gradient: css, tailwind, and single-hue gradients', () => {
  assert.equal(one({ 'a.css': '.h{background:linear-gradient(90deg,#6366f1,#a855f7,#ec4899)}' }, 'purple-gradient').length, 1);
  assert.equal(one({ 'a.css': '.h{background:linear-gradient(to right, indigo, hsl(280 80% 60%))}' }, 'purple-gradient').length, 1);
  assert.equal(one({ 'a.tsx': 'const x = <div className="bg-gradient-to-br from-violet-600 to-indigo-600" />' }, 'purple-gradient').length, 1);
  assert.equal(one({ 'a.css': '.h{background:linear-gradient(#fff,#f2f2f2)}' }, 'purple-gradient').length, 0);
  assert.equal(one({ 'a.css': '.h{background:linear-gradient(#064e3b,#10b981)}' }, 'purple-gradient').length, 0);
  assert.equal(one({ 'a.css': '.h{background:linear-gradient(rgba(0,0,0,.6),transparent)}' }, 'purple-gradient').length, 0);
  assert.equal(one({ 'a.tsx': 'const x = <div className="bg-gradient-to-b from-slate-900 to-slate-800" />' }, 'purple-gradient').length, 0);
  assert.equal(one({ 'a.tsx': 'const x = <div className="bg-gradient-to-br from-indigo-900 via-purple-900 to-slate-900" />' }, 'purple-gradient').length, 0);
});

test('em dash: copy is flagged, comments, logs and placeholders are not', () => {
  assert.equal(one({ 'a.html': '<p>Fast — and simple</p>' }, 'em-dash').length, 1);
  assert.equal(one({ 'a.tsx': 'const a = <p>Fast — and simple</p>;' }, 'em-dash').length, 1);
  assert.equal(one({ 'a.ts': "const a = 'Fast — simple';" }, 'em-dash').length, 1);
  assert.equal(one({ 'a.ts': "// don't — do this\nconst a = 1;" }, 'em-dash').length, 0);
  assert.equal(one({ 'a.ts': '/**\n * a note — here\n */\nconst a = 1;' }, 'em-dash').length, 0);
  assert.equal(one({ 'a.ts': '/*\n a note — here\n*/\nconst a = 1;' }, 'em-dash').length, 0);
  assert.equal(one({ 'a.html': '<!-- note — here -->\n<p>ok</p>' }, 'em-dash').length, 0);
  assert.equal(one({ 'a.ts': "console.log('x — y');" }, 'em-dash').length, 0);
  assert.equal(one({ 'a.tsx': "const v = n === null ? '—' : n;" }, 'em-dash').length, 0);
  assert.equal(one({ 'a.html': '<td>—</td>' }, 'em-dash').length, 0);
  assert.equal(one({ 'a.css': '/* — */ a{color:red}' }, 'em-dash').length, 0);
});

test('left border: tailwind and css, but not thin rules or bare borders', () => {
  assert.equal(one({ 'a.tsx': 'x = <div className="rounded-lg bg-slate-50 p-4 border-l-4 border-blue-500" />' }, 'left-border-card').length, 1);
  assert.equal(one({ 'a.css': '.c{border-left:4px solid #3b82f6;border-radius:8px;background:#eef}' }, 'left-border-card').length, 1);
  assert.equal(one({ 'a.css': '.c{border-left:1px solid #ddd;border-radius:8px}' }, 'left-border-card').length, 0);
  assert.equal(one({ 'a.css': '.nav a{border-left:4px solid red}' }, 'left-border-card').length, 0);
});

test('glass: needs blur plus a see-through light fill, three or more times', () => {
  const g = (n) => Array.from({ length: n }, (_, i) => `.g${i}{background:rgba(255,255,255,.08);backdrop-filter:blur(12px)}`).join('\n');
  assert.equal(one({ 'a.css': g(2) }, 'glass-everything').length, 0);
  assert.equal(one({ 'a.css': g(3) }, 'glass-everything').length, 3);
  const tw = 'x = <><div className="bg-white/10 backdrop-blur-md"/><div className="md:backdrop-blur-lg bg-slate-100/50"/><div className="backdrop-blur border-white/20 bg-white/5"/></>';
  assert.equal(one({ 'a.tsx': tw }, 'glass-everything').length, 3);
  // one glass class applied to several elements counts per element
  assert.equal(one({ 'a.css': '.glass{background:rgba(255,255,255,.06);backdrop-filter:blur(14px)}', 'a.html': '<div class="glass"></div><div class="glass"></div><div class="glass"></div>' }, 'glass-everything').length, 1);
  assert.equal(one({ 'a.css': '.glass{background:rgba(255,255,255,.06);backdrop-filter:blur(14px)}', 'a.html': '<div class="glass"></div>' }, 'glass-everything').length, 0);
  // modal scrims and near-opaque popovers are not glass
  const scrims = 'x = <><div className="fixed inset-0 bg-black/80 backdrop-blur-sm"/><div className="bg-card/95 backdrop-blur-xl"/><div className="bg-black/40 backdrop-blur-sm"/><div className="backdrop-blur"/></>';
  assert.equal(one({ 'a.tsx': scrims }, 'glass-everything').length, 0);
  assert.equal(one({ 'a.css': '.o{background:rgba(0,0,0,.5);backdrop-filter:blur(4px)}\n'.repeat(4) }, 'glass-everything').length, 0);
  // -webkit- twin of the same surface does not count twice
  assert.equal(one({ 'a.css': '.a{background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}\n.b{background:rgba(255,255,255,.1);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px)}' }, 'glass-everything').length, 0);
});

test('default Inter: only when it is the whole type system', () => {
  assert.equal(one({ 'a.css': "body{font-family:'Inter',sans-serif}" }, 'default-inter').length, 1);
  assert.equal(one({ 'a.css': "body{font-family:'Inter',sans-serif} h1{font-family:'Fraunces',serif}" }, 'default-inter').length, 0);
  assert.equal(one({ 'layout.tsx': "import { Inter } from 'next/font/google';\nconst f = Inter({ subsets: ['latin'] });" }, 'default-inter').length, 1);
  assert.equal(one({ 'layout.tsx': "import { Inter, Fraunces } from 'next/font/google';" }, 'default-inter').length, 0);
  assert.equal(one({ 'a.css': 'body{font-family:system-ui,sans-serif}' }, 'default-inter').length, 0);
  assert.equal(one({ 'a.css': 'body{font-family:var(--font-sans)}' }, 'default-inter').length, 0);
});

test('empty badge: filler and empty pills, not real labels or containers', () => {
  assert.equal(one({ 'a.html': '<span class="badge">New</span>' }, 'empty-badge').length, 1);
  assert.equal(one({ 'a.html': '<span class="badge"></span>' }, 'empty-badge').length, 1);
  assert.equal(one({ 'a.html': '<div class="pill">✨ Introducing Acme 2.0</div>' }, 'empty-badge').length, 1);
  assert.equal(one({ 'a.tsx': 'x = <span className="inline-flex rounded-full bg-white/10 px-3 py-1 text-xs">✨ AI-powered</span>' }, 'empty-badge').length, 1);
  assert.equal(one({ 'a.html': '<span class="badge">Sold out</span>' }, 'empty-badge').length, 0);
  assert.equal(one({ 'a.tsx': 'x = <Badge className="rounded-full text-xs">{icon}{label}</Badge>' }, 'empty-badge').length, 0);
  assert.equal(one({ 'a.html': '<span class="badge">3 unread</span>' }, 'empty-badge').length, 0);
  assert.equal(one({ 'a.html': '<div class="pill-group"><div class="pill">Fast</div></div>' }, 'empty-badge').length, 0);
});

test('icon-box trio: needs the three-up grid and three icons', () => {
  const svg = '<div class="f"><svg/><h3>A</h3></div>\n';
  assert.equal(one({ 'a.html': `<div class="grid grid-cols-3">\n${svg}${svg}${svg}</div>` }, 'icon-box-trio').length, 1);
  assert.equal(one({ 'a.html': `<div class="grid grid-cols-3">\n<div>a</div><div>b</div><div>c</div></div>` }, 'icon-box-trio').length, 0);
  assert.equal(one({ 'a.html': `<div class="grid grid-cols-2">\n${svg}${svg}${svg}</div>` }, 'icon-box-trio').length, 0);
});

test('rules ignore commented-out code', () => {
  assert.equal(one({ 'a.css': '/* .c{border-left:4px solid red;border-radius:8px} */\n// border-left: 4px solid red; border-radius: 4px' }, 'left-border-card').length, 0);
  assert.equal(one({ 'a.css': '/* .h{background:linear-gradient(#6366f1,#a855f7)} */' }, 'purple-gradient').length, 0);
  const g = '/* .g{background:rgba(255,255,255,.1);backdrop-filter:blur(8px)} */\n'.repeat(4);
  assert.equal(one({ 'a.css': g }, 'glass-everything').length, 0);
});
