import fs from 'node:fs';
import path from 'node:path';
import { RULES } from './rules/index.js';
import { lineStarts, makeCommentChecker, MARKUP, STYLE, SCRIPT } from './util.js';

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', '.next', '.nuxt', '.svelte-kit', '.output', 'coverage', 'vendor', '.turbo', '.cache', 'out', '__pycache__', '.venv', 'venv', 'target', '.vercel']);
const MAX_BYTES = 600 * 1024;

// Plain names and folders from .deslopignore and .gitignore (no globs, no negations) become path-segment matches.
function ignoreList(root) {
  const out = [];
  for (const name of ['.deslopignore', '.gitignore']) {
    let t;
    try { t = fs.readFileSync(path.join(root, name), 'utf8'); } catch { continue; }
    for (const line of t.split('\n')) {
      const l = line.trim().replace(/^\//, '').replace(/\/$/, '');
      if (!l || /^[#!]/.test(l) || /[*?[\]]/.test(l)) continue;
      out.push(l);
    }
  }
  return out;
}

export function walk(root, { ignore = [] } = {}) {
  const files = [];
  const stat = fs.statSync(root);
  if (stat.isFile()) return [root];
  const segs = ignoreList(root);
  const rec = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (e.name.startsWith('.') && e.name !== '.') { if (e.isDirectory()) continue; }
      const full = path.join(dir, e.name);
      const rel = path.relative(root, full);
      if (ignore.some((g) => rel.includes(g))) continue;
      if (segs.some((g) => rel === g || rel.startsWith(g + path.sep) || rel.split(path.sep).includes(g))) continue;
      if (e.isDirectory()) { if (!SKIP_DIRS.has(e.name)) rec(full); continue; }
      if (!e.isFile()) continue;
      const ext = path.extname(e.name).toLowerCase();
      if (!(MARKUP.has(ext) || STYLE.has(ext) || SCRIPT.has(ext))) continue;
      if (/\.min\.|\.d\.ts$|\.test\.|\.spec\.|\.stories\./.test(e.name)) continue;
      if (fs.statSync(full).size > MAX_BYTES) continue;
      files.push(full);
    }
  };
  rec(root);
  return files.sort();
}

export function scan(root, { rules, ignore } = {}) {
  const active = RULES.filter((r) => !rules || rules.includes(r.id));
  const shared = Object.fromEntries(active.map((r) => [r.id, {}]));
  const findings = [];
  const files = walk(root, { ignore });
  const base = fs.statSync(root).isFile() ? path.dirname(root) : root;
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const ext = path.extname(file).toLowerCase();
    const ctx = { file: path.relative(base, file) || path.basename(file), abs: file, text, ext, starts: lineStarts(text), isComment: makeCommentChecker(text), isMarkup: MARKUP.has(ext), isStyle: STYLE.has(ext), isScript: SCRIPT.has(ext) };
    for (const r of active) {
      if (r.collect) r.collect(ctx, shared[r.id]);
      if (r.check) for (const f of r.check(ctx)) findings.push({ rule: r.id, file: ctx.file, abs: file, ...f });
    }
  }
  for (const r of active) {
    if (!r.finish) continue;
    for (const f of r.finish(shared[r.id])) findings.push({ rule: r.id, abs: path.join(base, f.file), ...f });
  }
  findings.sort((a, b) => a.file.localeCompare(b.file) || a.line - b.line || a.col - b.col);
  return { findings, files: files.length, rules: active };
}

// Apply every non-overlapping fix, last offset first so earlier offsets stay valid.
export function applyFixes(findings) {
  const byFile = new Map();
  for (const f of findings) if (f.fix) (byFile.get(f.abs) || byFile.set(f.abs, []).get(f.abs)).push(f.fix);
  let applied = 0;
  const touched = [];
  for (const [abs, fixes] of byFile) {
    let text = fs.readFileSync(abs, 'utf8');
    fixes.sort((a, b) => b.start - a.start);
    let lastStart = Infinity;
    for (const fx of fixes) {
      let { start, end } = fx;
      if (fx.tidy && fx.text === '') {
        if (text[end] === ' ') end++; else if (text[start - 1] === ' ') start--;
      }
      if (end > lastStart) continue;
      text = text.slice(0, start) + fx.text + text.slice(end);
      lastStart = start;
      applied++;
    }
    fs.writeFileSync(abs, text);
    touched.push(abs);
  }
  return { applied, files: touched };
}
