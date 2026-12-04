#!/usr/bin/env node
import path from 'node:path';
import { scan, applyFixes } from '../src/index.js';
import { RULES } from '../src/rules/index.js';

const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => { const i = args.indexOf(n); return i > -1 ? args[i + 1] : null; };
const targets = args.filter((a, i) => !a.startsWith('-') && !['--rules', '--ignore'].includes(args[i - 1]));

if (flag('-h') || flag('--help')) {
  console.log(`deslop: find and remove the seven AI tells from a website or app

Usage: deslop [path] [options]

  --fix             apply the safe automatic fixes (em dashes, left borders, filler badges)
  --json            machine-readable output
  --rules a,b       only run these rules
  --ignore a,b      skip paths containing these strings
  --list            list the rules
  --exit-zero       always exit 0 (default exits 1 when anything is found)
  -h, --help        this text

Rules: ${RULES.map((r) => r.id).join(', ')}`);
  process.exit(0);
}
if (flag('--list')) {
  for (const r of RULES) console.log(`${r.id.padEnd(18)} ${r.title}\n${' '.repeat(19)}${r.why}\n`);
  process.exit(0);
}

const root = path.resolve(targets[0] || '.');
const rules = opt('--rules')?.split(',');
const ignore = opt('--ignore')?.split(',') || [];
const bad = rules?.filter((r) => !RULES.some((x) => x.id === r));
if (bad?.length) { console.error(`unknown rule: ${bad.join(', ')}`); process.exit(2); }

let result;
try { result = scan(root, { rules, ignore }); } catch (e) { console.error(`deslop: ${e.message}`); process.exit(2); }

let fixed = null;
if (flag('--fix')) {
  fixed = applyFixes(result.findings);
  result = scan(root, { rules, ignore });
}

const { findings } = result;
const byRule = {};
for (const f of findings) byRule[f.rule] = (byRule[f.rule] || 0) + 1;

if (flag('--json')) {
  console.log(JSON.stringify({ root, files: result.files, count: findings.length, byRule, fixed: fixed?.applied ?? 0, findings: findings.map(({ abs, fix, ...f }) => ({ ...f, fixable: !!fix })) }, null, 2));
} else {
  const tty = process.stdout.isTTY || process.env.FORCE_COLOR;
  const c = (n, s) => (tty ? `\x1b[${n}m${s}\x1b[0m` : s);
  const meta = Object.fromEntries(RULES.map((r) => [r.id, r]));
  let current = '';
  for (const f of findings) {
    if (f.file !== current) { console.log(`\n${c(1, f.file)}`); current = f.file; }
    console.log(`  ${c(2, `${f.line}:${f.col}`.padEnd(7))} ${c(33, f.rule.padEnd(17))} ${f.message}${f.fix ? c(32, '  [fixable]') : ''}`);
  }
  if (fixed) console.log(`\n${c(32, `Fixed ${fixed.applied} issue(s) in ${fixed.files.length} file(s).`)}`);
  console.log(`\n${findings.length ? c(31, `${findings.length} AI tell(s)`) : c(32, 'No AI tells found')} in ${result.files} file(s).`);
  for (const [id, n] of Object.entries(byRule)) console.log(`  ${String(n).padStart(3)}  ${meta[id].title}`);
  if (findings.length) console.log(`\nRun with --list for why each one matters${findings.some((f) => f.fix) ? ', --fix for the automatic fixes' : ''}.`);
}
process.exitCode = findings.length && !flag('--exit-zero') ? 1 : 0;
