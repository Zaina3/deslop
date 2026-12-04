// Renders real deslop output as an HTML terminal window (for README screenshots).
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
const target = process.argv[2], out = process.argv[3];
const r = spawnSync('node', ['bin/deslop.js', target, '--exit-zero'], { encoding: 'utf8', env: { ...process.env, FORCE_COLOR: '1' } });
const colors = { 1: 'font-weight:700;color:#fff', 2: 'color:#7d8590', 31: 'color:#ff7b72;font-weight:700', 32: 'color:#7ee787', 33: 'color:#e3b341' };
let html = r.stdout.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\x1b\[(\d+)m/g, (_, n) => (n === '0' ? '</span>' : `<span style="${colors[n] || ''}">`));
const cmd = `$ npx github:Zaina3/deslop ${target.replace(/^examples\//, './')}`;
fs.writeFileSync(out, `<!doctype html><meta charset=utf-8><body style="margin:0;background:#0d1117;width:1100px">
<div style="margin:24px;border-radius:12px;background:#161b22;border:1px solid #30363d;overflow:hidden;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:15px;line-height:1.55;color:#c9d1d9">
<div style="background:#21262d;padding:12px 16px;display:flex;gap:8px"><i style="width:12px;height:12px;border-radius:50%;background:#ff5f56"></i><i style="width:12px;height:12px;border-radius:50%;background:#ffbd2e"></i><i style="width:12px;height:12px;border-radius:50%;background:#27c93f"></i></div>
<pre style="margin:0;padding:18px 22px 22px;white-space:pre-wrap"><span style="color:#7ee787">${cmd.replace('$', '$')}</span>${html}</pre></div></body>`);
