# Fluid type and space

## `clamp()` replaces the breakpoint stack

The old way declares a size four times and jumps between them:

```css
h1 { font-size: 2rem; }
@media (width >= 48rem) { h1 { font-size: 2.5rem; } }
@media (width >= 64rem) { h1 { font-size: 3rem; } }
@media (width >= 80rem) { h1 { font-size: 4rem; } }
```

Four declarations, four places to edit, and the type is *wrong* everywhere between the breakpoints — it
is tuned for exactly four widths and merely tolerable at the rest.

```css
h1 { font-size: clamp(2rem, 1rem + 4vw, 4rem); }
```

One line. `clamp(min, preferred, max)`: never below 2rem, never above 4rem, and smoothly interpolated in
between. It is correct at *every* width, which is the point.

## Why the preferred value has a `rem` in it

```css
font-size: clamp(2rem, 4vw, 4rem);              /* accessibility bug */
font-size: clamp(2rem, 1rem + 4vw, 4rem);       /* correct */
```

A preferred value made **only** of viewport units does not respond to the user's browser zoom or their
default font size — the text is locked to the viewport, and a user who needs larger text cannot get it.
Including a `rem` term keeps it responsive to user preference. This is a real WCAG failure (1.4.4, Resize
Text), and it is easy to ship by accident.

## A modular type scale

Pick a ratio and generate the steps, rather than choosing sizes by eye:

```css
:root {
  --text-xs:   clamp(0.75rem, 0.73rem + 0.10vw, 0.80rem);
  --text-sm:   clamp(0.875rem, 0.84rem + 0.15vw, 0.95rem);
  --text-base: clamp(1rem, 0.95rem + 0.25vw, 1.125rem);
  --text-lg:   clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem);
  --text-xl:   clamp(1.5rem, 1.3rem + 1vw, 2rem);
  --text-2xl:  clamp(2rem, 1.6rem + 2vw, 3rem);
  --text-hero: clamp(3rem, 1rem + 7vw, 8rem);
}
```

Each step scales at its own rate — that is deliberate. Body text should barely grow (it is already the
right size for reading); a hero should grow a lot. Scaling everything by the same factor gives you either
an oversized body or an underwhelming headline.

## The same for space

```css
:root {
  --space-1: 0.25rem;
  --space-2: 0.5rem;
  --space-3: 0.75rem;
  --space-4: 1rem;
  --space-6: 1.5rem;
  --space-8: 2rem;
  --space-12: 3rem;

  /* Section rhythm should breathe with the viewport */
  --space-section: clamp(3rem, 2rem + 5vw, 10rem);
}
```

Use the scale for *everything* — margin, padding, gap. The moment a component uses `margin: 18px` because
16 looked slightly tight, the scale is dead and the layout's rhythm is gone.

## Line height and measure

```css
:root {
  --leading-tight: 1.1;      /* headings — large text needs less */
  --leading-normal: 1.5;     /* body */
  --measure: 65ch;           /* line length */
}

p { max-width: var(--measure); line-height: var(--leading-normal); }
h1 { line-height: var(--leading-tight); }
```

Line height is **unitless**, always — `line-height: 24px` does not scale with the font size and breaks
every child that changes size. And `max-width: 65ch` is the single highest-impact typography rule there
is: text wider than about 75 characters is measurably harder to read, and full-width paragraphs on a
desktop are the most common typographic failure on the web.

## Container-relative units

Inside a container query context, `cqi` (inline size of the container) does for components what `vw` does
for pages:

```css
.card {
  container-type: inline-size;
}

.card__title {
  font-size: clamp(1rem, 0.8rem + 3cqi, 2rem);    /* scales with the CARD, not the viewport */
}
```

This is what `vw` should have been for components. A card in a narrow sidebar and the same card in a wide
main column get correctly-sized type, with no breakpoints and no knowledge of the page.

See `../~/gitClones/dotclaude/customRepos/css-engineering/skills/css-layout/references/container-queries.md`.

## Do not use `clamp()` for everything

It is for values that should scale *continuously* with available space: type, section padding, hero
sizing. A border radius, a border width, an icon size, or a focus ring does not want to be fluid — it
wants to be the value you chose. Fluid everything produces a layout that never quite settles.
