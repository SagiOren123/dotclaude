# Checklist: performance

Run before calling the page done.

## Delivery

- [ ] No `@import` in a runtime stylesheet (requests serialize on the critical path)
- [ ] DevTools Coverage has been checked; CSS is split by route or purged
- [ ] Critical CSS is inlined and the rest deferred — where first paint is the metric
- [ ] Dead CSS has been deleted, not left in place

## Fonts

- [ ] Every `@font-face` declares `font-display: swap` (the default is up to 3s of invisible text)
- [ ] A metric-matched fallback (`size-adjust`, `ascent-override`) removes the swap's layout shift
- [ ] Only the one or two critical faces are preloaded
- [ ] Every font preload has `crossorigin` (without it the font downloads twice)
- [ ] Fonts are subset, and a variable font replaces multiple static weights
- [ ] At most two font families

## Layout shift (CLS < 0.1)

- [ ] Every `<img>` has `width` and `height` attributes, or an `aspect-ratio`
- [ ] Every embed, ad, and async slot has reserved space
- [ ] Skeletons are the same size as the content they become
- [ ] Nothing is injected above existing content (a banner is an overlay, or its space is reserved)
- [ ] Movement uses `transform`, which causes no shift

## Rendering work

- [ ] Long pages of independent sections use `content-visibility: auto`
- [ ] Every `content-visibility: auto` has a `contain-intrinsic-size`
- [ ] `content-visibility` is not applied to content that must be findable with Ctrl+F
- [ ] Self-contained widgets use `contain: content` (never `size` without an explicit size)

## JavaScript-driven layout

- [ ] No read-after-write loop forces synchronous layout (no "Forced reflow" in a Performance profile)
- [ ] Reads and writes are batched
- [ ] Visibility is detected with `IntersectionObserver`, size with `ResizeObserver` — not by measuring on scroll/resize
- [ ] No scroll listener drives an animation

## Paint

- [ ] No blur or `backdrop-filter` is animated
- [ ] `backdrop-filter` over large, frequently repainting areas has been tested on a mid-range device
- [ ] No enormous shadow blur sits on a scrolling list

## Measurement

- [ ] Lighthouse has been run; LCP, CLS, and INP are within budget
- [ ] The page was profiled on a throttled CPU, not just on the development machine
