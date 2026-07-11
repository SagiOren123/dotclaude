# Interaction — states/transitions/animations/view-transitions/scroll-driven/anchor-positioning/popover

Part of the style deep dive. Siblings: `architecture.md`, `layout.md`, `tokens.md`, `performance.md`.

- Animate only `transform`, `opacity`, `filter`, `clip-path` — compositor-only, GPU-handled, never
  touches layout. Animating `width`/`height`/`top`/`left`/`margin` reruns layout every frame on the
  main thread; fine on a dev machine, janky on a phone.
- `@starting-style` + `transition-behavior: allow-discrete` is what animates an element in *from*
  `display: none` (or from newly-added top-layer content) — previously impossible without JS.
- Scroll-driven animation via `animation-timeline: scroll()` or `view()`, not a `scroll` event
  listener. A JS scroll handler runs on the main thread *after* the scroll already happened —
  always a frame behind — and its own reads/writes can stutter the scroll it's reacting to. A
  scroll timeline is declarative and runs on the compositor, so it cannot fall behind.
- View transitions: same-document (`document.startViewTransition(() => updateDOM())`, Baseline
  including Firefox 144) morphs between DOM states by matching `view-transition-name` on elements
  present in old and new snapshots. Cross-document view transitions (`@view-transition { navigation:
  auto }` for MPA page navigations) are **Chromium-only** — ship as progressive enhancement only;
  the navigation must work fully without it.
- Overlays: use the platform instead of a library.
  - `popover` attribute + `popovertarget` gets top-layer rendering, light-dismiss, and focus
    handling for free — no z-index fights, no manual outside-click listener.
  - `<dialog>` + `showModal()` for modal overlays; same top-layer/focus-trap benefits.
  - Anchor positioning (`anchor-name`, `position-anchor`, `position-try-fallbacks`) tethers an
    element to another and auto-flips it when it would leave the viewport — deletes a tooltip/
    popper library. Every engine ships it, but only recently: Chrome 125, Safari 26, and
    Firefox 147 (January 2026). Treat it as newly-Baseline — ship it with
    `position-try-fallbacks` and a fallback layout that degrades to non-ideal rather than
    broken, because a real audience still includes browsers a version or two behind.
    (Verified 2026-07.)
- `prefers-reduced-motion: reduce` must gate every non-trivial animation — not an enhancement.
  Parallax and large page transitions can trigger vestibular symptoms or seizures in affected
  users. This is one media-query block, not optional polish.
- States: hover/focus/active should feel deliberately designed, not left at UA defaults;
  `:focus-visible` for keyboard-only focus rings so mouse clicks don't show them.
- Target size: WCAG 2.2 **AA** (2.5.8, Target Size Minimum) requires **24×24 CSS px**; the
  widely-quoted 44×44 is **AAA** (2.5.5) and the Apple HIG touch bar. Hold 24×24 as the floor
  everywhere and 44×44 on touch-first surfaces. The requirement is the *hit area*, not the
  glyph — padding, an enlarged pseudo-element, or spacing between adjacent targets all satisfy
  it without redesigning the icon.
- Verify: `grep -rnE "transition:.*(width|height|top|left|right|bottom|margin|padding)"` must be
  empty; `grep -rn "prefers-reduced-motion"` must not be empty; `grep -rn
  "addEventListener('scroll'"` — each hit, could it be a scroll timeline instead? DevTools
  Performance recording during the animation should show no Layout/Paint bars; toggle "Emulate CSS
  prefers-reduced-motion: reduce" and confirm the app stays fully usable.
