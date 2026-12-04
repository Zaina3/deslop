export const lineStarts = (text) => {
  const s = [0];
  for (let i = 0; i < text.length; i++) if (text[i] === '\n') s.push(i + 1);
  return s;
};

export function posToLineCol(starts, index) {
  let lo = 0, hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= index) lo = mid; else hi = mid - 1;
  }
  return { line: lo + 1, col: index - starts[lo] + 1 };
}

export const MARKUP = new Set(['.html', '.htm', '.jsx', '.tsx', '.vue', '.svelte', '.astro', '.mdx', '.php', '.erb', '.hbs', '.njk']);
export const STYLE = new Set(['.css', '.scss', '.sass', '.less', '.styl']);
export const SCRIPT = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts']);

// Balanced "(...)" starting at the "(" at index `open`. Returns the index of the matching ")" or -1.
export function matchParen(text, open) {
  let depth = 0;
  for (let i = open; i < text.length; i++) {
    if (text[i] === '(') depth++;
    else if (text[i] === ')' && --depth === 0) return i;
  }
  return -1;
}

// Comment detection. Block comments (/* */ and <!-- -->) are found once per file as ranges; `//` comments are judged
// per line: a `//` counts only when an even number of quotes precede it (so it is not inside a string or a URL).
export function makeCommentChecker(text) {
  const ranges = [];
  for (const re of [/\/\*[\s\S]*?\*\//g, /<!--[\s\S]*?-->/g]) {
    let m;
    while ((m = re.exec(text))) ranges.push([m.index, m.index + m[0].length]);
  }
  return (index) => {
    for (const [a, b] of ranges) if (index >= a && index < b) return true;
    const ls = text.lastIndexOf('\n', index - 1) + 1;
    const before = text.slice(ls, index);
    if (/^\s*(\/\/|\*\s|#\s)/.test(before)) return true;
    for (let k = before.indexOf('//'); k !== -1; k = before.indexOf('//', k + 1)) {
      if (/:$/.test(before.slice(0, k))) continue; // https://
      const q = before.slice(0, k);
      const quotes = (q.match(/(?<!\\)["'`]/g) || []).length;
      // an apostrophe inside prose ("don't") is not a quote: count only quotes that open a string
      if (quotes % 2 === 0 || /^\s*[\w$.)\]]*\s*$/.test(q)) return true;
    }
    return false;
  };
}
