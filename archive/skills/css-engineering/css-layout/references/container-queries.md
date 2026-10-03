# Container queries

## The problem they solve

A media query asks about the **viewport**. A component does not live in the viewport — it lives in
whatever box its parent gave it.

```css
.card { display: block; }

@media (width >= 48rem) {
  .card { display: grid; grid-template-columns: 200px 1fr; }   /* horizontal on a big screen */
}
```

Put that card in a 300px sidebar on a 1400px monitor and it goes horizontal — because the *viewport* is
1400px. The card has no idea it only has 300px. The only fixes available before container queries were a
modifier class (`.card--narrow`) threaded through every call site, or JavaScript.

```css
.card-wrapper {
  container-type: inline-size;
}

.card { display: block; }

@container (width >= 30rem) {
  .card { display: grid; grid-template-columns: 200px 1fr; }
}
```

Now the card is horizontal when *it* has 30rem, wherever it is on the page. The component is finally
self-contained: drop it anywhere and it does the right thing.

## Setting it up

```css
.card-wrapper {
  container-type: inline-size;      /* query the inline (usually horizontal) size */
  container-name: card;             /* optional but recommended */
}

@container card (width >= 30rem) { ... }
```

`container-type`:

- `inline-size` — query the width. **This is the one you want**, ~always.
- `size` — query width *and* height. Requires containment on **both** axes, which means the container no
  longer sizes itself from its content — it will collapse unless you give it a height. Rarely what you
  want.
- `normal` — not a query container (but still a container for style queries and `cqi` units).

Naming containers matters once they nest: an unnamed `@container` matches the *nearest* container
ancestor, which may not be the one you meant.

## You cannot query yourself

The rule that trips up everyone once:

```css
.card {
  container-type: inline-size;
}

@container (width >= 30rem) {
  .card { grid-template-columns: 200px 1fr; }    /* does NOT work */
}
```

A container query styles the container's **descendants**, never the container itself — the container's
size would depend on the rule that depends on its size. So you need the wrapper:

```html
<div class="card-wrapper">   <!-- container-type lives here -->
  <article class="card">     <!-- the query styles this -->
```

The extra element is the price of admission. Often the parent grid cell can be the container, and you do
not need a new one.

## `cqi` — the unit that finally makes sense

Container-relative units: `cqw`, `cqh`, `cqi` (inline size), `cqb` (block size), `cqmin`, `cqmax`.

```css
.card__title {
  font-size: clamp(1rem, 0.8rem + 3cqi, 2rem);    /* scales with the CARD */
}
```

`3cqi` is 3% of the container's inline size. This is what `vw` always should have been for components — a
card in a sidebar gets small type, the same card in a hero gets large type, and you wrote one rule.

## Style queries

Query a container's **custom property value**, not its size:

```css
.theme-wrapper { --variant: featured; }

@container style(--variant: featured) {
  .card { border-color: var(--color-accent); }
}
```

This lets a parent set a token and have descendants restyle themselves, without threading a modifier class
down the tree. Style queries for custom properties are supported; querying arbitrary *non*-custom
properties is not.

## Migration

Not every media query is wrong. Split them by what they are actually about:

| Question | Query |
|---|---|
| How much room does this component have? | **Container** |
| How wide is the page shell? | Media |
| Is this a phone or a desktop layout? | Media |
| Does the user prefer reduced motion / dark mode? | Media |
| Is this printing? | Media |

The heuristic: if the rule lives in a component's own stylesheet, it should almost certainly be a
container query.

## Cost

A query container gets **layout containment** on the inline axis, which is generally a performance *win* —
it lets the browser skip work outside the container. `container-type: size` is heavier and can collapse
your layout. Do not put `container-type` on `*` or on `body`.
