# Anti-patterns: layout

## A media query inside a component

```css
.card { display: block; }

@media (width >= 48rem) {
  .card { display: grid; grid-template-columns: 200px 1fr; }
}
```

The card goes horizontal on a wide *screen* — including when it is sitting in a 280px sidebar, where it
now has 280px and a two-column layout. The component is asking the wrong question.

```css
@container (width >= 30rem) { .card { ... } }
```

## Querying the container from inside itself

```css
.card {
  container-type: inline-size;
}
@container (width >= 30rem) {
  .card { grid-template-columns: 200px 1fr; }    /* silently never matches */
}
```

A container query styles the container's *descendants*. Styling the container from its own query would be
circular — its size would depend on a rule that depends on its size. You need a wrapper element.

## The unexplained horizontal scrollbar

```css
.grid { display: grid; grid-template-columns: 1fr 1fr; }
```

One cell holds a long URL or a `<pre>`. `1fr` is `minmax(auto, 1fr)`, and that `auto` minimum means the
track will not shrink below its content — so the grid overflows the viewport and you get a horizontal
scrollbar with no obvious source.

```css
.grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
```

## Flexbox reimplementing grid

```css
.cards { display: flex; flex-wrap: wrap; margin: -8px; }
.card  { flex: 0 0 33.333%; padding: 8px; }
.card:nth-child(3n) { margin-right: 0; }
```

Percentage widths that fight the box model, negative margins to fake a gutter, and an `nth-child` rule to
patch the last column. All of it is:

```css
.cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: var(--space-4); }
```

## `auto-fit` without a `min()`

```css
grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
```

On a viewport narrower than 280px, the track is still 280px — and the page scrolls sideways.

```css
grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
```

## `100vh` on mobile

```css
.hero { height: 100vh; }
```

`vh` is the viewport **with the browser chrome hidden**, so on mobile the hero is taller than what you can
see, and its bottom is cut off until the user scrolls. `100dvh` is the dynamic viewport height, which is
what you meant. (`svh` and `lvh` give you the small and large variants explicitly.)

## Physical properties

```css
.card { margin-left: 16px; padding-right: 24px; text-align: left; }
```

The day the product ships in Arabic, every one of these is mirrored wrong. `margin-inline-start`,
`padding-inline-end`, `text-align: start` — and they are shorter, because `padding-inline` sets both
sides at once.

## Layout by absolute positioning

```css
.sidebar { position: absolute; left: 0; width: 300px; }
.main    { margin-left: 300px; }
```

The sidebar is out of flow, so nothing responds to it — the footer runs underneath it, and the `300px` is
now hardcoded in two places that must be kept in sync by hand. This is a two-column grid.

## A fixed height on anything containing text

```css
.card { height: 240px; }
```

Translate the copy into German, or let a user bump their font size, and it overflows. Use `min-height` and
let the content decide.

## A stretched image

```css
.avatar { width: 48px; height: 48px; }      /* a non-square source is now squashed */
```

`object-fit: cover;` — fill the box, crop the excess, keep the proportions.

## Floats for layout

```css
.col { float: left; width: 33%; }
.row::after { content: ""; display: table; clear: both; }
```

A clearfix in 2026. Floats are for wrapping text around an image. This is grid.
