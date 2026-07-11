# Nesting, scope, and `:has()`

## Native nesting, and its one hard rule

Nesting is Baseline. It needs no preprocessor.

```css
.card {
  padding: var(--space-4);

  &:hover {
    border-color: var(--color-accent);
  }

  & .title {                       /* compiles to `.card .title` */
    font-size: var(--text-lg);
  }

  @media (width >= 48rem) {        /* at-rules nest too */
    padding: var(--space-6);
  }
}
```

The `&` is required whenever you are attaching to the parent (`&:hover`, `&.is-open`, `&::before`). A
bare element selector nests as a *descendant*:

```css
.card {
  h2 { color: red; }        /* `.card h2` — a descendant */
  &h2 { }                   /* invalid: an element cannot be concatenated to a class this way */
}
```

## Two levels. Stop.

Nesting makes deep selectors *easy to write*, and they are exactly as brittle as they have always been:

```css
.card {
  & .header {
    & .title {
      & .icon {
        color: red;        /* .card .header .title .icon — specificity 0-4-0 */
      }
    }
  }
}
```

You now have a rule that is coupled to four levels of DOM structure, cannot be reused anywhere else, and
takes a 0-4-0 selector to override. Add a wrapper `<div>` and it may still work — which is worse, because
it will silently break the day someone moves the icon.

Flatten it. The icon is a thing; give it a name:

```css
.card__icon { color: red; }        /* 0-1-0, reusable, structure-independent */
```

The rule of thumb: **nest to attach (`&:hover`, `&.is-active`, `&::after`), not to descend.** Nesting for
states and modifiers is what it is good at, and that is rarely more than one level.

## `@scope` — isolation without a build step

`@scope` limits rules to a subtree, and — the useful part — can specify where the subtree *ends*:

```css
@scope (.card) to (.card__content) {
  img {
    border-radius: var(--radius-sm);    /* every img inside .card, EXCEPT inside .card__content */
  }
}
```

The "donut" is the feature nothing else provides: style a component's chrome without leaking into the
user-generated content it wraps.

Scoped rules have another useful property: **proximity** breaks ties. When two scopes both match, the one
whose root is *closer* in the DOM wins, regardless of source order — so a nested theme beats an outer one
without any specificity juggling.

```css
@scope (.theme-dark) { a { color: white; } }
@scope (.theme-light) { a { color: black; } }
/* a link inside .theme-light inside .theme-dark gets black — the nearer scope wins */
```

`@scope` does not add specificity by itself. It is not a replacement for CSS Modules if you need
*guaranteed* uniqueness, but it removes most of the reason people reach for one.

## `:has()` — the parent selector

The one CSS could never do. It selects an element based on what it *contains* — and it takes the
specificity of its most specific argument (like `:is()`).

```css
/* A card that has an image lays out differently */
.card:has(img) {
  grid-template-columns: auto 1fr;
}

/* A form field whose input is invalid AND has been touched */
.field:has(input:invalid:not(:placeholder-shown)) {
  --field-border: var(--color-error);
}

/* A label for a checked checkbox */
label:has(:checked) {
  font-weight: 600;
}

/* Anything that CONTAINS a focused element — a genuinely new capability */
.card:has(:focus-visible) {
  outline: 2px solid var(--color-accent);
}
```

It also does *previous sibling*, which was likewise impossible:

```css
.row:has(+ .row:hover) { }        /* the row before a hovered row */
```

This deletes a large amount of JavaScript. The pattern of "add a class to the parent when the input is
invalid / the panel is open / an item is selected" is, in most cases, now a `:has()`.

It is not free — the browser must re-evaluate on subtree changes — but modern engines optimize it well.
Do not put an unbounded `:has()` on a huge subtree (`body:has(.x)` re-evaluated on every DOM mutation);
scope it to a component.
