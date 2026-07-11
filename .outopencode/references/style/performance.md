# Performance — containment/content-visibility/selector-cost/fonts/critical-css

Part of the style deep dive. Siblings: `architecture.md`, `layout.md`, `tokens.md`, `interaction.md`.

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
