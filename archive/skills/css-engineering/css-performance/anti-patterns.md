# Anti-patterns: performance

## An image with no dimensions

```html
<img src="hero.jpg" alt="Product">
```

The image occupies zero height until it loads, then suddenly takes 600px — and everything below it jumps
down, often exactly as the user reaches for a button. This is the largest single source of CLS on most
sites, and the fix is two attributes:

```html
<img src="hero.jpg" width="1600" height="900" alt="Product">
```

They are not the display size. They give the browser the ratio, so it can reserve the right box before the
image arrives.

## `@import` in a stylesheet

```css
@import url("components.css");
@import url("utilities.css");
```

The browser cannot discover these until `main.css` has downloaded *and parsed* — so the requests
serialize, each one a fresh round trip on the critical path, while the page cannot paint.

`<link>` tags are discovered immediately and fetched in parallel. Keep `@import` for build time only.

## `font-display: block` (i.e. the default)

```css
@font-face {
  font-family: 'Inter';
  src: url('/fonts/inter.woff2') format('woff2');
  /* no font-display */
}
```

Up to **three seconds of invisible text**. The page is laid out, painted, and blank where the words should
be. Users think it is broken and leave.

`font-display: swap;` — the fallback shows instantly.

## Preloading a font without `crossorigin`

```html
<link rel="preload" href="/font.woff2" as="font" type="font/woff2">
```

Fonts are fetched in anonymous CORS mode. Without `crossorigin`, the preloaded file cannot be used, so the
browser downloads the font **twice** — the preload has made things strictly worse.

## Preloading every font

```html
<link rel="preload" href="/inter-regular.woff2" as="font" crossorigin>
<link rel="preload" href="/inter-bold.woff2" as="font" crossorigin>
<link rel="preload" href="/inter-italic.woff2" as="font" crossorigin>
<link rel="preload" href="/display-black.woff2" as="font" crossorigin>
```

All four now compete with the CSS and the LCP image for bandwidth. Preload is a priority *reordering*, not
free speed — promoting everything promotes nothing. Preload the one or two faces the first screen needs.

## Layout thrash

```js
elements.forEach(el => {
  el.style.height = `${el.offsetHeight * 2}px`;    // read after write, every iteration
});
```

Each `offsetHeight` read after a style write forces a **synchronous layout** — the browser must stop and
recompute the whole layout, right there, mid-loop. A hundred elements, a hundred layouts, one dropped
frame. DevTools flags it as "Forced reflow".

Batch: read everything, then write everything.

## Measuring on scroll

```js
window.addEventListener('scroll', () => {
  const rect = el.getBoundingClientRect();     // forces layout, on every scroll event
  el.classList.toggle('visible', rect.top < window.innerHeight);
});
```

`IntersectionObserver` answers the same question without ever forcing layout. Or do the whole thing in CSS
with a scroll-driven animation.

## `content-visibility` without `contain-intrinsic-size`

```css
.section { content-visibility: auto; }
```

Unrendered sections have zero height, so the page's total height is wrong, the scrollbar is a lie, and it
jumps around as you scroll and things render. Always pair it:

```css
.section {
  content-visibility: auto;
  contain-intrinsic-size: auto 500px;
}
```

## `contain: size` without a size

```css
.widget { contain: strict; }      /* includes `size` */
```

`size` promises the element's dimensions do not depend on its contents — so the browser stops asking the
contents, and the widget collapses to **zero height**. `contain: content` is the safe one.

## Animating a blur

```css
.overlay { transition: backdrop-filter 300ms; }
```

Every frame re-rasterizes the blur across the whole area. It is one of the most expensive things a browser
can do, and doing it 60 times a second is how you lose all your frames. Cross-fade the opacity of a
pre-blurred layer instead.

## Shipping a whole framework's CSS for one page

DevTools → Coverage will typically show 80–95% unused on any given page. That is render-blocking bytes,
downloaded and parsed, for rules nothing on the page matches. Split by route, and purge.

## Optimizing selectors while the stylesheet blocks the paint

```css
/* Two hours spent turning this... */
.page .content .card .header .title { }
/* ...into this. */
.card__title { }
```

An excellent change — for **maintainability**. It will not measurably speed up your page. Selector matching
is not where the time goes. If the stylesheet is 400KB and render-blocking, that is where the time goes.
