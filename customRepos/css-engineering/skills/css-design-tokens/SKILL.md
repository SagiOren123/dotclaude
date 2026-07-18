---
name: css-design-tokens
description: Build a design token system in CSS to a consistent standard — custom properties for every repeated value, @property for typed and animatable tokens, oklch and color-mix for a perceptually even palette derived from a few base colours, light-dark() for theming without duplicated blocks, and clamp() for fluid type and space without breakpoints. Use when asked to set up design tokens or a theme, add dark mode, define a colour palette or type scale, make typography or spacing fluid, replace hardcoded values, or animate a custom property.
---

# CSS Design Tokens

Produces a system where every value has one home: change a token, and the change lands everywhere it
should and nowhere it should not.

The rules are in `~/gitClones/dotclaude/customRepos/css-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Every repeated value is a token.** Colour, spacing, radius, duration, easing, type size, shadow,
   z-index. A raw `#3b82f6` or a bare `16px` in a component is a value with no owner.
   `references/tokens.md`.
2. **Derive, do not enumerate.** Define a few base colours and generate the rest with `color-mix()` and
   relative colour syntax. Fifty hand-picked hex codes is fifty things to keep in tune.
   `references/color.md`.
3. **Theme with `light-dark()`.** One declaration, both themes — not two duplicated blocks that drift.
   `references/color.md`.
4. **Fluid, not stepped.** `clamp()` interpolates type and space between a minimum and a maximum, so the
   layout works at every width instead of at four of them. `references/fluid-scales.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## Two layers of tokens

The distinction that makes a system survive a redesign:

```css
@layer tokens {
  :root {
    /* Primitive: what the value IS. Named for itself. No component may use these directly. */
    --blue-500: oklch(60% 0.18 250);
    --gray-900: oklch(20% 0.01 250);
    --size-4: 1rem;

    /* Semantic: what the value MEANS. This is what components use. */
    --color-accent: var(--blue-500);
    --color-text: var(--gray-900);
    --space-md: var(--size-4);
  }
}
```

A component says `color: var(--color-text)`. It never says `var(--gray-900)`, and it certainly never says
`#111`. When the brand colour changes you edit one primitive; when the *meaning* changes (`--color-accent`
now points at green) you edit one semantic token. Skip the semantic layer and every component has to be
re-audited on any change.

## References

| File | Covers |
|---|---|
| `references/tokens.md` | Custom properties, `@property`, inheritance and scoping, the fallback trap, component-level tokens |
| `references/color.md` | `oklch()`, `color-mix()`, relative colour, `light-dark()`, contrast, wide gamut |
| `references/fluid-scales.md` | `clamp()` for type and space, a modular scale, container-relative units |

## The three most often broken

**The hardcoded value that should have been a token.** One `#3b82f6` in one component. Then another. Now
the brand colour lives in eleven places, and a redesign is a find-and-replace that misses three of them —
which nobody notices until a customer does. `references/tokens.md`.

**A custom property that cannot be animated.** Plain custom properties are *strings* to the browser, so
`transition: --angle 1s` does nothing at all — it jumps. `@property` gives the token a **type**, which is
what makes it interpolable. `references/tokens.md`.

**Dark mode as a duplicated block.** Every colour redeclared under `@media (prefers-color-scheme: dark)`,
so every new token must be added twice and one of them will be forgotten. `light-dark()` puts both values
in one declaration. `references/color.md`.

## Verify

```bash
npx stylelint "src/**/*.css"

# Raw values that should be tokens:
grep -rnE "#[0-9a-fA-F]{3,8}\b" src --include=*.css | grep -v "tokens.css"     # colours outside the token file
grep -rnE ":\s*[0-9]+px" src --include=*.css | grep -vE "1px|0px"              # magic pixel values
grep -rn "prefers-color-scheme" src --include=*.css                            # each: could this be light-dark()?
grep -rn "transition:.*--" src --include=*.css                                 # each animated token needs @property
```

The token system is right when: no component contains a raw colour or a magic number, the palette is
derived from a few bases, both themes come from one set of declarations, and changing a brand colour is a
one-line edit.
