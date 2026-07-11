# Anti-patterns: style

Worked wrong → why → right examples, one section per style topic. No preprocessor section
exists here because there's no preprocessor source material to draw from yet.

## Architecture

### The specificity arms race

```css
.card h2                      { color: navy; }
.sidebar .card h2             { color: teal; }      /* someone needed to override */
#app .sidebar .card h2        { color: red; }       /* someone needed to override that */
#app .sidebar .card h2        { color: green !important; }   /* and now nobody can override anything */
```

Every step was locally reasonable. The result is a stylesheet where nobody can change a colour without
escalating, and `!important` is the only move left.

Layers make the fight structurally impossible: put the override in a later layer and a single class wins.

### `!important` as a first resort

```css
.btn { background: blue !important; }
```

It says "I could not work out why my rule was losing, so I opted out of the cascade." The next person
must now also opt out. Find the rule that was beating you — DevTools strikes it through — and fix the
layer or the selector.

### Unlayered styles

```css
@layer components {
  .card { color: red; }
}

.card { color: blue; }        /* not in a layer — silently beats every layer */
```

The most confusing bug in a layered codebase, because the rule looks identical to the one it is beating.
Everything goes in a layer.

### Declaring the layer order too late

```css
@layer components {
  .card { }
}

@layer reset, base, components;    /* too late — the order was already fixed by first use */
```

Layers are ordered by their **first appearance**. Using `@layer components { }` before the order line
registers `components` first, and your intended order is ignored. The order line goes at the very top.

### Nesting to four levels because it is now easy

```css
.card {
  & .header {
    & .nav {
      & a {
        &:hover { color: red; }    /* .card .header .nav a:hover — 0-4-1 */
      }
    }
  }
}
```

Native nesting is not a licence to write the selectors that made Sass codebases unmaintainable. It
compiles to exactly the same thing. Nest to *attach* (`&:hover`, `&--modifier`), not to *descend*.

### Names that describe the pixels

```css
.mt-20 { margin-top: 20px; }
.red-title { color: red; }
.sidebar-300 { width: 300px; }
```

The design changes; now `.red-title` is blue, `.mt-20` is 24px, and the sidebar is 280. You either lie in
the CSS or rename every call site in the HTML.

(Utility frameworks break this rule *by design* — but there the names are mechanical and generated, never
read as a claim about meaning. The failure mode is inventing your own half-utility vocabulary by hand.)

### An id in a selector

```css
#header .nav a { }        /* specificity 1-1-1 */
```

Nothing built from classes can override it, so every future override must also use the id — and now the
id is load-bearing and the component cannot be reused twice on a page. Ids are for JavaScript and
fragment links, not styling.

### The catch-all file

```
styles/
├── main.css
├── utils.css
├── misc.css          ← what is in here?
├── overrides.css     ← overriding what?
└── fixes.css         ← fixing what?
```

Three files whose names guarantee nobody will ever confidently delete anything from them. Everything
lands there, nothing leaves. One file per component, named for the component.

### Fighting a component library with wrapper selectors

```css
.my-app .ant-btn.ant-btn-primary { background: red; }
```

Matching a library's specificity by prefixing is a treadmill — their next release changes a selector and
your override dies silently. Import the library into a `vendor` layer and override it with a plain class.

### Duplicating a value instead of tokenizing it

```css
.card   { border-radius: 8px; }
.dialog { border-radius: 8px; }
.input  { border-radius: 8px; }      /* three places to change, and one will be missed */
```

`var(--radius-md)`. See the Design tokens section below.

## Layout

### A media query inside a component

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

### Querying the container from inside itself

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

### The unexplained horizontal scrollbar

```css
.grid { display: grid; grid-template-columns: 1fr 1fr; }
```

One cell holds a long URL or a `<pre>`. `1fr` is `minmax(auto, 1fr)`, and that `auto` minimum means the
track will not shrink below its content — so the grid overflows the viewport and you get a horizontal
scrollbar with no obvious source.

```css
.grid { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); }
```

### Flexbox reimplementing grid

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

### `auto-fit` without a `min()`

```css
grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
```

On a viewport narrower than 280px, the track is still 280px — and the page scrolls sideways.

```css
grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
```

### `100vh` on mobile

```css
.hero { height: 100vh; }
```

