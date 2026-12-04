import { posToLineCol } from '../util.js';

const CLASS_HINT = /badge|pill|chip|eyebrow|announcement|tagline-tag|label-pill/i;
const TW_PILL = /rounded-full/;
const TEXT_SLOP = /^(?:[✨\u{1F680}⚡\u{1F389}\u{1F525}\u{1F4A1}\u{1F916}]\s*)?(?:new|beta|alpha|soon|coming soon|introducing[^.]{0,40}|announcing[^.]{0,40}|now (?:live|in beta|available|open)|just launched|powered by ai|ai[- ]powered|built with ai|v\d+(?:\.\d+)+(?: is (?:here|live|out))?|trusted by[^.]{0,30}|#1[^.]{0,30}|\d+\+? (?:users|teams|developers|companies)[^.]{0,20})\s*[→>»]?$/iu;
const SPARKLE_START = /^[✨\u{1F680}⚡\u{1F389}\u{1F525}\u{1F4A1}\u{1F916}]/u;

function visibleText(inner) {
  return inner.replace(/<svg[\s\S]*?<\/svg>/gi, '').replace(/<[^>]+>/g, '').replace(/\{[^}]*\}/g, (m) => (/^\{\s*['"`]/.test(m) ? m.replace(/^\{\s*['"`]|['"`]\s*\}$/g, '') : '')).replace(/&nbsp;|&#160;/g, ' ').replace(/\s+/g, ' ').trim();
}

export default {
  id: 'empty-badge',
  title: 'Empty or filler badge',
  why: 'A little pill above the headline that says "New", "Introducing" or "AI-powered", or that has no words at all, is decoration with no information. Remove it or make it say something specific and true.',
  check({ text, starts, isMarkup }) {
    if (!isMarkup) return [];
    const out = [];
    const re = /<(span|div|p|a|small|li|Badge|Chip|Pill)\b([^>]*)>((?:(?!<\/\1>)[\s\S]){0,240})<\/\1>/g;
    let m;
    while ((m = re.exec(text))) {
      const attrs = m[2];
      const classAttr = (attrs.match(/class(?:Name)?\s*=\s*(?:\{?\s*)?["'`]([^"'`]*)["'`]/) || [])[1] || '';
      const tag = m[1];
      const named = tag[0] === tag[0].toUpperCase() ? /Badge|Chip|Pill/.test(tag) : false;
      const looksPill = CLASS_HINT.test(classAttr) || named || (TW_PILL.test(classAttr) && /\btext-(?:xs|sm)\b/.test(classAttr) && /\bpx-\d/.test(classAttr));
      if (!looksPill) continue;
      if (/<(?:div|section|ul|p|h\d|button|form)\b/i.test(m[3])) continue; // a container, not a pill
      if (/\{/.test(m[3]) && !/^\s*\{\s*['"`]/.test(m[3])) continue; // dynamic content: cannot judge
      const inner = visibleText(m[3]);
      let why = null;
      if (!inner) why = 'badge has no text';
      else if (TEXT_SLOP.test(inner) || (SPARKLE_START.test(inner) && inner.length < 48)) why = `filler badge: "${inner}"`;
      if (!why) continue;
      const p = posToLineCol(starts, m.index);
      // Whole-line elements can be removed outright
      const ls = text.lastIndexOf('\n', m.index - 1) + 1;
      const endIdx = m.index + m[0].length;
      const le = text.indexOf('\n', endIdx);
      const prefix = text.slice(ls, m.index), suffix = text.slice(endIdx, le < 0 ? undefined : le);
      const fix = !prefix.trim() && !suffix.trim() ? { start: ls, end: le < 0 ? text.length : le + 1, text: '' } : undefined;
      out.push({ ...p, message: why, fix });
    }
    return out;
  },
};
