# Checklist: design tokens

Run before calling the token system done.

## Coverage

- [ ] No component contains a raw colour, a magic pixel value, a duration, or a shadow
- [ ] Every repeated value is a token: colour, space, radius, type, shadow, duration, easing, z-index
- [ ] The spacing scale is used for all margin, padding, and gap — no off-scale values
- [ ] z-index values come from an ordered set of tokens declared together

## Structure

- [ ] Tokens are split into primitives (name the value) and semantics (name the role)
- [ ] Components consume **semantic** tokens only — never `--blue-500` directly
- [ ] No semantic token is named for its appearance (`--color-dark-gray`)
- [ ] All tokens live in one file, on `:root`, inside a `tokens` layer

## Colour

- [ ] The palette is `oklch()`, derived from a few base hues rather than hand-picked
- [ ] Hover, subtle, and disabled variants come from `color-mix()` or relative colour, not new hex codes
- [ ] Every `color-mix()` interpolates `in oklch` (or `in oklab`), never `in srgb`
- [ ] Theming uses `light-dark()` — no duplicated `prefers-color-scheme` block
- [ ] `color-scheme: light dark` is declared on `:root` (without it, `light-dark()` does nothing)
- [ ] Contrast is measured: 4.5:1 body, 3:1 large text and UI boundaries — including placeholders, disabled states, and text on the accent colour, in both themes
- [ ] No information is conveyed by colour alone

## Typography and space

- [ ] Type and section spacing are fluid via `clamp()`, not a stack of breakpoints
- [ ] Every `clamp()` preferred value includes a `rem` term (a viewport-only value breaks zoom — WCAG 1.4.4)
- [ ] `line-height` is unitless everywhere
- [ ] Body text has a measure (`max-width: ~65ch`)
- [ ] Component type scales with `cqi` where it should respond to its container, not the viewport
- [ ] Radii, border widths, and icon sizes are **not** fluid

## Animation

- [ ] Every custom property that is transitioned or animated is registered with `@property`
- [ ] Every `@property` declares `syntax`, `inherits`, and `initial-value`
