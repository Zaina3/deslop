// Three equal cards in a row, each with a small icon in a box, a heading and a line of text.

const GRID3 = /grid-cols-3|grid-template-columns:\s*repeat\(\s*3\b|repeat\(\s*3\s*,\s*(?:1fr|minmax)|\bcol-md-4\b|\bcol-lg-4\b|\bgrid-3\b|\bthree-col/;
const ICON = /<svg\b|lucide|heroicon|react-icons|<Icon\b|<[A-Z]\w*Icon\b|\bicon-box\b|\bicon-wrap|\bicon-circle|class(?:Name)?=["'][^"']*\bicon\b|<i\s+class(?:Name)?=["'][^"']*\b(?:fa|bi|ri|ti)[ -]|data-lucide/gi;

export default {
  id: 'icon-box-trio',
  title: 'Three icon boxes',
  why: 'Three identical cards, each with a rounded icon square, a two-word heading and a sentence, is the stock "features" section. Use real screenshots, numbers or a layout that is not a grid of three.',
  check({ text, starts, isMarkup }) {
    if (!isMarkup) return [];
    const out = [];
    const lines = text.split('\n');
    for (let i = 0; i < lines.length; i++) {
      if (!GRID3.test(lines[i])) continue;
      const windowText = lines.slice(i, i + 70).join('\n');
      const icons = (windowText.match(ICON) || []).length;
      if (icons >= 3) {
        out.push({ line: i + 1, col: 1, message: `three-column grid followed by ${icons} icons` });
        i += 40;
      }
    }
    return out;
  },
};
