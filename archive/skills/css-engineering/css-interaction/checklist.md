# Checklist: interaction

Run before calling the interaction layer done.

## Animation

- [ ] Only `transform`, `opacity`, `filter`, and `clip-path` are animated
- [ ] No `transition: all` — every transition names its properties
- [ ] Durations come from tokens (~150ms hover, ~300ms panel); nothing exceeds ~400ms without a reason
- [ ] Entry animations use `@starting-style`; anything toggling `display` uses `transition-behavior: allow-discrete`
- [ ] `will-change` is applied narrowly and temporarily, or not at all
- [ ] DevTools Performance shows no Layout or Paint work during an animation

## Scroll

- [ ] No `scroll` event listener drives an animation — scroll timelines instead (`scroll()` / `view()`)
- [ ] Scroll-driven reveals degrade gracefully: nothing is permanently invisible without the animation
- [ ] Scroll-driven keyframes use `both` so state persists outside the range

## Reduced motion

- [ ] A `prefers-reduced-motion: reduce` block exists and covers animation, transition, and `scroll-behavior` (`css-architecture/assets/reset.css` ships one, view transitions included)
- [ ] It uses `0.01ms`, not `none` (a zero-duration animation never fires `animationend`, hanging any JS awaiting it)
- [ ] View transitions are disabled under reduced motion
- [ ] The app is fully usable with reduced motion emulated in DevTools

## Overlays

- [ ] Modals are `<dialog>` + `showModal()` — never a hand-built div (focus trap, Escape, inertness, backdrop)
- [ ] Dropdowns, menus, and tooltips use the `popover` attribute (top layer, light dismiss, focus return)
- [ ] Tethered overlays use anchor positioning with `position-try-fallbacks`, not a JS positioning library
- [ ] No overlay relies on a z-index to sit on top, and none can be clipped by an ancestor's `overflow`
- [ ] Overlays still carry their semantics: `aria-expanded`, roles, accessible names

## View transitions

- [ ] Every `view-transition-name` is unique at the moment of the transition (a duplicate silently skips it)
- [ ] Cross-document transitions are enhancement only — the navigation works without them
- [ ] Transitions are short enough that the inert page does not feel like a hang

## States

- [ ] `:focus-visible` is styled everywhere; no bare `outline: none` (`css-architecture/assets/reset.css` supplies the floor — style it properly on top)
- [ ] No affordance is hover-only — `:focus-within` (or always-visible on touch) as well
- [ ] Hover, focus, active, and disabled states are all designed, not defaults
