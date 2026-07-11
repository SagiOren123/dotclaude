# Delivery and fonts

## CSS is render-blocking, by design

The browser will not paint until it has parsed the CSS — otherwise it would flash unstyled content. So
every byte of stylesheet in the critical path is time the user spends looking at nothing.

That makes **delivery** the first optimization, and it dominates everything else in this skill.

## Never `@import` in CSS

```css
/* main.css */
@import url("components.css");    /* the browser cannot even DISCOVER this until main.css has parsed */
```

Requests **serialize**: fetch `main.css`, parse it, discover the import, fetch that, parse it, discover its
imports… Each level is another round trip on the critical path.

```html
<link rel="stylesheet" href="main.css">
<link rel="stylesheet" href="components.css">    <!-- both discovered and fetched immediately -->
```

Use `@import` only at **build time**, where a bundler inlines it and nothing is fetched at runtime. (The
`@import ... layer()` form is genuinely useful for assigning third-party CSS to a layer — but then it,
too, should be bundled.)

## Inline the critical CSS, defer the rest

For the fastest possible first paint: inline what the above-the-fold content needs, and load the rest
without blocking.

```html
<style>
  /* Critical: tokens, reset, layout shell, header, hero. Keep it small — this is in the HTML. */
</style>

<link rel="stylesheet" href="main.css" media="print" onload="this.media='all'">
<noscript><link rel="stylesheet" href="main.css"></noscript>
```

The `media="print"` trick makes the stylesheet non-blocking (the browser fetches it at low priority
without waiting), and the `onload` promotes it to `all` when it arrives.

This is worth doing for a landing page where first paint is the metric. For an application behind a login,
it usually is not — one cached stylesheet is simpler and the second visit is free.

## Ship only what the page uses

DevTools → **Coverage** → reload. It shows the percentage of each stylesheet that this page never used. A
typical result on a page using a full UI framework is 80–95% unused.

The fixes, in order of leverage:

- **Split by route** and load per-page CSS with the page.
- **Purge unused rules** at build (Tailwind and similar do this by default; for hand-written CSS,
  PurgeCSS).
- **Delete dead CSS.** It accumulates faster than anything else in a codebase, because nobody dares remove
  a rule they cannot prove is unused. Coverage is the proof.

## Font loading: the two failure modes

**FOIT** (Flash of Invisible Text) — the text is *there*, laid out, but painted in nothing while the font
loads. This is the **default** (`font-display: block`): up to 3 seconds of blank space where your heading
should be. The page looks broken.

**FOUT** (Flash of Unstyled Text) — the fallback shows immediately, then swaps. The user can read
instantly; the cost is a visible reflow when the swap happens.

FOUT beats FOIT every time. Text the user can read beats text that is invisible.

```css
@font-face {
  font-family: 'Inter';
  src: url('/fonts/inter.woff2') format('woff2');
  font-display: swap;              /* show the fallback immediately, swap when ready */
  font-weight: 100 900;            /* a variable font: one file, every weight */
}
```

## Kill the swap shift with metric overrides

`swap` causes a reflow because the fallback font has different metrics — different x-height, different
advance widths — so text re-wraps when the real font lands. The descriptors let you *match the fallback's
metrics to the webfont*, so the swap is nearly invisible:

```css
@font-face {
  font-family: 'Inter Fallback';
  src: local('Arial');
  size-adjust: 107%;
  ascent-override: 90%;
  descent-override: 22%;
  line-gap-override: 0%;
}

body {
  font-family: 'Inter', 'Inter Fallback', sans-serif;
}
```

Now the fallback occupies almost exactly the same space, and the swap does not move anything. This is how
you get FOUT's instant readability *without* FOUT's layout shift — and it is the single highest-value font
technique there is. (Next.js's font optimization generates these numbers automatically; the tool
`fontaine` does it for any stack.)

## Preload the one font that matters

```html
<link rel="preload" href="/fonts/inter.woff2" as="font" type="font/woff2" crossorigin>
```

Fonts are discovered *late* — only when the CSS has parsed and something needs them. A preload starts the
fetch immediately.

**`crossorigin` is required**, even for a same-origin font. Fonts are fetched in anonymous CORS mode;
without the attribute the browser fetches the font *twice* and your preload is worse than useless.

Preload only the one or two faces the first screen actually needs. Preloading six fonts competes with the
CSS and the LCP image for bandwidth, and makes everything slower.

## Subset

A full font supports Cyrillic, Greek, Vietnamese, and a thousand glyphs you will never render. Subsetting
to the characters you use routinely cuts a font by 70%+.

```css
@font-face {
  font-family: 'Inter';
  src: url('/fonts/inter-latin.woff2') format('woff2');
  unicode-range: U+0000-00FF, U+2000-206F;    /* the browser only downloads it if a glyph is needed */
}
```

And prefer a **variable font**: one file covering every weight, usually smaller than the two or three
static weights it replaces.

## Two fonts, at most

Each family is a new connection, a new download, and a new source of shift. A body face and a display face
is a complete typographic system. A third needs a reason.