`vh` is the viewport **with the browser chrome hidden**, so on mobile the hero is taller than what you can
see, and its bottom is cut off until the user scrolls. `100dvh` is the dynamic viewport height, which is
what you meant. (`svh` and `lvh` give you the small and large variants explicitly.)

### Physical properties

```css
.card { margin-left: 16px; padding-right: 24px; text-align: left; }
```

The day the product ships in Arabic, every one of these is mirrored wrong. `margin-inline-start`,
`padding-inline-end`, `text-align: start` — and they are shorter, because `padding-inline` sets both
sides at once.

### Layout by absolute positioning

```css
.sidebar { position: absolute; left: 0; width: 300px; }
.main    { margin-left: 300px; }
```

The sidebar is out of flow, so nothing responds to it — the footer runs underneath it, and the `300px` is
now hardcoded in two places that must be kept in sync by hand. This is a two-column grid.

### A fixed height on anything containing text

```css
.card { height: 240px; }
```

Translate the copy into German, or let a user bump their font size, and it overflows. Use `min-height` and
let the content decide.

### A stretched image

```css
.avatar { width: 48px; height: 48px; }      /* a non-square source is now squashed */
```

`object-fit: cover;` — fill the box, crop the excess, keep the proportions.

### Floats for layout

```css
.col { float: left; width: 33%; }
.row::after { content: ""; display: table; clear: both; }
```

A clearfix in 2026. Floats are for wrapping text around an image. This is grid.

## Design tokens

### The hardcoded value

```css
.card   { background: #ffffff; border-radius: 8px; padding: 16px; }
.dialog { background: #ffffff; border-radius: 8px; padding: 16px; }
.popover{ background: #fff;    border-radius: 8px; padding: 16px; }
```

Three components, one design decision, six places to change it — and note `#ffffff` vs `#fff`, so even a
find-and-replace misses one. When dark mode arrives, every one of these is a bug.

```css
.card { background: var(--color-surface); border-radius: var(--radius-md); padding: var(--space-4); }
```

### Components using primitive tokens

```css
.btn { background: var(--blue-500); }        /* the component now knows the brand is blue */
```

`--blue-500` is a *primitive* — it names a colour. When the brand becomes green, either you rename
`--blue-500` to hold green (a lie), or you edit every component. Components consume **semantic** tokens:

```css
:root { --color-accent: var(--blue-500); }
.btn { background: var(--color-accent); }    /* one edit to rebrand */
```

### Dark mode as a duplicated block

```css
:root { --color-text: #111; --color-surface: #fff; }

@media (prefers-color-scheme: dark) {
  :root { --color-text: #eee; --color-surface: #111; }
}
```

Every new token must now be added twice. Eventually one is forgotten — and that token is the one that
renders dark grey on near-black. `light-dark()` puts both values in one declaration, so forgetting is not
possible.

### `light-dark()` without `color-scheme`

```css
:root {
  --color-text: light-dark(#111, #eee);      /* silently always light — nothing switches */
}
```

`light-dark()` reads `color-scheme`. Without `color-scheme: light dark` on `:root`, it never resolves to
the dark value. There is no warning.

### Transitioning an unregistered custom property

```css
:root { --angle: 0deg; }
.el { transition: --angle 500ms; }
.el:hover { --angle: 180deg; }        /* it JUMPS. No animation, no error. */
```

An unregistered custom property is an untyped token stream — the browser has no idea how to interpolate
between two of them. Register it with `@property` and declare `syntax: '<angle>'`.

### `clamp()` with a viewport-only preferred value

```css
h1 { font-size: clamp(2rem, 5vw, 4rem); }
```

The middle term ignores the user's zoom and default font size, so a user who needs bigger text cannot get
it. It is a WCAG 1.4.4 failure and it looks fine in every test you will run. Add a `rem` term:
`clamp(2rem, 1rem + 4vw, 4rem)`.

### `line-height` with a unit

```css
body { line-height: 24px; }
```

It does not scale. Every child that changes font size inherits `24px` — so a 32px heading gets 24px of
line height and overlaps itself. Line height is unitless: `1.5`.

### Mixing colours in sRGB

```css
--hover: color-mix(in srgb, var(--color-accent) 80%, black);
```

