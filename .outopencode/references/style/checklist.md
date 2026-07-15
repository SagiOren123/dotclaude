# Checklist: style

Run before calling any stylesheet done. Sourced from the five style topics; no preprocessor
section exists here because there's no preprocessor source material to draw from yet.

## Browser support

- [ ] Every feature used is valid in **Chrome ≤ 133** (the support ceiling); anything newer is `@supports`-gated with a working fallback
- [ ] No post-133 feature (`if()`, custom `@function`, `sibling-index()`/`sibling-count()`, reading-flow, scroll-state queries) is relied on as the sole mechanism

## Architecture

### The cascade

- [ ] A single `@layer` order line sits at the very top of the entry stylesheet, before any layer is populated
- [ ] Every rule is inside a layer (an unlayered rule beats all of them)
- [ ] Third-party CSS is imported into an early layer, and overridden with plain classes
- [ ] No `!important` outside a utility class or a deliberate override of an inline style you do not control
- [ ] No id selector is used for styling
- [ ] Resets and base defaults use `:where()` so any class overrides them effortlessly

### Selectors

- [ ] Every component selector is a single class (specificity 0-1-0)
- [ ] No selector is coupled to DOM structure (`.card > div > h2`)
- [ ] Nesting is at most two levels, and is used to attach (`&:hover`, `&--modifier`), not to descend
- [ ] `:has()` is scoped to a component, not applied to `body` or a huge subtree

### Naming

- [ ] No class name describes appearance or a pixel value (`.blue-btn`, `.mt-20`, `.sidebar-300`)
- [ ] Every name would survive a redesign
- [ ] One methodology is in use, not three

### Files

- [ ] One file per component, named for the component
- [ ] No `misc.css`, `overrides.css`, or `fixes.css`
- [ ] Tokens live in one file, on `:root`, in a `tokens` layer
- [ ] Every workaround carries a comment saying why it exists

### Sanity

- [ ] DevTools shows, for any element, which layer each winning rule came from
- [ ] Nothing repeats a raw colour, spacing, radius, or duration value that should be a token

## Layout

### Tool choice

- [ ] Two-dimensional layouts use grid; single-axis distribution uses flex
- [ ] No float is used for layout (only for wrapping text around an image)
- [ ] No `position: absolute` is doing a grid's job
- [ ] Gutters use `gap` — no negative margins, no `nth-child` margin resets, no clearfix
- [ ] Nested content that must align across siblings uses `subgrid`

### Responsiveness

- [ ] No component stylesheet contains a media query about the viewport — components use `@container`
- [ ] Every query container is on a wrapper (a container cannot query itself)
- [ ] `container-type: inline-size` unless both axes are genuinely needed
- [ ] Component type that should scale with its box uses `cqi`, not `vw`
- [ ] The page holds up at every width from 320px to 2560px, resized continuously — not just at the breakpoints

### Sizing

- [ ] Sizes are expressed as constraints (`clamp`, `min`, `max`, `minmax`, `fit-content`) rather than a stack of breakpoints
- [ ] Every `auto-fit`/`auto-fill` track uses `minmax(min(Xpx, 100%), 1fr)` so it cannot overflow a narrow viewport
- [ ] Grid and flex items that can hold long content have `min-width: 0` (or `minmax(0, 1fr)`)
- [ ] `overflow-wrap: break-word` on prose that may contain long URLs
- [ ] No fixed `height` on anything containing text — `min-height` instead
- [ ] Full-height regions use `dvh`, not `vh`

### Internationalization

- [ ] All spacing, sizing, and positioning uses logical properties (`inline`/`block`, `start`/`end`)
- [ ] `text-align: start`, not `left`
- [ ] The page mirrors correctly with `dir="rtl"` on `<html>`

### Media

- [ ] `img { max-inline-size: 100%; block-size: auto; }` is in the reset
- [ ] Images filling a fixed box use `object-fit: cover`
- [ ] Media has `aspect-ratio` (or `width`/`height` attributes) so nothing shifts as it loads
- [ ] No horizontal scrollbar at any width

## Design tokens

### Coverage

- [ ] No component contains a raw colour, a magic pixel value, a duration, or a shadow
- [ ] Every repeated value is a token: colour, space, radius, type, shadow, duration, easing, z-index
- [ ] The spacing scale is used for all margin, padding, and gap — no off-scale values
- [ ] z-index values come from an ordered set of tokens declared together

### Structure

- [ ] Tokens are split into primitives (name the value) and semantics (name the role)
- [ ] Components consume **semantic** tokens only — never `--blue-500` directly
- [ ] No semantic token is named for its appearance (`--color-dark-gray`)
- [ ] All tokens live in one file, on `:root`, inside a `tokens` layer

### Colour

- [ ] The palette is `oklch()`, derived from a few base hues rather than hand-picked
- [ ] Hover, subtle, and disabled variants come from `color-mix()` or relative colour, not new hex codes
- [ ] Every `color-mix()` interpolates `in oklch` (or `in oklab`), never `in srgb`
- [ ] Theming uses `light-dark()` — no duplicated `prefers-color-scheme` block
- [ ] `color-scheme: light dark` is declared on `:root` (without it, `light-dark()` does nothing)
- [ ] Contrast is measured: 4.5:1 body, 3:1 large text and UI boundaries — including placeholders, disabled states, and text on the accent colour, in both themes
- [ ] No information is conveyed by colour alone

