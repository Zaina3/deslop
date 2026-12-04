import { colorsIn, isPurple, isSlopHue } from '../color.js';
import { matchParen, posToLineCol } from '../util.js';

const TW_COLOR = /\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia)-(?:[1-8]\d{2}|50)(?:\/\d+)?\b/g;
const TW_ANY = /\b(?:from|via|to)-(?:purple|violet|indigo|fuchsia|pink|rose|blue|sky|cyan|slate|gray|zinc|neutral)-\d{2,3}(?:\/\d+)?\b/g;
const TW_GRADIENT = /\bbg-(?:gradient-to-[a-z]+|linear-to-[a-z]+|linear-\d+|radial|conic)\b/;

export default {
  id: 'purple-gradient',
  title: 'Purple gradient hero',
  why: 'Purple-to-blue or purple-to-pink gradients are the default look of generated landing pages. Pick one brand colour and use flat fills or a single-hue tint.',
  check({ text, starts, isComment }) {
    const out = [];
    // 1. CSS gradients
    const re = /(?:repeating-)?(?:linear|radial|conic)-gradient\s*\(/g;
    let m;
    while ((m = re.exec(text))) {
      if (isComment(m.index)) continue;
      const open = m.index + m[0].length - 1;
      const close = matchParen(text, open);
      if (close < 0) continue;
      const cols = colorsIn(text.slice(open, close + 1));
      const slop = cols.filter(isSlopHue);
      if (slop.length >= 2 && slop.some(isPurple)) {
        out.push({ ...posToLineCol(starts, m.index), message: `gradient runs through purple (${slop.map((c) => c.raw).slice(0, 3).join(', ')})` });
      }
    }
    // 2. Tailwind gradient utilities, judged per quoted string so unrelated classes do not mix
    const strRe = /(["'`])((?:(?!\1)[^\n]){6,}?)\1/g;
    while ((m = strRe.exec(text))) {
      const s = m[2];
      if (!TW_GRADIENT.test(s) || isComment(m.index)) continue;
      const any = s.match(TW_ANY) || [];
      const purple = s.match(TW_COLOR) || [];
      if (purple.length && any.length >= 2) {
        out.push({ ...posToLineCol(starts, m.index + 1), message: `Tailwind gradient with ${purple[0]}` });
      }
    }
    return out;
  },
};