sRGB interpolation passes through muddy, desaturated middles. `in oklch` stays vivid across the mix. Same
code, better colour.

### Off-scale values

```css
.card { padding: 18px; }        /* 16 looked a bit tight */
```

The spacing scale exists so that a layout has rhythm. One 18 becomes a 22 somewhere else, and now there
is no scale — just a pile of numbers somebody eyeballed. Take the next step up.

### A colour named for what it looks like

```css
--color-dark-gray: #333;        /* in dark mode, this is the LIGHT text */
```

The name is false under the other theme. Name the role — `--color-text` — not the value.

### The z-index arms race

```css
.dropdown { z-index: 100; }
.modal    { z-index: 9999; }
.tooltip  { z-index: 99999; }
.toast    { z-index: 999999; }
```

Nobody knows what should be on top; everyone just adds a nine. Declare the stacking order once, as an
ordered set of tokens, and the argument becomes visible and settleable.

### Fluid everything

```css
--radius: clamp(4px, 1vw, 16px);
--border-width: clamp(1px, 0.2vw, 3px);
```

A border radius does not want to breathe with the viewport, and a fluid border width will render at
1.3px and look blurry. `clamp()` is for values that genuinely scale with available space: type, section
spacing, heroes.

## Interaction

### Animating layout properties

```css
.panel { transition: width 300ms, height 300ms; }
.card  { transition: top 200ms, left 200ms; }
```

Every frame re-runs layout for the subtree, on the main thread, 60 times a second. It is smooth on your
laptop and visibly janky on a phone — which is why it gets shipped.

```css
.panel { transition: transform 300ms; }      /* scaleX / scaleY */
.card  { transition: transform 200ms; }      /* translate */
```

### `transition: all`

```css
.btn { transition: all 300ms; }
```

Animates every property that changes — including ones you did not think about, ones the design system adds
later, and ones the browser adds next year. A hover that was meant to change the background now also
animates a `width` change from an unrelated rule, and janks.

Name the properties.

### A scroll listener driving an animation

```js
window.addEventListener('scroll', () => {
  bar.style.width = `${(scrollY / max) * 100}%`;    // main thread, AND a layout property
});
```

Two bugs at once: it runs on the main thread after the scroll has already painted (so it lags by a frame),
and it animates `width` (so each of those frames re-runs layout). The scroll itself stutters as a result.

```css
.progress { animation: grow linear; animation-timeline: scroll(); transform-origin: left; }
@keyframes grow { from { transform: scaleX(0); } to { transform: scaleX(1); } }
```

### Motion with no reduced-motion fallback

```css
.hero { animation: parallax linear; animation-timeline: scroll(); }
```

For a user with a vestibular disorder, a large parallax can cause genuine nausea. The media query is one
block, and leaving it out is not a stylistic choice.

### `animation-duration: none` under reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; }
}
```

An animation that never runs never fires `animationend` — so any JavaScript waiting on that event to clean
up, remove a class, or advance a step **hangs forever**. Use `0.01ms`, which completes instantly and still
fires.

### Hover-only affordances

```css
.card__actions { opacity: 0; }
.card:hover .card__actions { opacity: 1; }
```

There is no hover on a touchscreen, and a keyboard user never triggers it — so the actions are unreachable
for both. At minimum, add `:focus-within`:

```css
.card:hover .card__actions,
.card:focus-within .card__actions { opacity: 1; }
```

### `outline: none`

```css
button:focus { outline: none; }
```

The application is now unusable by keyboard — the user cannot see where they are. If the default ring is
ugly, replace it:

```css
button:focus-visible {
  outline: 2px solid var(--color-accent);
  outline-offset: 2px;
}
```

`:focus-visible` (rather than `:focus`) is what shows the ring for keyboard users and not on a mouse
click — which is what people actually wanted when they reached for `outline: none`.

### A hand-built modal

```html
<div class="modal-overlay">
  <div class="modal" style="z-index: 9999">…</div>
