# Colour

## Use `oklch()`

`oklch(lightness chroma hue)` — perceptually uniform, which is the property that makes a palette
*derivable* instead of hand-tuned.

```css
--blue-500: oklch(60% 0.18 250);
```

- **L** (0–100%) is *perceived* lightness. Two colours with the same L look equally bright — which is
  simply not true of HSL.
- **C** (0–~0.4) is chroma, roughly saturation.
- **H** (0–360) is hue.

The problem it solves: in HSL, `hsl(60 100% 50%)` (yellow) and `hsl(240 100% 50%)` (blue) claim the same
50% lightness, and the yellow is blindingly bright while the blue is nearly black. Any palette built by
holding L constant across hues in HSL comes out visually lopsided, and you end up hand-correcting every
swatch. In OKLCH, holding L constant *works*.

It also reaches colours sRGB cannot — `oklch()` addresses the P3 gamut, so on a modern display your
accent can actually be vivid.

## Derive the palette

Two base colours and a formula beats fifty hex codes:

```css
@layer tokens {
  :root {
    --hue-brand: 250;
    --hue-accent: 25;

    /* One hue, an even lightness ramp. Each step is a real perceptual step. */
    --brand-100: oklch(95% 0.03 var(--hue-brand));
    --brand-300: oklch(80% 0.10 var(--hue-brand));
    --brand-500: oklch(60% 0.18 var(--hue-brand));
    --brand-700: oklch(45% 0.16 var(--hue-brand));
    --brand-900: oklch(25% 0.08 var(--hue-brand));
  }
}
```

Change `--hue-brand` and the whole ramp re-tunes, staying internally consistent. That is not possible
with hand-picked hex.

## `color-mix()` for the in-between values

Hover states, tints, disabled states, overlays — all the colours that are "the accent, but a bit
something" — are mixes, not new tokens:

```css
--color-accent-hover:  color-mix(in oklch, var(--color-accent) 85%, black);
--color-accent-subtle: color-mix(in oklch, var(--color-accent) 12%, var(--color-surface));
--color-disabled:      color-mix(in oklch, var(--color-text) 40%, transparent);
```

Mix `in oklch` (or `in oklab`), not in sRGB: mixing in sRGB passes through muddy greys, while an OKLCH
mix stays vivid the whole way.

This is also how you get a semi-transparent version of a token without redefining it:
`color-mix(in oklch, var(--color-accent) 20%, transparent)`.

## Relative colour syntax

Derive a colour *from another colour*, adjusting one channel and keeping the rest:

```css
--accent-brighter: oklch(from var(--color-accent) calc(l + 0.1) c h);
--accent-muted:    oklch(from var(--color-accent) l calc(c * 0.4) h);
--accent-complement: oklch(from var(--color-accent) l c calc(h + 180));
```

`from <color>` destructures into `l`, `c`, and `h`, and you rebuild with whatever you change. This is how
you build a whole state system — hover, active, focus ring, subtle background — from one source colour,
so a rebrand really is one edit.

## `light-dark()` — one declaration, both themes

```css
:root {
  color-scheme: light dark;              /* REQUIRED: this is what light-dark() reads */

  --color-surface: light-dark(oklch(99% 0 0), oklch(18% 0.01 250));
  --color-text:    light-dark(oklch(20% 0.01 250), oklch(95% 0 0));
  --color-border:  light-dark(oklch(90% 0.01 250), oklch(30% 0.01 250));
}
```

Without `color-scheme`, `light-dark()` does nothing. With it, you also get correctly themed form controls,
scrollbars, and the default background for free.

The block-duplication approach it replaces:

```css
:root { --color-text: #111; }
@media (prefers-color-scheme: dark) {
  :root { --color-text: #eee; }        /* a second place to remember, forever */
}
```

Every new token now has to be added in two places, and eventually one is missed — that is the token that
is invisible-on-invisible in dark mode.

**Letting the user choose** still needs a class or attribute, and it composes cleanly:

```css
:root { color-scheme: light dark; }         /* follow the OS */
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
```

The `light-dark()` declarations never change — flipping `color-scheme` re-resolves all of them.

## Contrast is checked, not hoped for

- **4.5:1** for body text, **3:1** for large text (24px+, or 19px+ bold) and for meaningful UI boundaries.
- Do not test only the happy path: check disabled states, placeholder text, text on your accent colour,
  and both themes. Placeholder grey on white is the most common failure in any codebase.
- OKLCH helps but does not guarantee: equal L means equal *perceived lightness*, which is related to but
  not identical to a WCAG contrast ratio. Measure.

And colour is never the only channel:

```css
.field--error {
  border-color: var(--color-error);
}
.field--error::before { content: "⚠ "; }     /* plus the text of the message itself */
```

A red border and a green border are the same border to a significant fraction of your users.
