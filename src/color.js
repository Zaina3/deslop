// Colour parsing for the gradient rule. Returns {h, s, l} (h 0-360, s and l 0-1) or null.

const NAMED = {
  purple: [128, 0, 128], violet: [238, 130, 238], indigo: [75, 0, 130], fuchsia: [255, 0, 255],
  magenta: [255, 0, 255], blueviolet: [138, 43, 226], rebeccapurple: [102, 51, 153],
  mediumpurple: [147, 112, 219], darkviolet: [148, 0, 211], slateblue: [106, 90, 205],
  orchid: [218, 112, 214], hotpink: [255, 105, 180], pink: [255, 192, 203], deeppink: [255, 20, 147],
  blue: [0, 0, 255], royalblue: [65, 105, 225], cyan: [0, 255, 255], teal: [0, 128, 128],
};

export function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), l = (max + min) / 2;
  if (max === min) return { h: 0, s: 0, l };
  const d = max - min, s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h;
  if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (max === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return { h: h * 60, s, l };
}

export function parseColor(raw) {
  const t = raw.trim().toLowerCase();
  let m;
  if ((m = t.match(/^#([0-9a-f]{3,8})$/))) {
    let x = m[1];
    if (x.length === 3 || x.length === 4) x = x.split('').map((c) => c + c).join('');
    if (x.length < 6) return null;
    return rgbToHsl(parseInt(x.slice(0, 2), 16), parseInt(x.slice(2, 4), 16), parseInt(x.slice(4, 6), 16));
  }
  if ((m = t.match(/^rgba?\(\s*([\d.]+)[ ,]+([\d.]+)[ ,]+([\d.]+)/))) return rgbToHsl(+m[1], +m[2], +m[3]);
  if ((m = t.match(/^hsla?\(\s*([\d.]+)(?:deg)?[ ,]+([\d.]+)%[ ,]+([\d.]+)%/))) return { h: +m[1] % 360, s: +m[2] / 100, l: +m[3] / 100 };
  if (NAMED[t]) return rgbToHsl(...NAMED[t]);
  return null;
}

// Pull every colour out of a gradient argument list.
export function colorsIn(text) {
  const out = [];
  const re = /#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)|\b(?:rebeccapurple|blueviolet|mediumpurple|darkviolet|slateblue|deeppink|hotpink|royalblue|purple|violet|indigo|fuchsia|magenta|orchid|pink|blue|cyan|teal)\b/gi;
  let m;
  while ((m = re.exec(text))) {
    const c = parseColor(m[0]);
    if (c) out.push({ raw: m[0], ...c });
  }
  return out;
}

// The purple-to-blue-to-pink family that every generated hero uses.
export const isPurple = (c) => c.h >= 255 && c.h <= 320 && c.s >= 0.25 && c.l >= 0.15 && c.l <= 0.9;
export const isSlopHue = (c) => c.h >= 215 && c.h <= 340 && c.s >= 0.25 && c.l >= 0.15 && c.l <= 0.92;
