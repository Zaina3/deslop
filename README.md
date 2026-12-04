# deslop

Find and remove the seven AI tells from a website or app.

Generated interfaces share a look. You can spot it in a second, and so can your visitors. `deslop` scans your project for the seven most common tells, points at the exact file and line, and fixes the mechanical ones for you.

```
$ npx github:Zaina3/deslop ./my-app

src/Hero.tsx
  12:25   purple-gradient   Tailwind gradient with from-purple-600
  14:7    empty-badge       filler badge: "✨ New"  [fixable]
  21:57   em-dash           em dash in text: "Simple pricing — for everyone"  [fixable]
  24:39   left-border-card  border-l-4 on a card  [fixable]

4 AI tell(s) in 31 file(s).
```

## The seven tells

| Rule | What it catches | `--fix` |
| --- | --- | --- |
| `purple-gradient` | Gradients that run through purple, indigo, violet or fuchsia (CSS and Tailwind) | no, pick a brand colour |
| `icon-box-trio` | A three-column grid of cards that each hold an icon, a heading and a line of text | no, needs a different layout |
| `left-border-card` | `border-l-4` or `border-left: 4px solid` on a rounded or tinted box | yes |
| `em-dash` | Em dashes in copy (not in comments, logs, or the lone "no value" placeholder) | yes |
| `glass-everything` | Blur over a see-through light fill on three or more surfaces | no, keep it for one layer |
| `default-inter` | Inter as the only typeface in the whole project | no, add a heading face |
| `empty-badge` | Pills with no text, or filler like "New", "Introducing", "AI-powered" | yes, when the pill is on its own line |

`npx github:Zaina3/deslop --list` prints the reasoning behind each one.

## Use it

```bash
npx github:Zaina3/deslop                 # scan the current folder
npx github:Zaina3/deslop ./app --fix     # apply the safe fixes, then re-scan
npx github:Zaina3/deslop --json          # for CI and tooling
npx github:Zaina3/deslop --rules em-dash,empty-badge
npx github:Zaina3/deslop --ignore legacy,vendor
```

Exit code is `1` when anything is found, `0` when clean, `2` for a usage error. Add `--exit-zero` to report without failing a build.

It reads HTML, CSS/SCSS, JSX/TSX, Vue, Svelte, Astro, MDX and plain JS/TS. It skips `node_modules`, build output, minified files, and anything named in `.gitignore` or `.deslopignore`. No dependencies, nothing is sent anywhere.

### In CI

```yaml
- run: npx github:Zaina3/deslop ./src
```

### With Claude Code

Copy `skill/SKILL.md` to `~/.claude/skills/deslop/SKILL.md`. The agent will run the scanner, apply `--fix`, then handle the design tells by hand using the guidance in the skill.

## Does it work on real apps?

It is tuned against real code, not only fixtures. Scanning public projects:

| Project | Result |
| --- | --- |
| `nextjs/saas-starter` | clean |
| `vercel/ai-chatbot` | 1 finding: an em dash in a prompt string |
| `shadcn-ui/taxonomy` | 19 findings: em dashes in docs, a three-icon grid, a left-border callout, three glass surfaces. `--fix` removes 15 and leaves only the design calls |

Real code is what shaped the rules. Modal scrims (`bg-black/80 backdrop-blur`) and near-opaque popovers are not counted as glass. A dynamic `<Badge>{label}</Badge>` is not called empty. Dark `-900` night-sky gradients are not called purple heroes. A lone `"—"` placeholder in a table is left alone.

## Limits

This is a heuristic linter, not a design critic. It reads source, so it cannot judge a rendered page, and it will miss a tell that is built from unusual markup. The `--fix` replacement for an em dash is a comma, which is sometimes a splice: read the diff. When it is wrong about your code, tell it to skip the folder with `.deslopignore`, or open an issue with the snippet.

## Develop

```bash
npm test          # node:test, no dependencies
npm run scan:fixture
```

Each rule lives in `src/rules/` and exports `{ id, title, why, check | collect+finish }`. Add a test next to the existing ones in `test/rules.test.js`.

MIT
