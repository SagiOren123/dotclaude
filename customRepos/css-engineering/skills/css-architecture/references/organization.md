# Organization and naming

## Files map to layers

```
styles/
├── main.css              # the @layer order line, and the imports. Nothing else.
├── reset.css             # @layer reset — start from `assets/reset.css`
├── tokens.css            # @layer tokens — every custom property, on :root
├── base.css              # @layer base — element defaults (html, body, headings, links)
├── layout/               # @layer layout — page-level structure
│   ├── grid.css
│   └── stack.css
├── components/           # @layer components — one file per component
│   ├── card.css
│   ├── button.css
│   └── dialog.css
└── utilities.css         # @layer utilities — single-purpose overrides
```

```css
/* main.css */
@layer reset, base, tokens, layout, components, utilities;

@import url("reset.css") layer(reset);
@import url("tokens.css") layer(tokens);
@import url("base.css") layer(base);
@import url("components/card.css") layer(components);
```

One file per component, named for the component. The point is that a developer looking for the card's
styles finds them in `card.css` and nowhere else — no "misc.css", no "overrides.css", no
"fixes-2024.css". A file whose name does not say what is in it becomes the place everything goes to die.

`reset.css` is UA normalization plus the cross-browser floors every project wants anyway — the rules
you would be annoyed to have to write again (`box-sizing`, fluid media, `scrollbar-gutter`, a
`:focus-visible` outline). The test is whether a project would ever want it *off*: if the answer is
plausibly yes, it is a design decision and belongs in `base.css`, along with anything referencing a
token:

```css
/* base.css */
:where(body) {
  min-block-size: 100svb;
  line-height: 1.5;
  isolation: isolate; /* or your framework's mount node */
}

:where(h1, h2, h3, h4, h5, h6) {
  text-wrap: balance;
}
```

## Name the role, never the appearance

```css
.blue-button      /* becomes a lie the day it turns green */
.mt-20            /* becomes a lie the day the spacing changes */
.sidebar-300      /* becomes a lie the day it is 280px */

.btn--primary     /* still true after the redesign */
.card--featured
.sidebar
```

The test: **could a redesign make this name false?** If yes, it is describing the wrong thing. (This is
the one rule utility frameworks deliberately break, and they get away with it precisely *because* the
name is generated and never read as a semantic claim — see below.)

## BEM, when you are writing plain CSS

`block__element--modifier` — its real virtue is that it keeps specificity **flat**:

```css
.card { }
.card__title { }              /* 0-1-0, not `.card .title` at 0-2-0 */
.card--featured { }
.card--featured .card__title { }
```

Every selector is one class. Nothing is coupled to DOM structure, so moving the title inside a wrapper
breaks nothing. That is worth the verbosity of the names.

With nesting, it stays readable:

```css
.card {
  &__title { font-size: var(--text-lg); }      /* .card__title */
  &--featured { border-color: var(--color-accent); }
}
```

## Choosing an approach

| Approach | Earns its place when |
|---|---|
| **Plain CSS + layers + BEM** | The default. No build step, no lock-in, and layers give you everything cascade-related you used to need a methodology for. |
| **CSS Modules** | You want guaranteed name uniqueness with zero discipline, and you already have a bundler. `@scope` covers much of this now without one. |
| **Tailwind** (v4) | The team is committed to utility-first and values never naming things. Note v4 configures in CSS (`@theme`), not a JS config file — so your tokens live in CSS either way. |
| **CSS-in-JS (runtime)** | Rarely, now. It costs runtime and bundle for what custom properties and `@scope` do natively. |

The important thing is to pick *one* and not run three at once. A codebase with BEM, a utility layer, and
inline styles has three answers to "where do I change this colour?", and the answer is usually "all
three".

## Utilities are a layer, not a philosophy

Even in a plain-CSS codebase, a small utility layer is worth having for the genuinely single-purpose
things — and because it is the last layer, it wins without `!important`:

```css
@layer utilities {
  .visually-hidden {
    position: absolute;
    width: 1px; height: 1px;
    padding: 0; margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .stack > * + * { margin-block-start: var(--flow, var(--space-4)); }
}
```

`.visually-hidden` is the one every project needs: content available to a screen reader, invisible on
screen. `display: none` and `visibility: hidden` both hide it from assistive technology too, which is the
opposite of the intent.

## Comment the why

```css
/* Chromium paints a 1px seam between grid cells at fractional zoom levels.
   The transparent outline forces a paint boundary and removes it. */
.grid__cell { outline: 1px solid transparent; }
```

CSS is where the strangest workarounds live, and the next reader cannot tell a hack from a mistake. Say
which it is, and why — a line like the above is the difference between a rule someone preserves and a
rule someone deletes and re-discovers a month later.
