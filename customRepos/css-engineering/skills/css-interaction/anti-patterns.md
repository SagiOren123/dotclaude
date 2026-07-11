# Anti-patterns: interaction

## Animating layout properties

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

## `transition: all`

```css
.btn { transition: all 300ms; }
```

Animates every property that changes — including ones you did not think about, ones the design system adds
later, and ones the browser adds next year. A hover that was meant to change the background now also
animates a `width` change from an unrelated rule, and janks.

Name the properties.

## A scroll listener driving an animation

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

## Motion with no reduced-motion fallback

```css
.hero { animation: parallax linear; animation-timeline: scroll(); }
```

For a user with a vestibular disorder, a large parallax can cause genuine nausea. The media query is one
block, and leaving it out is not a stylistic choice.

## `animation-duration: none` under reduced motion

```css
@media (prefers-reduced-motion: reduce) {
  * { animation: none !important; }
}
```

An animation that never runs never fires `animationend` — so any JavaScript waiting on that event to clean
up, remove a class, or advance a step **hangs forever**. Use `0.01ms`, which completes instantly and still
fires.

## Hover-only affordances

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

## `outline: none`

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

## A hand-built modal

```html
<div class="modal-overlay">
  <div class="modal" style="z-index: 9999">…</div>
</div>
```

No focus trap, no Escape handling, no inertness (a screen reader user can still tab into the page behind
it), a z-index that will lose a fight eventually, and it will be clipped by any ancestor with
`overflow: hidden`.

`<dialog>` + `showModal()` gives every one of those, correctly, for free.

## A `view-transition-name` reused in a list

```css
.card { view-transition-name: card; }      /* every card has the same name */
```

Two elements sharing a name means the transition is **skipped entirely** — silently, with no error. Names
must be unique at the moment of the transition.

## Depending on a cross-document view transition

```css
@view-transition { navigation: auto; }
```

Fine to include — but Firefox and Safari do not support cross-document transitions, so if the design only
makes sense with the morph, most of your users are seeing a broken version. Enhancement only.

## `will-change` on everything

```css
* { will-change: transform; }
.card { will-change: transform, opacity; }     /* on 200 cards */
```

Each promoted element gets its own compositor layer and its own memory. Two hundred layers is slower than
none. Apply it immediately before an animation, on the specific element, and remove it after — or just
leave it out, because the browser already promotes what it is animating.

## An animation that outstays its welcome

```css
.modal { transition: opacity 800ms; }
```

Past about 400ms an interaction stops feeling responsive and starts feeling broken. Hovers are ~150ms,
panels ~300ms. Long durations are for one deliberate, meaningful moment — not for a dropdown.