</div>
```

No focus trap, no Escape handling, no inertness (a screen reader user can still tab into the page behind
it), a z-index that will lose a fight eventually, and it will be clipped by any ancestor with
`overflow: hidden`.

`<dialog>` + `showModal()` gives every one of those, correctly, for free.

### A `view-transition-name` reused in a list

```css
.card { view-transition-name: card; }      /* every card has the same name */
```

Two elements sharing a name means the transition is **skipped entirely** — silently, with no error. Names
must be unique at the moment of the transition.

### Depending on a cross-document view transition

```css
@view-transition { navigation: auto; }
```

Fine to include — but Firefox and Safari do not support cross-document transitions, so if the design only
makes sense with the morph, most of your users are seeing a broken version. Enhancement only.

### `will-change` on everything

```css
* { will-change: transform; }
.card { will-change: transform, opacity; }     /* on 200 cards */
```

Each promoted element gets its own compositor layer and its own memory. Two hundred layers is slower than
none. Apply it immediately before an animation, on the specific element, and remove it after — or just
leave it out, because the browser already promotes what it is animating.

### An animation that outstays its welcome

```css
.modal { transition: opacity 800ms; }
```

Past about 400ms an interaction stops feeling responsive and starts feeling broken. Hovers are ~150ms,
panels ~300ms. Long durations are for one deliberate, meaningful moment — not for a dropdown.

## Performance

### An image with no dimensions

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

### `@import` in a stylesheet

```css
@import url("components.css");
@import url("utilities.css");
```

The browser cannot discover these until `main.css` has downloaded *and parsed* — so the requests
serialize, each one a fresh round trip on the critical path, while the page cannot paint.

`<link>` tags are discovered immediately and fetched in parallel. Keep `@import` for build time only.

### `font-display: block` (i.e. the default)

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

### Preloading a font without `crossorigin`

```html
<link rel="preload" href="/font.woff2" as="font" type="font/woff2">
```

Fonts are fetched in anonymous CORS mode. Without `crossorigin`, the preloaded file cannot be used, so the
browser downloads the font **twice** — the preload has made things strictly worse.

### Preloading every font

```html
<link rel="preload" href="/inter-regular.woff2" as="font" crossorigin>
<link rel="preload" href="/inter-bold.woff2" as="font" crossorigin>
<link rel="preload" href="/inter-italic.woff2" as="font" crossorigin>
<link rel="preload" href="/display-black.woff2" as="font" crossorigin>
```

All four now compete with the CSS and the LCP image for bandwidth. Preload is a priority *reordering*, not
free speed — promoting everything promotes nothing. Preload the one or two faces the first screen needs.

### Layout thrash

```js
elements.forEach(el => {
  el.style.height = `${el.offsetHeight * 2}px`;    // read after write, every iteration
});
```

Each `offsetHeight` read after a style write forces a **synchronous layout** — the browser must stop and
recompute the whole layout, right there, mid-loop. A hundred elements, a hundred layouts, one dropped
frame. DevTools flags it as "Forced reflow".

Batch: read everything, then write everything.

### Measuring on scroll

```js
window.addEventListener('scroll', () => {
  const rect = el.getBoundingClientRect();     // forces layout, on every scroll event
  el.classList.toggle('visible', rect.top < window.innerHeight);
});
```

`IntersectionObserver` answers the same question without ever forcing layout. Or do the whole thing in CSS
with a scroll-driven animation.

### `content-visibility` without `contain-intrinsic-size`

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

### `contain: size` without a size

```css
.widget { contain: strict; }      /* includes `size` */
```

`size` promises the element's dimensions do not depend on its contents — so the browser stops asking the
contents, and the widget collapses to **zero height**. `contain: content` is the safe one.

### Animating a blur

```css
.overlay { transition: backdrop-filter 300ms; }
```

Every frame re-rasterizes the blur across the whole area. It is one of the most expensive things a browser
can do, and doing it 60 times a second is how you lose all your frames. Cross-fade the opacity of a
pre-blurred layer instead.

### Shipping a whole framework's CSS for one page

DevTools → Coverage will typically show 80–95% unused on any given page. That is render-blocking bytes,
downloaded and parsed, for rules nothing on the page matches. Split by route, and purge.

### Optimizing selectors while the stylesheet blocks the paint

```css
/* Two hours spent turning this... */
.page .content .card .header .title { }
/* ...into this. */
.card__title { }
```

An excellent change — for **maintainability**. It will not measurably speed up your page. Selector matching
is not where the time goes. If the stylesheet is 400KB and render-blocking, that is where the time goes.
