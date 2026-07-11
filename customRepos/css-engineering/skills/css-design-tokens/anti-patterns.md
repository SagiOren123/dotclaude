# Anti-patterns: design tokens

## The hardcoded value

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

## Components using primitive tokens

```css
.btn { background: var(--blue-500); }        /* the component now knows the brand is blue */
```

`--blue-500` is a *primitive* — it names a colour. When the brand becomes green, either you rename
`--blue-500` to hold green (a lie), or you edit every component. Components consume **semantic** tokens:

```css
:root { --color-accent: var(--blue-500); }
.btn { background: var(--color-accent); }    /* one edit to rebrand */
```

## Dark mode as a duplicated block

```css
:root { --color-text: #111; --color-surface: #fff; }

@media (prefers-color-scheme: dark) {
  :root { --color-text: #eee; --color-surface: #111; }
}
```

Every new token must now be added twice. Eventually one is forgotten — and that token is the one that
renders dark grey on near-black. `light-dark()` puts both values in one declaration, so forgetting is not
possible.

## `light-dark()` without `color-scheme`

```css
:root {
  --color-text: light-dark(#111, #eee);      /* silently always light — nothing switches */
}
```

`light-dark()` reads `color-scheme`. Without `color-scheme: light dark` on `:root`, it never resolves to
the dark value. There is no warning.

## Transitioning an unregistered custom property

```css
:root { --angle: 0deg; }
.el { transition: --angle 500ms; }
.el:hover { --angle: 180deg; }        /* it JUMPS. No animation, no error. */
```

An unregistered custom property is an untyped token stream — the browser has no idea how to interpolate
between two of them. Register it with `@property` and declare `syntax: '<angle>'`.

## `clamp()` with a viewport-only preferred value

```css
h1 { font-size: clamp(2rem, 5vw, 4rem); }
```

The middle term ignores the user's zoom and default font size, so a user who needs bigger text cannot get
it. It is a WCAG 1.4.4 failure and it looks fine in every test you will run. Add a `rem` term:
`clamp(2rem, 1rem + 4vw, 4rem)`.

## `line-height` with a unit

```css
body { line-height: 24px; }
```

It does not scale. Every child that changes font size inherits `24px` — so a 32px heading gets 24px of
line height and overlaps itself. Line height is unitless: `1.5`.

## Mixing colours in sRGB

```css
--hover: color-mix(in srgb, var(--color-accent) 80%, black);
```

sRGB interpolation passes through muddy, desaturated middles. `in oklch` stays vivid across the mix. Same
code, better colour.

## Off-scale values

```css
.card { padding: 18px; }        /* 16 looked a bit tight */
```

The spacing scale exists so that a layout has rhythm. One 18 becomes a 22 somewhere else, and now there
is no scale — just a pile of numbers somebody eyeballed. Take the next step up.

## A colour named for what it looks like

```css
--color-dark-gray: #333;        /* in dark mode, this is the LIGHT text */
```

The name is false under the other theme. Name the role — `--color-text` — not the value.

## The z-index arms race

```css
.dropdown { z-index: 100; }
.modal    { z-index: 9999; }
.tooltip  { z-index: 99999; }
.toast    { z-index: 999999; }
```

Nobody knows what should be on top; everyone just adds a nine. Declare the stacking order once, as an
ordered set of tokens, and the argument becomes visible and settleable.

## Fluid everything

```css
--radius: clamp(4px, 1vw, 16px);
--border-width: clamp(1px, 0.2vw, 3px);
```

A border radius does not want to breathe with the viewport, and a fluid border width will render at
1.3px and look blurry. `clamp()` is for values that genuinely scale with available space: type, section
spacing, heroes.
