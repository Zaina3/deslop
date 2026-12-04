import { posToLineCol } from '../util.js';

const DASH = '—';

// A dash in user-facing copy reads as generated. Rewrite to a comma (spaced) or a colon-free join (unspaced).
function rewrite(text, idx) {
  const before = text[idx - 1], after = text[idx + 1];
  const spaced = before === ' ' && after === ' ';
  if (spaced) return { start: idx - 1, end: idx + 2, text: ', ' };
  if (before === ' ' || after === ' ') return { start: idx, end: idx + 1, text: ',' };
  return { start: idx, end: idx + 1, text: ', ' };
}

// A readable excerpt around the dash: no half-cut tags, no markup.
function snippet(line, col) {
  const from = Math.max(0, col - 30), to = col + 31;
  let part = line.slice(from, to).replace(/^[^<]*>/, '').replace(/<[^>]*$/, '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ');
  if (from > 0) part = part.replace(/^\S*\s/, '');          // drop a word cut at the left edge
  if (to < line.length) part = part.replace(/\s\S*$/, '');   // and at the right edge
  return part.trim();
}

export default {
  id: 'em-dash',
  title: 'Em dash in copy',
  why: 'Em dashes in marketing copy are the clearest sign the text was generated. Use a full stop, a comma or a colon.',
  check({ text, starts, ext, isMarkup, isScript, isStyle, isComment }) {
    if (isStyle) return [];
    const out = [];
    let i = -1;
    while ((i = text.indexOf(DASH, i + 1)) !== -1) {
      if (isComment(i)) continue;
      const ls = text.lastIndexOf('\n', i - 1) + 1;
      const le = text.indexOf('\n', i);
      const line = text.slice(ls, le < 0 ? undefined : le);
      const col = i - ls;
      if (isScript || (isMarkup && /\.(jsx|tsx)$/.test(ext))) {
        // inside JSX text or a string: look for an opening quote before and not inside an obvious code expression
        const left = line.slice(0, col);
        const quotes = (left.match(/["'`]/g) || []).length;
        const jsxText = />[^<>{}]*$/.test(left);
        if (!(quotes % 2 === 1 || jsxText)) continue;
      }
      if (isMarkup && /<(?:script|style)\b/i.test(line)) continue;
      if (/\bconsole\.(?:log|warn|error|info|debug)\(/.test(line)) continue; // developer logs, not copy
      // a lone dash is the "no value" placeholder in tables and stats: "—", '—', >—<
      if (/^["'`>]$/.test(text[i - 1] || '') && /^["'`<]$/.test(text[i + 1] || '')) continue;
      out.push({ ...posToLineCol(starts, i), message: `em dash in text: "${snippet(line, col)}"`, fix: rewrite(text, i) });
    }
    return out;
  },
};
