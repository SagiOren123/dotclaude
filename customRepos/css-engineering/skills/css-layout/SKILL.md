---
name: css-layout
description: Build CSS layouts to a consistent standard — grid for two dimensions and flexbox for one, container queries so components respond to their own space instead of the viewport, subgrid for aligning nested content, intrinsic sizing with minmax/auto-fit/clamp instead of breakpoint stacks, and logical properties that survive translation. Use when asked to build or fix a layout, make something responsive, center or align something, build a card grid or a sidebar, fix an overflow or a stretched image, or replace media queries with container queries.
---

# CSS Layout

Produces layouts that respond to the space they are actually in, hold up in a language that reads
right-to-left, and do not fall apart between the breakpoints someone happened to pick.

The rules are in `~/gitClones/dotclaude/customRepos/css-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Grid first.** If you are placing things in rows *and* columns, or you want gaps, alignment, and
   explicit tracks, it is grid. Flexbox is for a single line of content that distributes along one axis.
   `references/grid-and-flex.md`.
2. **Container queries for components.** A component should respond to the width *it has been given*, not
   to the viewport it knows nothing about. This is what finally makes a component reusable in a sidebar
   and in a main column. `references/container-queries.md`.
3. **Size intrinsically.** `minmax()`, `auto-fit`, `clamp()`, `min-content`, `fit-content` — describe the
   constraints and let the browser solve. Every breakpoint you do not write is a bug you cannot have.
   `references/intrinsic-sizing.md`.
4. **Logical properties, always.** `margin-inline`, `padding-block`, `inset`, `border-inline-start`.
   Physical properties break the day the product ships in Arabic.
   `references/intrinsic-sizing.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The layout that needs no media query

Worth having in your fingers:

```css
.grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: var(--space-4);
}
```

Cards are at least 280px, as many per row as fit, sharing leftover space equally, and reflowing at every
width — not at three of them. The `min(280px, 100%)` is the part people leave out, and it is what stops
overflow on a viewport narrower than 280px.

## References

| File | Covers |
|---|---|
| `references/grid-and-flex.md` | When each wins, grid areas, subgrid, `place-items`, gap, common layouts |
| `references/container-queries.md` | `container-type`, `@container`, `cqi` units, style queries, the pitfalls |
| `references/intrinsic-sizing.md` | `minmax`/`auto-fit`/`auto-fill`, `min()`/`max()`/`clamp()`, logical properties, `min-width: 0` |

## The three most often broken

**Media queries on a component.** `@media (width >= 48rem)` asks about the *viewport*. Put that component
in a 300px sidebar on a 1400px screen and it lays out as if it had 1400px, because it does not know any
better. `@container (width >= 30rem)` asks about the space it actually got.
`references/container-queries.md`.

**The grid item that will not shrink.** A grid or flex item's `min-width` defaults to `auto`, meaning "do
not shrink below my content" — so one long unbroken string or a wide `<pre>` blows the whole layout out
and produces a horizontal scrollbar you cannot find the source of. The fix is `min-width: 0` (or
`overflow: hidden`) on the item. `references/intrinsic-sizing.md`.

**Flexbox doing a grid's job.** `flex-wrap` with percentage widths, negative margins to fake a gutter, and
a `:nth-child` rule to kill the last margin — reinventing, badly, what `grid` + `gap` does in two lines.
`references/grid-and-flex.md`.

## Verify

```bash
npx stylelint "src/**/*.css"

grep -rn "@media" src --include=*.css      # each: is this about the page, or about a component?
grep -rnE "margin-left|margin-right|padding-left|padding-right|\btop:|\bleft:" src --include=*.css
                                            # physical properties — should be logical
grep -rn "float:" src --include=*.css      # layout by float is over
```

Then resize the browser **continuously** from 320px to 2560px and watch for the widths where it breaks —
not just at your breakpoints. Test one page with `dir="rtl"` on `<html>`; if the layout mirrors correctly,
your logical properties are right.

The layout is done when: no component queries the viewport, nothing overflows at any width, the page
mirrors correctly in RTL, and there are fewer breakpoints than you expected to need.
