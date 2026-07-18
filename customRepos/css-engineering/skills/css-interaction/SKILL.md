---
name: css-interaction
description: Build interactive and animated CSS to a consistent standard — compositor-only animation on transform and opacity, view transitions for state and route changes, scroll-driven animations instead of scroll event listeners, anchor positioning instead of a JS tooltip library, the popover attribute and dialog for overlays, @starting-style for entry animations, and prefers-reduced-motion honored everywhere. Use when asked to animate or transition something, build a tooltip, dropdown, modal, or popover, animate on scroll, add page or view transitions, style hover/focus/active states, or fix janky animation.
---

# CSS Interaction

Produces motion that runs on the compositor, overlays the browser positions for you, and animation that
disappears when the user has asked for it to.

The rules are in `~/gitClones/dotclaude/customRepos/css-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Animate `transform` and `opacity`.** These are composited — the browser hands them to the GPU and
   never touches layout. Animating `width`, `height`, `top`, `left`, or `margin` re-runs layout on every
   frame, at 60fps, on the main thread. `references/animation.md`.
2. **Let the browser position your overlays.** Anchor positioning does what a tooltip library did: tether
   an element to another, flip it when it would leave the viewport, all in CSS.
   `references/overlays.md`.
3. **Scroll-driven animation, not a scroll listener.** A `scroll` handler runs on the main thread and
   fights the scroll it is reacting to. A scroll timeline runs on the compositor.
   `references/animation.md`.
4. **Every animation respects `prefers-reduced-motion`.** Not an enhancement — some users get
   nauseated, and some get seizures. `references/animation.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## What you can actually ship

The newest features are the ones most worth using and the easiest to get wrong about. As of 2026:

| Feature | Status | Use it? |
|---|---|---|
| `popover` attribute, `<dialog>` | Baseline | **Yes.** Top layer, light dismiss, focus handling — free. |
| Anchor positioning | Baseline (Chrome 125+, Firefox 132+, Safari 18.2+) | **Yes.** Deletes your tooltip library. |
| Scroll-driven animations | Cross-engine since Safari 26 (Sept 2025) | **Yes**, as enhancement — nothing should be invisible without it. |
| `@starting-style`, `transition-behavior: allow-discrete` | Baseline | **Yes.** This is what animates something in from `display: none`. |
| **Same-document** view transitions | Baseline (Firefox 144, Oct 2025) | **Yes.** |
| **Cross-document** view transitions | **Chromium only** | **Progressive enhancement only.** The navigation must work without it. |

## References

| File | Covers |
|---|---|
| `references/animation.md` | Compositor properties, transitions, keyframes, scroll-driven timelines, reduced motion |
| `references/overlays.md` | `popover`, `<dialog>`, anchor positioning, the top layer, `@starting-style` |
| `references/view-transitions.md` | Same- vs cross-document, `view-transition-name`, the morphing pattern, pitfalls |

## The three most often broken

**Animating layout properties.** `transition: width 300ms` looks fine on your machine and janks on a
phone, because every frame re-runs layout for the whole subtree. `transform: scaleX()` does the same
thing on the GPU without touching layout at all. The rule is short: **transform, opacity, filter,
clip-path.** `references/animation.md`.

**A `scroll` event listener driving an animation.** It runs on the main thread, *after* the scroll has
already happened, so the animation is always one frame behind the thing it is following — and it makes
the scroll itself stutter. A scroll timeline is declarative, runs on the compositor, and cannot fall
behind. `references/animation.md`.

**Motion with no `prefers-reduced-motion` fallback.** A parallax hero or a big page transition can make a
person with a vestibular disorder physically ill. The media query is one block and it is not optional.
`references/animation.md`.

## Verify

```bash
grep -rnE "transition:.*(width|height|top|left|right|bottom|margin|padding)" src --include=*.css
                                                     # layout properties being animated — must be empty
grep -rn "prefers-reduced-motion" src --include=*.css     # if this is empty, nothing is safe
grep -rn "addEventListener('scroll'" src --include=*.{js,ts}   # each: could be a scroll timeline
```

Then: DevTools → Performance → record the interaction, and check for green "Layout" and "Paint" bars
during the animation. A compositor-only animation shows neither. Enable "Emulate CSS
prefers-reduced-motion: reduce" and confirm the app is still fully usable.

The interaction layer is done when: no animation touches a layout property, every overlay uses the top
layer, no scroll listener drives an animation, and reduced motion turns everything off without breaking
anything.
