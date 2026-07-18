---
name: css-performance
description: Make CSS fast to a consistent standard — eliminate render-blocking and layout thrash, use contain and content-visibility to skip work, prevent layout shift with reserved space, load fonts without FOIT or FOUT, ship only the CSS a page needs, and keep the selector and paint cost low. Use when asked to fix slow rendering, layout shift or CLS, a janky scroll, a large stylesheet, slow font loading, render-blocking CSS, or to improve Core Web Vitals.
---

# CSS Performance

Produces pages that paint quickly and do not jump: no render-blocking beyond the critical path, offscreen
work skipped entirely, and every element that arrives late having had its space reserved in advance.

The rules are in `~/gitClones/dotclaude/customRepos/css-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **CSS blocks rendering.** The browser will not paint until it has the CSS. That makes stylesheet size
   and delivery the first thing on the critical path, before any of the micro-optimizations people reach
   for. `references/delivery.md`.
2. **Reserve the space.** Every image, ad, embed, and late-arriving component gets its box *before* it
   arrives. Layout shift is content moving under a user's cursor as they click.
   `references/layout-shift.md`.
3. **Skip the work you do not need.** `content-visibility: auto` tells the browser not to render offscreen
   content at all — often the single biggest win on a long page.
   `references/containment.md`.
4. **Fonts show text immediately.** `font-display: swap` plus a metric-matched fallback: never a
   three-second blank space where the heading should be. `references/delivery.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## Where the time actually goes

In rough order of impact — which is nearly the reverse of the order people optimize in:

1. **Render-blocking CSS** — the page cannot paint at all until it arrives.
2. **Fonts** — invisible or shifting text, for seconds.
3. **Layout shift** — the page is painted, but it jumps.
4. **Layout thrash** — JavaScript forcing synchronous layout in a loop.
5. **Offscreen rendering** — laying out 10,000 rows nobody has scrolled to.
6. **Paint cost** — huge shadows, blurs, filters.
7. **Selector cost** — almost never the problem. Modern engines match selectors extremely fast.

Do not spend an afternoon shortening selectors while a 400KB stylesheet blocks the first paint.

## References

| File | Covers |
|---|---|
| `references/delivery.md` | Render-blocking, critical CSS, unused CSS, `@import`, font loading |
| `references/layout-shift.md` | CLS, reserving space, `aspect-ratio`, font-metric fallbacks, layout thrash |
| `references/containment.md` | `contain`, `content-visibility`, `contain-intrinsic-size`, paint cost, `:has()` cost |

## The three most often broken

**Layout shift from an image with no dimensions.** The image arrives, the page reflows, and the button the
user was about to click moves out from under their cursor. `width` and `height` attributes on the `<img>`
(or an `aspect-ratio`) let the browser reserve the box before a single byte of image has loaded.
`references/layout-shift.md`.

**Layout thrash in JavaScript.** Read `offsetHeight`, write a style, read again — each read after a write
forces the browser to *synchronously re-run layout*, right there in the loop. A hundred elements is a
hundred forced layouts, and the frame is gone. Batch every read, then every write.
`references/layout-shift.md`.

**Fonts that hide the text.** The default (`font-display: block`) means up to 3 seconds of *invisible*
text while a webfont loads. The user sees a blank page that is, technically, fully rendered. `swap` shows
the fallback immediately. `references/delivery.md`.

## Verify

```bash
# What is actually shipping:
npx lighthouse https://localhost:3000 --only-categories=performance

grep -rn "@import" src --include=*.css     # @import in CSS serializes downloads — must be empty
grep -rn "font-display" src --include=*.css   # every @font-face needs one
```

In DevTools: **Coverage** (how much CSS is unused on this page), **Performance** (record and look for long
purple Layout bars, and for "Forced reflow" warnings), and **Lighthouse** for CLS and LCP.

Performance is right when: nothing render-blocking is unnecessary, CLS is under 0.1, no forced reflow
appears in a profile, long pages use `content-visibility`, and text is visible immediately in every font
scenario.
