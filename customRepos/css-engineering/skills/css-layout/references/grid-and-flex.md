# Grid and flexbox

## Which one

| Use **grid** | Use **flex** |
|---|---|
| Rows *and* columns | A single row or column |
| You want to define the tracks | The content decides how much room it takes |
| Items should align across rows | Items distribute along one axis |
| Overlapping items (same cell) | Space-between a logo and a nav |
| The layout is the container's decision | The sizing is the items' decision |

The rule of thumb: **grid places items into a structure the container defines; flex distributes items
according to what they need.** A card grid is grid. A toolbar is flex. A page shell is grid. A row of
buttons is flex.

Both have `gap`, which retired every negative-margin gutter hack ever written.

## Centering

```css
.center {
  display: grid;
  place-items: center;      /* both axes. That is the whole technique. */
}
```

## The page shell

```css
.layout {
  display: grid;
  grid-template-areas:
    "header header"
    "sidebar main"
    "footer footer";
  grid-template-columns: minmax(200px, 20%) 1fr;
  grid-template-rows: auto 1fr auto;
  min-block-size: 100dvh;         /* dvh, not vh — see below */
}

.layout__header  { grid-area: header; }
.layout__sidebar { grid-area: sidebar; }
.layout__main    { grid-area: main; }
.layout__footer  { grid-area: footer; }
```

Named areas make the layout legible as ASCII art, and rearranging it at a breakpoint is a matter of
redrawing the picture:

```css
@media (width < 48rem) {
  .layout {
    grid-template-areas: "header" "main" "sidebar" "footer";
    grid-template-columns: 1fr;
  }
}
```

`100dvh` rather than `100vh`: on mobile, `vh` is the viewport with the URL bar *hidden*, so a `100vh`
element is taller than the visible area and the bottom is cut off until the user scrolls. `dvh` is the
dynamic viewport, which is what you meant.

## The responsive grid with no media query

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: var(--space-4);
}
```

- `auto-fit` — as many columns as fit.
- `minmax(280px, 1fr)` — at least 280px, then share the remainder equally.
- `min(280px, 100%)` — **the part everyone forgets.** Without it, on a 260px viewport the track is still
  280px and the grid overflows horizontally.

`auto-fit` vs `auto-fill`: with few items, `auto-fit` **collapses** the empty tracks so the items stretch
to fill the row; `auto-fill` keeps the empty tracks, so three cards in a five-column grid stay
card-sized and sit on the left. Neither is wrong — decide which you want.

## Subgrid: aligning across cards

The classic problem: a row of cards, each with a title, body, and footer of different lengths. The footers
do not line up, because each card is its own layout.

```css
.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  grid-template-rows: auto 1fr auto;      /* the parent owns the row structure */
}

.card {
  display: grid;
  grid-row: span 3;
  grid-template-rows: subgrid;            /* the card's rows ARE the parent's rows */
}
```

Now every title occupies the parent's first row, every footer the third — so they align across all cards,
regardless of content length. Before subgrid this required JavaScript to measure and equalize heights.

## `fr` and the minimum-size trap

`1fr` means "one share of the *leftover* space" — and it is shorthand for `minmax(auto, 1fr)`. That `auto`
minimum means **a track will not shrink below its content**:

```css
grid-template-columns: 1fr 1fr;     /* a long unbreakable string in one column blows it out */
grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);    /* now they really are equal */
```

This is the single most common "why is my grid overflowing?" cause. Same for flex: `flex: 1` is
`flex: 1 1 0%`, but the item still has `min-width: auto`.

## Flexbox essentials

```css
.toolbar {
  display: flex;
  align-items: center;             /* cross axis */
  gap: var(--space-2);
}

.toolbar__spacer { margin-inline-start: auto; }   /* push the rest to the end */
```

`margin-inline-start: auto` on one item is the clean way to split a flex row — better than
`justify-content: space-between`, which breaks the moment you add a third child.

```css
.item { flex: 1; }         /* grow and shrink, from a 0 basis: equal widths */
.item { flex: 0 0 auto; }  /* do not grow, do not shrink: keep my size */
.item { flex: 1 1 auto; }  /* grow and shrink, from my content size */
```

Read `flex: <grow> <shrink> <basis>`. Most confusion here is someone writing `flex: 1` and expecting
`flex: 1 1 auto`.

## What is gone

**Float layouts.** Floats are for wrapping text around an image, which is what they were designed for.

**`position: absolute` for layout.** It removes the element from flow, so nothing responds to it. It is
for overlays, badges, and things genuinely layered on top — and even then, anchor positioning is now
usually the better tool (`../~/gitClones/dotclaude/customRepos/css-engineering/skills/css-interaction/`).

**Clearfix, negative-margin gutters, `nth-child` margin resets.** All replaced by `gap`.
