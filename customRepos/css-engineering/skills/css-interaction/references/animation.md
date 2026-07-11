# Animation

## The four properties

The browser renders in stages: **style → layout → paint → composite.** Which property you animate decides
how many of those stages run *on every frame*.

| Animating | Triggers | Cost |
|---|---|---|
| `transform`, `opacity` | composite only | Free. Runs on the GPU, off the main thread. |
| `filter`, `clip-path` | composite (usually) | Cheap. |
| `color`, `background-color`, `box-shadow` | paint | Moderate — repaints the element. |
| `width`, `height`, `top`, `left`, `margin`, `padding`, `font-size` | **layout** | Expensive. Re-lays-out the subtree, 60 times a second, on the main thread. |

Anything in the last row will jank on a mid-range phone, and it will look fine on your laptop — which is
why it ships.

Every layout animation has a transform equivalent:

```css
/* Layout — janks */                    /* Composited — does not */
transition: width 300ms;                transform: scaleX(1.2);
transition: left 300ms;                 transform: translateX(20px);
transition: height 300ms;               transform: scaleY(0);
transition: margin-top 300ms;           transform: translateY(-10px);
```

The exception people ask about: animating a `height` to `auto` genuinely has no transform equivalent —
that is what `interpolate-size: allow-keywords` and `calc-size()` are being added for, and until they are
Baseline everywhere, a grid-row trick (`grid-template-rows: 0fr` → `1fr`) is the safe way to animate a
disclosure open.

## Transitions

```css
.btn {
  background: var(--color-accent);
  transition: background var(--duration-fast) var(--ease-out),
              transform var(--duration-fast) var(--ease-out);
}

.btn:hover  { transform: translateY(-2px); }
.btn:active { transform: translateY(0); }
```

Transition **named properties**, never `all` — `transition: all` animates properties you never intended
(including ones a browser adds next year), and it forces the browser to check every property on every
change.

Durations, from the tokens: 150ms for a hover, ~300ms for a panel, longer only for something big and
deliberate. Anything over ~500ms feels broken rather than smooth.

## Entry animation: `@starting-style`

The old impossibility: you cannot transition an element that has just appeared, because it has no previous
state to transition *from*. `@starting-style` provides that state.

```css
.toast {
  opacity: 1;
  transform: translateY(0);
  transition: opacity 300ms, transform 300ms;

  @starting-style {
    opacity: 0;
    transform: translateY(1rem);      /* the state it animates FROM, on first render */
  }
}
```

For something toggling `display: none`, you also need `transition-behavior`, because `display` is a
discrete property and would otherwise flip instantly:

```css
.popover {
  display: none;
  opacity: 0;
  transition: opacity 300ms, display 300ms allow-discrete;

  &:popover-open {
    display: block;
    opacity: 1;

    @starting-style { opacity: 0; }
  }
}
```

`allow-discrete` keeps `display: block` applied for the duration of the exit animation, then flips it.
This combination — `@starting-style` + `allow-discrete` — is what finally makes "fade a modal in and out"
a pure-CSS job.

## Scroll-driven animations

A `scroll` event listener runs on the main thread, *after* the scroll happened. It is always a frame
behind, and it competes with the very scrolling it is animating. A scroll timeline is declarative and runs
on the compositor — it cannot fall behind.

**A reading-progress bar**, tied to how far the document has scrolled:

```css
.progress {
  transform-origin: left;
  animation: grow linear;
  animation-timeline: scroll();       /* the nearest scroll container */
}

@keyframes grow {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}
```

**Reveal on scroll**, tied to an element's own passage through the viewport:

```css
.reveal {
  animation: fade-in linear both;
  animation-timeline: view();                    /* this element's position in the viewport */
  animation-range: entry 0% cover 40%;           /* from when it enters, to 40% covered */
}

@keyframes fade-in {
  from { opacity: 0; transform: translateY(2rem); }
  to   { opacity: 1; transform: translateY(0); }
}
```

Two lines of CSS replacing an IntersectionObserver, a class toggle, and a stylesheet.

The `both` fill mode matters: without it, the element reverts to `opacity: 0` after the range ends.

**Treat it as an enhancement.** Anything that starts at `opacity: 0` and depends on a scroll animation to
become visible is invisible in any browser that does not run it. Start visible and enhance, or gate it
behind `@supports (animation-timeline: view())`.

## Reduced motion is not optional

Vestibular disorders are real, and a large parallax or page transition can make someone physically ill.
Photosensitivity is real too.

```css
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

`0.01ms` rather than `none`: an animation with zero duration never fires its `animationend` event, and
JavaScript waiting on that event hangs forever. This version completes instantly *and* fires.

The better approach, where you have time, is to **replace** the motion rather than delete it — a cross-fade
instead of a slide keeps the user oriented without moving anything:

```css
@media (prefers-reduced-motion: reduce) {
  .panel { transition: opacity 200ms; transform: none; }
}
```

## `will-change`, sparingly

```css
.card:hover { will-change: transform; }
```

It promotes the element to its own compositor layer *in advance*. Applied broadly (`.card { will-change:
transform }` on 200 cards) it consumes memory for 200 layers and makes things slower. Apply it on the
parent's hover, just before the animation, and let it go afterwards. Most of the time you do not need it
at all — the browser promotes animated elements on its own.
