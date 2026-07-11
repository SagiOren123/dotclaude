# CSS — deep dive

Condensed reference beyond baseline rules. Five sections, one per skill: architecture, layout,
tokens, interaction, performance.

## Architecture — layers, specificity, nesting, file org

- Declare cascade layers once, first, before any rule populates them:
  `@layer reset, base, tokens, layout, components, utilities;`. Layer order beats specificity —
  a single class in `utilities` beats a 4-selector chain in `components`. **Unlayered styles beat
  every layer**, so a forgotten layer assignment silently wins over everything else.
- Vendor CSS goes in an early layer: `@import "lib.css" layer(vendor);` — now overridable with a
  plain class, no `!important` needed.
- Specificity wars end with layers, not with higher-specificity selectors or `!important` chains.
  Each `!important` invites a stronger one from the next person; a later layer just wins, once.
- `:where()` zeroes out specificity (useful for resettable defaults you want callers to override
  trivially); `:is()` keeps the highest specificity of its arguments. Prefer `:where()` for
  library/reset code.
- Native nesting: one level, two at most. Three levels of `&` reproduces
  `.card .header .title .icon` — high specificity, DOM-coupled, unreusable. Nesting is sugar over
  descendant selectors; it does not fix what made deep selectors brittle.
- `@scope (.card) to (.card-content)` isolates a component's rules to its own subtree and stops
  them leaking into nested unrelated components — an alternative to BEM-by-convention.
- `:has()` enables parent/sibling conditionals (`.card:has(img)`, `label:has(:invalid)`) — powerful
  but see Performance section for cost caveats on broad selectors.
- Naming: name for role/meaning (`.card--featured`), never appearance (`.blue-border-lg`,
  `.mt-20`). Appearance names become lies the moment the design changes.
- File org: one file per component/feature, colocated with markup; a dedicated `tokens.css` in an
  early layer; utilities last. Id selectors (specificity 100) are effectively unbeatable by a
  class — avoid styling by `#id`.
- Verify: `grep -rn "!important"` (each must be justified or replaced by a layer), `grep -rnE
  "#[a-zA-Z-]+\s*\{"` for id selectors, check DevTools Styles pane shows the layer each rule came
  from with losers struck through.

