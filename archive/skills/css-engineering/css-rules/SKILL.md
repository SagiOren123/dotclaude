---
name: css-rules
description: "Non-negotiables for any stylesheet. Load before writing, changing, or reviewing it."
---

# CSS Engineering

Non-negotiables for any stylesheet. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

## Baseline

Modern CSS, written for browsers that exist. The following are **Baseline** — supported in Chrome,
Firefox, and Safari — and are the assumed toolkit here:

nesting · cascade layers (`@layer`) · `:has()` · container queries · subgrid · `@property` · `oklch()` ·
`color-mix()` · relative colors · `light-dark()` · logical properties · `popover` · `@starting-style` ·
anchor positioning · scroll-driven animations · **same-document** view transitions · `text-wrap: balance`

**Cross-document (multi-page) view transitions are Chromium-only.** Treat them as progressive
enhancement; never as the mechanism a navigation depends on.

## The cascade is the architecture

- **Layers, not specificity wars.** Declare `@layer reset, base, tokens, layout, components, utilities;` once, at the top, and the order of your layers decides everything. A later layer wins regardless of specificity.
- **Never `!important`** to win a fight you can win with a layer. (`!important` is legitimate in a utility layer, in user overrides, and in an accessibility floor that honours a user preference such as `prefers-reduced-motion` — nowhere else.)
- **Keep specificity flat.** One class. `#id` selectors and long descendant chains are how a stylesheet becomes unmaintainable.
- Selectors describe *what a thing is*, not what it looks like: `.card`, not `.mt-4-blue`.

## Tokens

- **Every value that repeats is a custom property.** Colour, spacing, radius, duration, easing, type scale. A raw hex or a magic pixel value in a component is a bug.
- Tokens are defined once, on `:root`, in a `tokens` layer.
- Register animatable tokens with `@property` so they can be transitioned and so an invalid value cannot silently break the page.
- **Theme with `light-dark()`**, not two duplicated blocks. Never assume dark mode is the default.

## Layout

- **Grid for two dimensions, flex for one.** Reach for grid first — most "flexbox layouts" are grids fighting their tool.
- **Container queries, not media queries**, for anything that is a component. A component should respond to *the space it is in*, not to the size of the viewport it knows nothing about.
- **Logical properties** (`margin-inline`, `padding-block`, `inset`) rather than physical ones, so the layout survives translation.
- Size intrinsically. `min-content`, `fit-content`, `clamp()`, and `auto-fit` beat a stack of breakpoints.

## Motion

- **Animate `transform`, `opacity`, `filter`, and `clip-path`.** These are compositor properties. Animating `width`, `height`, `top`, `left`, or `margin` forces layout on every frame.
- Motion clarifies a change; it does not decorate. If it does not tell the user what happened, remove it.
- **Every animation respects `prefers-reduced-motion`.** This is not optional and not an edge case.

## Accessibility

- Colour is never the only signal. Contrast is checked, not assumed (4.5:1 for body text).
- `:focus-visible` is styled — never `outline: none` without a replacement.
- Interactive targets are at least 44×44px.
- Never disable zoom, and never set a fixed `font-size` in `px` on the root.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Layers, specificity, nesting, `@scope`, file organization, naming | the `css-architecture` skill |
| Grid, flexbox, subgrid, container queries, intrinsic sizing, logical properties | the `css-layout` skill |
| Custom properties, `@property`, colour, theming, fluid type and space | the `css-design-tokens` skill |
| States, transitions, animations, view transitions, scroll-driven, anchor positioning, popover | the `css-interaction` skill |
| Containment, `content-visibility`, selector and paint cost, fonts, critical CSS | the `css-performance` skill |
