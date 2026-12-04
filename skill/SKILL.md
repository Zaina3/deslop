---
name: deslop
description: Remove the seven AI tells (purple gradients, three icon boxes, left-border cards, em dashes, glass on everything, Inter by default, empty badges) from a website or app. Use when asked to de-slop, make a UI look less AI-generated, or review a frontend for generic AI design.
---

# deslop

Run the scanner, apply the safe fixes, then fix the design tells by hand.

1. `npx github:Zaina3/deslop <path>` to list findings with file and line. `npx github:Zaina3/deslop --list` explains each rule.
2. `npx github:Zaina3/deslop <path> --fix` applies the mechanical fixes: em dashes, left-border stripes, filler badges. Read `git diff` afterwards; an em dash replaced by a comma sometimes needs a full stop instead.
3. Fix what is left by hand. These need a design decision, so do not automate them:
   - **purple-gradient**: choose one brand colour. Use a flat fill or a tint of that one hue. If a gradient stays, keep it inside one hue family.
   - **icon-box-trio**: replace the three equal cards with something specific: a real product screenshot, a number with context, a two-column layout with one item larger, or a list. Never three icons in rounded squares.
   - **glass-everything**: keep blur for the one layer that floats over moving content (usually the nav). Everything else gets a solid surface and a 1px border from the palette.
   - **default-inter**: add one distinctive heading face (a serif, a grotesk or a variable display font), load it, and keep Inter only for small UI text.
   - **left-border-card** or **empty-badge** that `--fix` could not reach: restructure the element so the content stands on its own.
4. Run `npx github:Zaina3/deslop <path>` again. It exits 0 only when nothing is left.

False positive? Add the folder to `.deslopignore`, or run with `--rules` to limit the check.
