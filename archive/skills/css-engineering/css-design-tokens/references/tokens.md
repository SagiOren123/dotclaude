# Custom properties

## They inherit — which is the whole design

A custom property is not a variable in the compile-time sense. It is an **inherited property**, resolved
at use time, per element. That has three consequences you exploit constantly.

**1. You can scope a token to a subtree.** A component redefines a token, and everything inside it picks
up the new value with no extra selectors:

```css
.card { --card-padding: var(--space-4); padding: var(--card-padding); }
.card--compact { --card-padding: var(--space-2); }     /* nothing else needs to change */
```

**2. A component can expose a knob.** Define the token *on the component*, with a fallback, and callers
can theme it from outside without you writing a modifier for every case:

```css
.btn {
  background: var(--btn-bg, var(--color-accent));
  color: var(--btn-fg, white);
}

.toolbar .btn { --btn-bg: transparent; --btn-fg: var(--color-text); }
```

This is the closest CSS has to a component API. Prefer it over a growing pile of `.btn--variant` classes.

**3. One declaration can drive many.** Change `--card-padding` on a parent and every nested card responds
— no JavaScript, no re-render.

## The fallback trap

```css
color: var(--color-text, black);
```

The fallback applies when the property is **not defined** — not when it is defined and *invalid*. An
invalid value at computed-value time falls back to `unset`/`inherit`, **not** to your fallback:

```css
:root { --color-text: 16px; }        /* nonsense for a colour */
p { color: var(--color-text, black); }   /* NOT black — it inherits, giving you a surprise */
```

`@property` is the fix, because a typed property with a declared fallback rejects the invalid value
outright.

## `@property` — typed, and therefore animatable

The single most-missed feature in this area. A plain custom property is an untyped token stream, so the
browser cannot interpolate it:

```css
:root { --angle: 0deg; }
.spinner { transition: --angle 1s; }     /* does nothing. It jumps from one value to the other. */
```

Register it, and it animates:

```css
@property --angle {
  syntax: '<angle>';
  inherits: false;
  initial-value: 0deg;
}

.gradient-border {
  --angle: 0deg;
  background: linear-gradient(var(--angle), var(--color-accent), transparent);
  transition: --angle 400ms ease;
}
.gradient-border:hover { --angle: 180deg; }     /* now it sweeps */
```

All three descriptors are required. `syntax` is the type (`<color>`, `<length>`, `<number>`,
`<percentage>`, `<angle>`, `<length-percentage>`, or `*` for untyped), `inherits` controls inheritance,
and `initial-value` is the value used when nothing else applies — which is also what makes an invalid
assignment fall back sanely instead of inheriting garbage.

Register any token you intend to transition, and any token where an invalid value should not silently
inherit.

## What deserves a token

| Category | Examples |
|---|---|
| Colour | `--color-text`, `--color-surface`, `--color-accent`, `--color-error` |
| Space | `--space-1` … `--space-12` (one scale, used for margin, padding, gap) |
| Type | `--text-sm` … `--text-hero`, `--font-body`, `--font-display`, `--leading-tight` |
| Radius | `--radius-sm`, `--radius-md`, `--radius-full` |
| Shadow | `--shadow-sm`, `--shadow-md` |
| Motion | `--duration-fast`, `--duration-normal`, `--ease-out`, `--ease-spring` |
| Layers | `--z-dropdown`, `--z-dialog`, `--z-toast` |

The z-index one is worth calling out: a single ordered list of z-index tokens is what prevents the
`z-index: 9999` arms race. If every stacking value has a name and they are declared together, the order
is visible and arguable.

```css
--z-base: 0;
--z-dropdown: 10;
--z-sticky: 20;
--z-dialog: 30;
--z-toast: 40;
```

## Naming

Semantic tokens name the **role**: `--color-text`, `--color-surface`, `--color-border`. Not
`--color-dark-gray`, which stops being true in dark mode — where the text is light.

That is the tell that you have named a primitive when you meant a semantic: if the name is false under
another theme, it is describing the value rather than the job.

## Reading and writing from JavaScript

```js
getComputedStyle(el).getPropertyValue('--color-accent');   // read (note: returns a string, often padded)
el.style.setProperty('--x', `${x}px`);                     // write
```

Writing a custom property from JS is the cheap way to drive CSS from input — a cursor-following
highlight, a scroll progress bar — because the CSS does the work and you are not touching layout
properties per frame. Set the token; let CSS use it in a `transform`.
