import { posToLineCol } from '../util.js';
import { parseColor } from '../color.js';

const TW = /\b(?:[a-z-]+:)*backdrop-blur(?:-[a-z0-9]+|-\[[^\]]+\])?(?=[\s"'`]|$)/g;
const CSS = /(?<!-webkit-)backdrop-filter\s*:\s*[^;}\n]*blur\(/g;
const THRESHOLD = 3;

// Glass is blur plus a see-through, light-tinted fill. A black scrim behind a modal, or a 95% opaque popover, is not.
function twFill(str) {
  for (const m of str.matchAll(/\b(?:[a-z-]+:)*bg-([a-z]+(?:-\d+)?|\[[^\]]+\])\/(\d+|\[[\d.]+\])/g)) {
    const color = m[1], alpha = parseFloat(String(m[2]).replace(/[[\]]/g, '')) * (String(m[2]).startsWith('[') ? 100 : 1);
    if (/^black|^neutral-9|^zinc-9|^slate-9|^gray-9/.test(color)) continue;
    if (alpha > 0 && alpha <= 85) return true;
  }
  return /\bborder-white\/\d+|\bring-white\/\d+/.test(str) && /\bbg-/.test(str);
}

function cssFill(block) {
  for (const m of block.matchAll(/background(?:-color)?\s*:\s*((?:rgba?|hsla?)\([^)]*\))/g)) {
    const raw = m[1];
    const nums = raw.match(/[\d.]+%?/g) || [];
    const c = parseColor(raw);
    let alpha = 1;
    if (/,\s*[\d.]+\s*\)$/.test(raw)) alpha = parseFloat(raw.match(/([\d.]+)\s*\)$/)[1]);
    else if (/\/\s*[\d.]+%?\s*\)$/.test(raw)) { const a = raw.match(/\/\s*([\d.]+)(%?)\s*\)$/); alpha = a[2] ? +a[1] / 100 : +a[1]; }
    const dark = c && c.l < 0.15;
    if (alpha <= 0.85 && !dark) return true;
    void nums;
  }
  return /background(?:-color)?\s*:\s*color-mix\([^)]*transparent/.test(block);
}

function enclosingString(text, index) {
  const ls = text.lastIndexOf('\n', index - 1) + 1;
  const le = text.indexOf('\n', index);
  const line = text.slice(ls, le < 0 ? undefined : le);
  const at = index - ls;
  const re = /(["'`])((?:(?!\1).)*)\1/g;
  let m;
  while ((m = re.exec(line))) if (at > m.index && at < m.index + m[0].length) return m[2];
  return line;
}

export default {
  id: 'glass-everything',
  title: 'Glass on everything',
  why: `One frosted nav bar is fine. Blur over a see-through white or tinted fill on ${THRESHOLD} or more surfaces, usually with thin white borders, is the glassmorphism default. Keep it for the one layer that sits over moving content.`,
  collect({ text, starts, file, isComment }, shared) {
    shared.hits ||= [];
    let m;
    TW.lastIndex = 0;
    while ((m = TW.exec(text))) {
      if (!isComment(m.index) && twFill(enclosingString(text, m.index))) shared.hits.push({ file, ...posToLineCol(starts, m.index), token: m[0] });
    }
    CSS.lastIndex = 0;
    while ((m = CSS.exec(text))) {
      if (isComment(m.index)) continue;
      const open = text.lastIndexOf('{', m.index), close = text.indexOf('}', m.index);
      const block = open > -1 && close > -1 ? text.slice(open, close) : '';
      if (cssFill(block)) shared.hits.push({ file, ...posToLineCol(starts, m.index), token: 'backdrop-filter: blur' });
    }
  },
  finish(shared) {
    const hits = shared.hits || [];
    if (hits.length < THRESHOLD) return [];
    return hits.map((h) => ({ file: h.file, line: h.line, col: h.col, message: `${h.token} on a see-through fill (${hits.length} glass surfaces in the project)` }));
  },
};
