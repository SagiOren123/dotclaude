# Preprocessors — Less/SCSS on top of modern CSS

Part of the style deep dive. Siblings: `architecture.md`, `layout.md`, `tokens.md`, `interaction.md`, `performance.md`.

- **Native CSS closed most of the gap that justified a preprocessor.** Nesting, custom properties,
  `color-mix()`/relative color, and `@layer` cover what Sass nesting, `$variables`, and manual
  color functions used to be the only way to get. Reach for Less/SCSS variables and mixins only
  for what native CSS still can't do (loops/each over a data structure, string manipulation,
  math beyond `calc()`) — don't reintroduce `$spacing: 8px` where a custom property already works
  and is inspectable/overridable at runtime, which a compile-time Sass variable is not.
- **When a codebase already has a preprocessor, don't fight its patterns mid-file.** Introducing
  raw CSS nesting next to `&`-based Sass nesting in the same partial is a bigger readability cost
  than either convention alone. Match the file's existing dialect; migrate a whole
  component/partial at once if migrating at all, not rule-by-rule.
- **`@use`/`@forward`, never `@import`, in Sass.** Sass's own `@import` is deprecated (removed in
  Dart Sass 3.0) — it pollutes global namespace and has no privacy. `@use "tokens" as t;` gives
  namespaced, one-time-evaluated access; `@forward` re-exports a module's members from a barrel
  partial. This mirrors the native-CSS `@import` performance caveat (see `performance.md`) but for
  a different reason: namespace collision, not a network round-trip.
- **Less `@variables` are late-bound (dynamic scope), Sass `$variables` are lexically scoped** —
  the same variable name means something different in the two languages, and porting a mixin from
  one to the other without checking scoping rules is a common silent bug (a nested Less variable
  reference resolves at the point of *use*, not definition).
- **Compile-time math is not a token.** `$spacing-lg: $spacing * 2` bakes a fixed value into the
  output CSS at build time; it cannot respond to a runtime theme switch or a container query the
  way `calc(var(--spacing) * 2)` can. Keep the custom-property token layer as the runtime-facing
  API even in a Sass/Less codebase; use preprocessor variables only for build-time constants
  (breakpoint lists, path prefixes) that never need to change without a rebuild.
- **Placeholder selectors (`%placeholder` in Sass) or mixins for pure code reuse**, not for values
  — a mixin that only sets custom properties is worse than a plain CSS custom-property block,
  since it hides the cascade behind a compile step for no benefit.
- Verify: `grep -rn "@import" **/*.scss **/*.less` should be empty (Sass: migrated to `@use`;
  Less: prefer per-file `@import (reference)` only for mixin/variable libraries, never for output
  CSS you already ship elsewhere); confirm no Sass/Less variable duplicates a value that's already
  a CSS custom property in `tokens.md`.
