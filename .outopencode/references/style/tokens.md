# Design tokens — custom-properties/@property/color/theming/fluid-type

Part of the style deep dive. Siblings: `architecture.md`, `layout.md`, `interaction.md`, `performance.md`.

- Every repeated value is a token: color, spacing, radius, duration, easing, type size, shadow,
  z-index. A raw `#3b82f6` or bare `16px` in a component is an orphaned value.
- Two-layer token system: **primitive** tokens name what a value *is* (`--blue-500: oklch(60% 0.18
  250)`), **semantic** tokens name what it *means* (`--color-accent: var(--blue-500)`). Components
  consume only semantic tokens. Brand-color change = edit one primitive; meaning change
  (accent becomes green) = edit one semantic token. Skipping the semantic layer forces a full
  re-audit on every redesign.
- Plain custom properties are untyped strings to the browser — `transition: --angle 1s` does
  nothing, it jumps. `@property --angle { syntax: '<angle>'; inherits: false; initial-value: 0deg;
  }` gives it a type, which is what makes it interpolable/animatable.
- `oklch()` for a perceptually-uniform palette (equal lightness steps look equally light, unlike
  HSL). Derive scales with `color-mix(in oklch, var(--blue-500) 80%, white)` rather than hand-
  picking every shade — fewer things to keep in tune, and relative color syntax
  (`oklch(from var(--brand) calc(l + 0.1) c h)`) derives variants from one base.
- `light-dark(#fff, #111)` inside a single declaration replaces duplicated
  `@media (prefers-color-scheme: dark)` blocks — one token, both themes, nothing to forget to
  update in the dark copy. Requires `color-scheme: light dark` on `:root`.
- Fluid scales: `clamp(min, preferred, max)` for type and space —
  `--text-hero: clamp(3rem, 1rem + 7vw, 8rem)` interpolates continuously instead of jumping at
  four breakpoints. Prefer a `vw`-driven preferred value (optionally mixed with `rem`) so it scales
  with viewport but has hard floor/ceiling.
- Container-relative units (`cqi`) can drive component-local fluid type independent of viewport.
- Verify: `grep -rnE "#[0-9a-fA-F]{3,8}\b"` outside the token file; `grep -rnE ":\s*[0-9]+px"`
  excluding `1px`/`0px` for magic pixel values; `grep -rn "prefers-color-scheme"` — each hit, could
  it be `light-dark()`?; `grep -rn "transition:.*--"` — every animated custom property needs a
  matching `@property`.