### Typography and space

- [ ] Type and section spacing are fluid via `clamp()`, not a stack of breakpoints
- [ ] Every `clamp()` preferred value includes a `rem` term (a viewport-only value breaks zoom — WCAG 1.4.4)
- [ ] `line-height` is unitless everywhere
- [ ] Body text has a measure (`max-width: ~65ch`)
- [ ] Component type scales with `cqi` where it should respond to its container, not the viewport
- [ ] Radii, border widths, and icon sizes are **not** fluid

### Animation

- [ ] Every custom property that is transitioned or animated is registered with `@property`
- [ ] Every `@property` declares `syntax`, `inherits`, and `initial-value`

## Interaction

### Animation

- [ ] Only `transform`, `opacity`, `filter`, and `clip-path` are animated
- [ ] No `transition: all` — every transition names its properties
- [ ] Durations come from tokens (~150ms hover, ~300ms panel); nothing exceeds ~400ms without a reason
- [ ] Entry animations use `@starting-style`; anything toggling `display` uses `transition-behavior: allow-discrete`
- [ ] `will-change` is applied narrowly and temporarily, or not at all
- [ ] DevTools Performance shows no Layout or Paint work during an animation

### Scroll

- [ ] No `scroll` event listener drives an animation — scroll timelines instead (`scroll()` / `view()`)
- [ ] Scroll-driven reveals degrade gracefully: nothing is permanently invisible without the animation
- [ ] Scroll-driven keyframes use `both` so state persists outside the range

### Reduced motion

- [ ] A `prefers-reduced-motion: reduce` block exists and covers animation, transition, and `scroll-behavior`
- [ ] It uses `0.01ms`, not `none` (a zero-duration animation never fires `animationend`, hanging any JS awaiting it)
- [ ] View transitions are disabled under reduced motion
- [ ] The app is fully usable with reduced motion emulated in DevTools

### Overlays

- [ ] Modals are `<dialog>` + `showModal()` — never a hand-built div (focus trap, Escape, inertness, backdrop)
- [ ] Dropdowns, menus, and tooltips use the `popover` attribute (top layer, light dismiss, focus return)
- [ ] Tethered overlays use anchor positioning with `position-try-fallbacks`, not a JS positioning library
- [ ] No overlay relies on a z-index to sit on top, and none can be clipped by an ancestor's `overflow`
- [ ] Overlays still carry their semantics: `aria-expanded`, roles, accessible names

### View transitions

- [ ] Every `view-transition-name` is unique at the moment of the transition (a duplicate silently skips it)
- [ ] Cross-document transitions are enhancement only — the navigation works without them
- [ ] Transitions are short enough that the inert page does not feel like a hang

### States

- [ ] `:focus-visible` is styled everywhere; no bare `outline: none`
- [ ] No affordance is hover-only — `:focus-within` (or always-visible on touch) as well
- [ ] Hover, focus, active, and disabled states are all designed, not defaults
- [ ] Interactive targets are at least 24×24 CSS px (WCAG 2.2 AA, 2.5.8) — 44×44 for touch-first surfaces; a small icon button can meet it with padding or an enlarged hit area rather than a bigger glyph

## Performance

### Delivery

- [ ] No `@import` in a runtime stylesheet (requests serialize on the critical path)
- [ ] DevTools Coverage has been checked; CSS is split by route or purged
- [ ] Critical CSS is inlined and the rest deferred — where first paint is the metric
- [ ] Dead CSS has been deleted, not left in place

### Fonts

- [ ] Every `@font-face` declares `font-display: swap` (the default is up to 3s of invisible text)
- [ ] A metric-matched fallback (`size-adjust`, `ascent-override`) removes the swap's layout shift
- [ ] Only the one or two critical faces are preloaded
- [ ] Every font preload has `crossorigin` (without it the font downloads twice)
- [ ] Fonts are subset, and a variable font replaces multiple static weights
- [ ] At most two font families

### Layout shift (CLS < 0.1)

- [ ] Every `<img>` has `width` and `height` attributes, or an `aspect-ratio`
- [ ] Every embed, ad, and async slot has reserved space
- [ ] Skeletons are the same size as the content they become
- [ ] Nothing is injected above existing content (a banner is an overlay, or its space is reserved)
- [ ] Movement uses `transform`, which causes no shift

### Rendering work

- [ ] Long pages of independent sections use `content-visibility: auto`
- [ ] Every `content-visibility: auto` has a `contain-intrinsic-size`
- [ ] `content-visibility` is not applied to content that must be findable with Ctrl+F
- [ ] Self-contained widgets use `contain: content` (never `size` without an explicit size)

### JavaScript-driven layout

- [ ] No read-after-write loop forces synchronous layout (no "Forced reflow" in a Performance profile)
- [ ] Reads and writes are batched
- [ ] Visibility is detected with `IntersectionObserver`, size with `ResizeObserver` — not by measuring on scroll/resize
- [ ] No scroll listener drives an animation

### Paint

- [ ] No blur or `backdrop-filter` is animated
- [ ] `backdrop-filter` over large, frequently repainting areas has been tested on a mid-range device
- [ ] No enormous shadow blur sits on a scrolling list

### Measurement

- [ ] Lighthouse has been run; LCP, CLS, and INP are within budget
- [ ] The page was profiled on a throttled CPU, not just on the development machine
