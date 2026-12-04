import { posToLineCol } from '../util.js';

// Tailwind: border-l-4 on a rounded or tinted box. CSS: border-left: 4px solid on a rule that also has a radius or background.
const TW = /\bborder-l-(?:2|4|8)\b/;

export default {
  id: 'left-border-card',
  title: 'Left-border card',
  why: 'A thick coloured stripe down the left of a rounded, tinted box is the stock callout. Use a plain surface, or an icon-free heading, instead of the accent stripe.',
  check({ text, starts, isComment }) {
    const out = [];
    let m;
    // Tailwind class strings
    const strRe = /(["'`])((?:(?!\1)[^\n]){4,}?)\1/g;
    while ((m = strRe.exec(text))) {
      const s = m[2];
      const tw = s.match(TW);
      if (!tw || isComment(m.index)) continue;
      if (/\brounded|\bbg-|\bshadow|\bp-\d|\bpx-|\bpy-/.test(s)) {
        const at = m.index + 1 + s.indexOf(tw[0]);
        const fix = { start: at, end: at + tw[0].length, text: '' };
        out.push({ ...posToLineCol(starts, at), message: `${tw[0]} on a card`, fix: { ...fix, tidy: true } });
      }
    }
    // CSS rules (also inside <style> and CSS-in-JS template strings)
    const decl = /border-left\s*:\s*(\d+(?:\.\d+)?)px\s+solid\s+([^;}\n]+)/g;
    while ((m = decl.exec(text))) {
      if (+m[1] < 3 || isComment(m.index)) continue;
      const open = text.lastIndexOf('{', m.index);
      const close = text.indexOf('}', m.index);
      const block = open > -1 && close > -1 ? text.slice(open, close) : '';
      if (/border-radius|background/.test(block)) {
        out.push({
          ...posToLineCol(starts, m.index),
          message: `border-left: ${m[1]}px on a card`,
          fix: { start: m.index, end: m.index + m[0].length, text: `border: 1px solid ${m[2].trim()}` },
        });
      }
    }
    return out;
  },
};
