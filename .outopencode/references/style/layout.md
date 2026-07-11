# Layout — grid/flex/subgrid/container-queries/logical-properties/intrinsic-sizing

Part of the style deep dive. Siblings: `architecture.md`, `tokens.md`, `interaction.md`, `performance.md`.

- Grid for two dimensions (rows *and* columns, explicit tracks, gap-based alignment). Flexbox for
  one dimension (a single line distributing along an axis). Flex-wrap + percentage widths +
  negative-margin gutters + `:nth-child` last-margin hacks are grid's job done badly.
- Zero-media-query card grid: `grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%),
  1fr));`. The `min(280px, 100%)` clause is what prevents overflow below 280px viewport width —
  it's the part people drop.
- Subgrid (`grid-template-columns: subgrid`) aligns a nested grid's tracks to its parent's — the
  only native way to align card internals (image/title/price) across sibling cards without
  duplicating the column definition.
- Container queries: a component should respond to the space it's given, not the viewport.
  `container-type: inline-size` on the parent, `@container (width >= 30rem) { … }` on children.
  Container query length units: `cqi`/`cqb`/`cqw`. Style queries (`@container style(--variant:
  compact))`) query a custom property's computed value, not size.
- A `@media` query on a component is a bug waiting to happen: drop that component into a 300px
  sidebar on a 1400px screen and it lays out as if it had 1400px.
- Intrinsic sizing: `minmax()`, `auto-fit`/`auto-fill`, `clamp()`, `min-content`, `fit-content()` —
  describe constraints, let the browser solve. Every breakpoint not written is a bug that can't
  exist.
- Grid/flex item `min-width` defaults to `auto` ("don't shrink below content"), so one long
  unbroken string or wide `<pre>` blows out the layout with an untraceable horizontal scrollbar.
  Fix: `min-width: 0` (or `overflow: hidden`) on the item.
- Logical properties always: `margin-inline`, `padding-block`, `inset-inline-start`,
  `border-block-end` instead of `margin-left`/`top`/`right`. Physical properties break under
  `dir="rtl"`. Test any page with `dir="rtl"` on `<html>` — layout should mirror correctly.
- `place-items`/`place-content` shorthand for centering in grid; `gap` (not margin hacks) for
  spacing between grid/flex children.
- Verify: resize continuously 320px→2560px (not just at named breakpoints) watching for breaks;
  `grep -rn "@media"` and ask per-hit "is this the page or a component?"; `grep -rnE
  "margin-left|margin-right|padding-left|padding-right|\btop:|\bleft:"` for physical properties;
  `grep -rn "float:"` — layout-by-float is over.
