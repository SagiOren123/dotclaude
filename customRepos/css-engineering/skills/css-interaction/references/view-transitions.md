# View transitions

The browser snapshots the old state, snapshots the new state, and animates between them. You describe
*what changed*; it works out the motion.

## Know which one you are using

This distinction decides whether you can ship it:

| | Support | Verdict |
|---|---|---|
| **Same-document** (SPA-style: a DOM update) | **Baseline** — Firefox 144 (Oct 2025) completed the set | Ship it. |
| **Cross-document** (MPA: a real navigation) | **Chromium only.** Firefox and Safari do not support it as of mid-2026 | Progressive enhancement only. The navigation must work perfectly without it. |

## Same-document

```js
if (!document.startViewTransition) {
  updateDOM();                       // no support: just update. Nothing breaks.
} else {
  document.startViewTransition(() => updateDOM());
}
```

Everything cross-fades by default. That is already a real improvement over a hard cut, for one line.

## Naming an element makes it *morph*

The interesting part. Give an element a `view-transition-name`, and instead of cross-fading, the browser
tweens its position, size, and shape between the two states:

```css
.card__image {
  view-transition-name: hero-image;
}
```

Click a card, the layout changes to a detail view, and the thumbnail **flies and grows into** the hero
image — because the browser matched the old and new elements by name and interpolated between them. That
effect used to be a serious piece of FLIP-technique JavaScript.

**Every `view-transition-name` must be unique on the page at the moment of the transition.** Two elements
with the same name and the transition is skipped entirely. So in a list, the name has to be per-item:

```css
.card { view-transition-name: var(--card-name); }   /* set --card-name per item */
```

Or set the name in JS on just the element being clicked, and remove it afterwards — which is often
simpler.

## Customizing the animation

The snapshots are real pseudo-elements you can target:

```css
::view-transition-old(hero-image) { animation-duration: 300ms; }
::view-transition-new(hero-image) { animation-duration: 300ms; }

::view-transition-group(hero-image) {
  animation-timing-function: var(--ease-out-expo);
}
```

A directional slide for a page-level transition:

```css
@keyframes slide-from-right { from { transform: translateX(30px); opacity: 0; } }
@keyframes slide-to-left    { to   { transform: translateX(-30px); opacity: 0; } }

::view-transition-old(root) { animation: slide-to-left 200ms both; }
::view-transition-new(root) { animation: slide-from-right 200ms both; }
```

`root` is the default name for the whole page snapshot.

## Cross-document, carefully

Opt in from **both** pages:

```css
@view-transition {
  navigation: auto;
}
```

In Chromium, a same-origin navigation now animates. In Firefox and Safari, this rule does nothing and the
navigation happens normally — which is exactly the behaviour you want from an enhancement, and why it is
safe to include as long as nothing *depends* on it.

Do not build a design that only reads correctly if the morph happens.

## Reduced motion

A view transition is motion, and a full-page morph is a big one.

```css
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) {
    animation: none !important;
  }
}
```

The DOM still updates; only the animation is skipped.

## Pitfalls

- **A duplicate name skips the whole transition**, silently. The most common cause is a list where every
  item shares a name.
- **The page is inert during the transition.** A long one (over ~400ms) feels like a hang, because clicks
  do nothing.
- **Snapshots are of the *rendered* element.** A `position: fixed` header can behave unexpectedly, since
  it is captured as part of the snapshot rather than staying fixed.
- **They cost memory** on a very large page — the browser is holding two full snapshots.
- **`contain: paint` or a clipping ancestor** can cut off a snapshot.