## Layout — grid/flex/subgrid/container-queries/logical-properties/intrinsic-sizing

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
- Grid/flex item `min-width` defaults to `auto` (\"don't shrink below content\"), so one long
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

## Design tokens — custom-properties/@property/color/theming/fluid-type

- Every repeated value is a token: color, spacing, radius, duration, easing, type size, shadow,
  z-index. A raw `#3b82f6` or bare `16px` in a component is an orphaned value.
- Two-layer token system: **primitive** tokens name what a value *is* (`--blue-500: oklch(60% 0.18
  250)`), **semantic** tokens name what it *means* (`--color-accent: var(--blue-500)`). Components
  consume only semantic tokens. Brand-color change = edit one primitive; meaning change
  (accent becomes green) = edit one semantic token. Skipping the semantic layer forces a full
  re-audit on every redesign.
- Plain custom properties are untyped strings to the browser — `transition: --angle 1s` does
  nothing, it jumps. `@property --angle { syntax: '<angle>'; inherits: false; initial-value: 0deg;
  }` gives it a type, which is what makes it interpolable/animatable.
- `oklch()` for a perceptually-uniform palette (equal lightness steps look equally light, unlike
  HSL). Derive scales with `color-mix(in oklch, var(--blue-500) 80%, white)` rather than hand-
  picking every shade — fewer things to keep in tune, and relative color syntax
  (`oklch(from var(--brand) calc(l + 0.1) c h)`) derives variants from one base.
- `light-dark(#fff, #111)` inside a single declaration replaces duplicated
  `@media (prefers-color-scheme: dark)` blocks — one token, both themes, nothing to forget to
  update in the dark copy. Requires `color-scheme: light dark` on `:root`.
- Fluid scales: `clamp(min, preferred, max)` for type and space —
  `--text-hero: clamp(3rem, 1rem + 7vw, 8rem)` interpolates continuously instead of jumping at
  four breakpoints. Prefer a `vw`-driven preferred value (optionally mixed with `rem`) so it scales
  with viewport but has hard floor/ceiling.
- Container-relative units (`cqi`) can drive component-local fluid type independent of viewport.
- Verify: `grep -rnE "#[0-9a-fA-F]{3,8}\b"` outside the token file; `grep -rnE ":\s*[0-9]+px"`
  excluding `1px`/`0px` for magic pixel values; `grep -rn "prefers-color-scheme"` — each hit, could
  it be `light-dark()`?; `grep -rn "transition:.*--"` — every animated custom property needs a
  matching `@property`.

## Interaction — states/transitions/animations/view-transitions/scroll-driven/anchor-positioning/popover

- Animate only `transform`, `opacity`, `filter`, `clip-path` — compositor-only, GPU-handled, never
  touches layout. Animating `width`/`height`/`top`/`left`/`margin` reruns layout every frame on the
  main thread; fine on a dev machine, janky on a phone.
- `@starting-style` + `transition-behavior: allow-discrete` is what animates an element in *from*
  `display: none` (or from newly-added top-layer content) — previously impossible without JS.
- Scroll-driven animation via `animation-timeline: scroll()` or `view()`, not a `scroll` event
  listener. A JS scroll handler runs on the main thread *after* the scroll already happened —
  always a frame behind — and its own reads/writes can stutter the scroll it's reacting to. A
  scroll timeline is declarative and runs on the compositor, so it cannot fall behind.
- View transitions: same-document (`document.startViewTransition(() => updateDOM())`, Baseline
  including Firefox 144) morphs between DOM states by matching `view-transition-name` on elements
  present in old and new snapshots. Cross-document view transitions (`@view-transition { navigation:
  auto }` for MPA page navigations) are **Chromium-only** — ship as progressive enhancement only;
  the navigation must work fully without it.
- Overlays: use the platform instead of a library.
  - `popover` attribute + `popovertarget` gets top-layer rendering, light-dismiss, and focus
    handling for free — no z-index fights, no manual outside-click listener.
  - `<dialog>` + `showModal()` for modal overlays; same top-layer/focus-trap benefits.
  - Anchor positioning (`anchor-name`, `position-anchor`, `position-try-fallbacks`) tethers an
    element to another and auto-flips it when it would leave the viewport — deletes a tooltip/
    popper library. Baseline in Chrome 125+, Firefox 132+, Safari 18.2+.
- `prefers-reduced-motion: reduce` must gate every non-trivial animation — not an enhancement.
  Parallax and large page transitions can trigger vestibular symptoms or seizures in affected
  users. This is one media-query block, not optional polish.
- States: hover/focus/active should feel deliberately designed, not left at UA defaults;
  `:focus-visible` for keyboard-only focus rings so mouse clicks don't show them.
- Verify: `grep -rnE "transition:.*(width|height|top|left|right|bottom|margin|padding)"` must be
  empty; `grep -rn "prefers-reduced-motion"` must not be empty; `grep -rn
  "addEventListener('scroll'"` — each hit, could it be a scroll timeline instead? DevTools
  Performance recording during the animation should show no Layout/Paint bars; toggle "Emulate CSS
  prefers-reduced-motion: reduce" and confirm the app stays fully usable.

## Performance — containment/content-visibility/selector-cost/fonts/critical-css

- Real order of impact (nearly the reverse of where people spend time): (1) render-blocking CSS,
  (2) fonts, (3) layout shift, (4) layout thrash, (5) offscreen rendering, (6) paint cost, (7)
  selector cost. Selector cost is almost never the problem — modern engines match selectors fast;
  don't spend an afternoon shortening selectors while a 400KB stylesheet blocks first paint.
- CSS blocks rendering — the browser won't paint until it has it. Inline critical above-the-fold
  CSS, defer the rest, avoid `@import` in CSS (it serializes downloads — each `@import` is a
  round-trip before the next download starts).
- `content-visibility: auto` skips layout/paint/rendering entirely for offscreen content — often
  the single biggest win on a long page (long feeds, tables, article lists). Pair with
  `contain-intrinsic-size` to reserve an estimated box so scrollbar size doesn't jump as content
  gets measured.
- `contain: layout paint` (or `contain: content`) scopes layout/paint recalculation to the
  contained subtree, stopping a change inside it from forcing recalculation of the rest of the
  page — useful on independently-updating widgets (chat panes, live tickers).
- `:has()` cost: cheap for simple, narrowly-scoped selectors; can get expensive with broad,
  unscoped, deeply-relational usage since the engine may need to evaluate subtrees. Scope it
  (`.card:has(> img)`) rather than leaving it unscoped against `*`.
- Layout shift: reserve space before content arrives. `width`/`height` attributes or `aspect-ratio`
  on `<img>`/embeds/ads let the browser allocate the box before a single byte loads. CLS is
  content moving under the user's cursor as they click — target under 0.1.
- Layout thrash in JS: read (`offsetHeight`) → write a style → read again forces a *synchronous*
  layout recalculation on every iteration of a loop. Batch all reads, then all writes.
- Fonts: default `font-display: block` hides text up to 3 seconds while a webfont loads — a fully
  "rendered" page the user can't read. `font-display: swap` (or `fallback`) shows a fallback
  immediately; pair with a metric-matched fallback font (`size-adjust`, `ascent-override`) to
  minimize the reflow when the webfont swaps in. Preload only the one truly critical weight/style;
  cap at two font families otherwise.
- Verify: `npx lighthouse --only-categories=performance`; `grep -rn "@import"` in CSS must be
  empty; `grep -rn "font-display"` — every `@font-face` needs one; DevTools Coverage tab for
  unused CSS; DevTools Performance recording for long purple Layout bars and "Forced reflow"
  warnings; Lighthouse for CLS/LCP numbers directly.
