# Layers and the cascade

## How a conflict is actually resolved

In order. The first difference decides it:

1. **Origin and importance** — a user's `!important` beats an author's `!important` beats an author's
   normal declaration.
2. **Cascade layer** — a later layer wins. **Unlayered styles beat all layers.**
3. **Specificity** — only within the same layer.
4. **Source order** — only if everything above ties.

The thing to notice is that **layer beats specificity**. Once you use layers, specificity stops being the
mechanism you fight over, and becomes a detail inside one layer.

And the inversion that catches everyone: `!important` **reverses** the layer order. An `!important` in an
*early* layer beats an `!important` in a later one. It is designed for exactly one job — a utility or a
user stylesheet that must win no matter what — and it behaves confusingly everywhere else.

## Declare the order once, first

```css
@layer reset, base, tokens, layout, components, utilities;
```

This line does not define anything. It **establishes the order** — and the *first* declaration of the
order is the one that counts, so it goes at the top of your entry stylesheet, before any layer is
populated. A layer named later that was not in this list is appended to the end.

Then fill them, in any order and any file:

```css
@layer components {
  .card {
    padding: var(--space-4);
    border-radius: var(--radius-md);
  }
}

@layer utilities {
  .p-0 { padding: 0; }        /* one class, and it beats anything in `components` */
}
```

`.p-0` wins over `.card` — not because of specificity (they are equal), but because `utilities` comes
later. And it would still win against `#main .sidebar .card` (specificity 111), which is the whole point.

## Taming third-party CSS

The single best use of layers. Import a library into an early layer, and its styles lose to yours by
construction:

```css
@layer vendor, components;

@import url("some-library.css") layer(vendor);

@layer components {
  .btn { background: var(--color-accent); }    /* beats the library's .btn without a fight */
}
```

No `!important`. No `.library-wrapper .btn.btn.btn`. No copying their selectors to match specificity.

## Unlayered styles beat everything

```css
@layer components {
  .card { color: red; }
}

.card { color: blue; }      /* not in a layer — wins, always */
```

This is the trap. A stray unlayered rule silently outranks your whole architecture, and DevTools is the
only place it is obvious. Either put **everything** in a layer, or reserve "unlayered" deliberately for
the one thing that must always win.

## `:where()` and `:is()`

`:is()` takes the specificity of its **most specific** argument. `:where()` has **zero** specificity,
always.

```css
:is(.card, #featured) h2 { }      /* specificity 101 — the #id leaks in */
:where(.card, #featured) h2 { }   /* specificity 001 — just the h2 */
```

`:where()` is how you write defaults that are trivially overridable, which makes it the right tool for a
reset or a base layer:

```css
@layer base {
  :where(ul, ol) {
    margin-block: 0;
    padding-inline-start: var(--space-6);
  }
}
```

Any single class will override that without effort. A reset written with plain selectors, by contrast,
is something every component has to out-specify.

Both also shorten selector lists, and — unlike a comma-separated list — they are *forgiving*: one
unsupported selector inside `:is()` does not invalidate the whole rule.

**Forgiving cuts both ways, and pseudo-elements are the trap.** A pseudo-element is not legal inside
`:is()` or `:where()` — and rather than erroring, the argument is dropped silently. The rule still
parses, and now matches less than you wrote, or nothing at all:

```css
:where(*, *::before, *::after) { box-sizing: border-box; }   /* the pseudo-elements are dropped */
:where(::view-transition-old(*)) { animation: none; }        /* matches nothing, at all */
```

Never wrap a selector naming a pseudo-element. There is no cost to leaving it plain — `::before` is
0-0-1 and beats nothing.

## Keep specificity flat

| Selector | Specificity | Verdict |
|---|---|---|
| `.card` | 0-1-0 | Right. |
| `.card__title` | 0-1-0 | Right — BEM keeps it flat by construction. |
| `.card .title` | 0-2-0 | Already coupled to structure. |
| `.card > div > h2` | 0-1-2 | Breaks when someone adds a wrapper. |
| `#app .card h2` | 1-1-1 | Unbeatable by any class. Do not. |
| `.card { color: red !important }` | — | You have lost the argument and taken everyone else with you. |

The whole hierarchy is avoidable. One class per component part, in a layer.

## When `!important` is legitimate

- In a **utility** class whose entire purpose is to override (`.sr-only`, `.hidden`).
- In a **user** stylesheet or an accessibility override.
- To override an inline style you do not control (a third-party widget).
- In an **accessibility floor** that honours a user preference (the `prefers-reduced-motion`
  reset) — `!important` inverts layer order, so only an early-layer important declaration can
  beat a later layer's transition.

Everywhere else it is a symptom, and the cure is a layer.
