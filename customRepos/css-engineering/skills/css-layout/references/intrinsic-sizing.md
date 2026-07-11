# Intrinsic sizing and logical properties

## Describe constraints; let the browser solve

A breakpoint is a guess about a width. An intrinsic rule is a statement about what the content needs — and
it is right at every width, including the ones you never tested.

```css
/* A guess, repeated four times */
.sidebar { width: 300px; }
@media (width < 64rem) { .sidebar { width: 240px; } }
@media (width < 48rem) { .sidebar { width: 100%; } }

/* A constraint */
.sidebar { inline-size: clamp(240px, 25%, 320px); }
```

The functions:

```css
width: min(100%, 60ch);        /* the SMALLER: never wider than 60ch, never overflow the parent */
width: max(300px, 50%);        /* the LARGER: at least 300px */
width: clamp(240px, 25%, 320px);  /* min, preferred, max */
```

`min()` is the workhorse — `min(100%, 60ch)` is "as wide as it wants, but never overflowing", which is the
answer to a surprising share of layout problems.

## The intrinsic keywords

```css
width: min-content;     /* as narrow as possible without overflowing (the longest word) */
width: max-content;     /* as wide as the content wants, ignoring the parent — can overflow */
width: fit-content;     /* max-content, but capped by the available space. Usually the one you want. */
```

`fit-content` is how you size a box to its content without it running off the screen:

```css
.badge { inline-size: fit-content; }      /* shrink-wrap, safely */
```

## `min-width: 0` — the overflow bug

The most-hit layout bug in modern CSS, and it has one cause: **a grid or flex item's minimum size defaults
to its content**, not to zero.

```css
.grid { display: grid; grid-template-columns: 1fr 1fr; }
```

One column contains a long URL, a `<pre>` block, or a `<table>`. That content cannot break, so the track
refuses to shrink below it, and the grid overflows the page — producing a horizontal scrollbar whose
source is maddening to find, because the *grid* looks fine in DevTools.

Three fixes, all valid:

```css
.grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }   /* at the container */
.grid > * { min-width: 0; }                                        /* at the item */
.item { overflow: hidden; }                                        /* also establishes the minimum */
```

For flex: `flex: 1` still leaves `min-width: auto`, so the same trap applies. `.item { flex: 1; min-width: 0; }`

And for the text itself:

```css
.prose { overflow-wrap: break-word; }        /* break a long word rather than overflow */
```

## Logical properties

Physical properties assume the world reads left-to-right, top-to-bottom. Logical ones follow the writing
mode, so the layout mirrors correctly in Arabic or Hebrew with no work at all.

| Physical | Logical |
|---|---|
| `width` / `height` | `inline-size` / `block-size` |
| `margin-left` / `margin-right` | `margin-inline-start` / `margin-inline-end` |
| `margin-top` / `margin-bottom` | `margin-block-start` / `margin-block-end` |
| `padding-left` + `padding-right` | `padding-inline` (one declaration, both sides) |
| `padding-top` + `padding-bottom` | `padding-block` |
| `border-left` | `border-inline-start` |
| `top: 0; left: 0` | `inset-block-start: 0; inset-inline-start: 0` — or just `inset: 0` |
| `text-align: left` | `text-align: start` |

The shorthands are worth it on their own — `padding-inline: var(--space-4)` replaces two declarations, and
`margin-inline: auto` is the modern horizontal centering.

```css
.prose {
  max-inline-size: 65ch;
  margin-inline: auto;
  padding-inline: var(--space-4);
}
```

This is correct in every writing mode, and it is *shorter*. There is no reason left to write physical
properties.

## Aspect ratio

```css
.video { aspect-ratio: 16 / 9; }
.avatar { aspect-ratio: 1; inline-size: 48px; }
```

Replaces the padding-top percentage hack entirely. On images it also prevents layout shift while loading —
though the real fix there is `width` and `height` attributes on the `<img>` itself, which give the browser
the ratio before any CSS loads.

## Images that behave

```css
img {
  max-inline-size: 100%;      /* never overflow the container */
  block-size: auto;           /* keep the aspect ratio */
}
```

Two lines in your reset, and images stop breaking layouts. When an image must fill a fixed box without
distorting:

```css
.hero__image {
  inline-size: 100%;
  block-size: 100%;
  object-fit: cover;          /* fill the box, crop the overflow */
  object-position: center;
}
```

`object-fit: cover` is the answer to "the image is stretched" — a stretched image is almost always a fixed
width *and* height with no `object-fit`.
