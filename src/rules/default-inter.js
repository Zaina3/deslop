import { posToLineCol } from '../util.js';

// The font is only a tell when Inter is the whole type system: no other named typeface anywhere in the project.
const GENERIC = new Set(['sans-serif', 'serif', 'monospace', 'system-ui', 'ui-sans-serif', 'ui-serif', 'ui-monospace', 'ui-rounded', 'cursive', 'fantasy',
  '-apple-system', 'blinkmacsystemfont', 'segoe ui', 'roboto', 'helvetica', 'helvetica neue', 'arial', 'apple color emoji', 'segoe ui emoji', 'noto color emoji',
  'sf pro', 'sf pro text', 'sf pro display', 'inherit', 'initial', 'unset', 'var', 'sfmono-regular', 'menlo', 'consolas', 'courier new', 'liberation mono', 'monaco', 'ui-monospace']);

const clean = (s) => s.trim().replace(/^["']|["']$/g, '').toLowerCase();

export default {
  id: 'default-inter',
  title: 'Inter on default',
  why: 'Inter with no second typeface is the unconfigured look. Add one distinctive face for headings (a serif, a grotesk or a variable display font) and keep Inter for UI text if you like it.',
  collect({ text, starts, file }, shared) {
    shared.inter ||= [];
    shared.other ||= new Set();
    let m;
    const stacks = /font-family\s*:\s*([^;}\n]+)|fontFamily\s*:\s*(['"`])([^'"`\n]+)\2|\b(?:sans|serif|mono|display|heading|body)\s*:\s*\[([^\]\n]+)\]/g;
    while ((m = stacks.exec(text))) {
      const list = (m[1] || m[3] || m[4] || '').split(',').map(clean).filter(Boolean);
      for (const f of list) {
        if (f.startsWith('var(') || f.startsWith('--') || GENERIC.has(f) || f.includes('var(')) continue;
        if (f === 'inter' || f === 'inter var' || f === 'inter tight') {
          if (list[0] === f || list.slice(0, 2).includes(f)) shared.inter.push({ file, ...posToLineCol(starts, m.index) });
        } else shared.other.add(f);
      }
    }
    // next/font and Google Fonts
    const nf = /import\s*\{([^}]+)\}\s*from\s*['"]next\/font\/google['"]/g;
    while ((m = nf.exec(text))) {
      for (const n of m[1].split(',').map((s) => clean(s.replace(/\bas\b.*/, '')))) {
        if (n === 'inter') shared.inter.push({ file, ...posToLineCol(starts, m.index) }); else if (n) shared.other.add(n.replace(/_/g, ' '));
      }
    }
    const gf = /fonts\.googleapis\.com\/css2?\?[^"'\s>)]+/g;
    while ((m = gf.exec(text))) {
      for (const f of m[0].matchAll(/family=([^:&"'\s]+)/g)) {
        const n = decodeURIComponent(f[1]).replace(/\+/g, ' ').toLowerCase();
        if (n === 'inter') shared.inter.push({ file, ...posToLineCol(starts, m.index) }); else shared.other.add(n);
      }
    }
    for (const f of text.matchAll(/@fontsource(?:-variable)?\/([a-z0-9-]+)/g)) {
      if (f[1] === 'inter') shared.inter.push({ file, ...posToLineCol(starts, f.index) }); else shared.other.add(f[1].replace(/-/g, ' '));
    }
    for (const f of text.matchAll(/@font-face\s*\{[^}]*font-family\s*:\s*([^;}\n]+)/g)) {
      const n = clean(f[1]);
      if (n !== 'inter' && n !== 'inter var') shared.other.add(n);
    }
  },
  finish(shared) {
    const inter = shared.inter || [];
    if (!inter.length || (shared.other && shared.other.size)) return [];
    // one finding per file keeps the report short
    const seen = new Set();
    return inter.filter((h) => (seen.has(h.file) ? false : seen.add(h.file))).map((h) => ({
      file: h.file, line: h.line, col: h.col, message: 'Inter is the only typeface in the project',
    }));
  },
};
