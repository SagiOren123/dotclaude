# Layout shift and thrash

## CLS is content moving under the user

Cumulative Layout Shift measures how much the page jumps *after* it has painted. It is the most
user-hostile metric there is: the user goes to click a link, an ad or an image loads above it, everything
moves down, and they click something else. Target **CLS < 0.1**.

Every shift has the same cause: **something arrived and needed space that was not reserved for it.**

## Images: always give the dimensions

```html
<img src="hero.jpg" alt="…">                              <!-- height 0 until it loads, then it jumps -->
<img src="hero.jpg" width="1600" height="900" alt="…">    <!-- the box is reserved immediately -->
```

The attributes are not the display size — CSS still controls that. They give the browser the **aspect
ratio**, so it can compute the correct height from the width before a single byte of image has arrived.

With the standard responsive-image CSS, they work together perfectly:

```css
img {
  max-inline-size: 100%;
  block-size: auto;         /* the ratio from the attributes fills in the height */
}
```

If the dimensions are genuinely unknown, declare the ratio:

```css
.thumbnail { aspect-ratio: 16 / 9; }
```

## Reserve space for everything else that arrives late

```css
/* An ad or an embed slot */
.ad-slot { min-block-size: 250px; }

/* A skeleton must be the same size as the content it becomes —
   otherwise the skeleton itself causes the shift it exists to prevent. */
.skeleton-row { block-size: 48px; }

/* A banner that may appear */
.banner-slot { min-block-size: 3rem; }
```

The skeleton case is the one people get wrong: a skeleton that is shorter than the real content just moves
the shift later.

## Never inject content above existing content

A cookie banner, a promo bar, or a "you have unsaved changes" notice inserted at the top of the document
pushes the entire page down — after the user has started reading it.

Use an overlay (`position: fixed`) that takes no space in flow, or reserve the space from the start.

## Fonts

A font swap re-wraps text, which moves everything below it. Match the fallback's metrics with
`size-adjust` and the `*-override` descriptors — see `delivery.md`. This is usually the second-largest
contributor to CLS after images.

## Layout thrash: the JavaScript side

The browser batches style changes and computes layout once, at the end of the frame — **unless you ask it
for a value that depends on the layout**, in which case it must compute it *right now*, synchronously.

```js
for (const el of elements) {
  el.style.height = `${el.offsetHeight * 2}px`;   // READ then WRITE, then READ again next iteration
}
```

The read (`offsetHeight`) after the previous iteration's write forces a **synchronous layout**, every
single time around the loop. A hundred elements is a hundred full layouts, and the frame budget is
long gone.

The fix is to batch: all the reads, then all the writes.

```js
const heights = elements.map(el => el.offsetHeight);   // read phase — one layout
elements.forEach((el, i) => {                          // write phase — no reads, no forced layout
  el.style.height = `${heights[i] * 2}px`;
});
```

The properties that force layout when read: `offsetTop/Left/Width/Height`, `clientTop/Left/Width/Height`,
`scrollTop/Left/Width/Height`, `getComputedStyle()`, `getBoundingClientRect()`, `focus()`, and
`scrollIntoView()`.

DevTools Performance flags these as **"Forced reflow"** with a warning triangle. If you see one in a loop,
that is your frame.

## Prefer the observers

Anything that measures on every scroll or resize event is doing this by construction. The observers do the
same job without forcing layout:

- `IntersectionObserver` — is it visible? (instead of comparing `getBoundingClientRect()` on scroll)
- `ResizeObserver` — did it change size? (instead of measuring on resize)
- **Scroll-driven animations** — do the animation entirely in CSS, on the compositor. See
  `../~/gitClones/dotclaude/customRepos/css-engineering/skills/css-interaction/references/animation.md`.

## Transform, not layout, for movement

An element animated with `top`/`left`/`width` re-lays-out on every frame, and — if it is in normal flow —
moves its siblings too. `transform` moves only the pixels, on the GPU, and **causes no layout shift at
all** (CLS explicitly ignores transform-based movement, because it does not disturb anything else).

This is another reason the animation rule is what it is.
