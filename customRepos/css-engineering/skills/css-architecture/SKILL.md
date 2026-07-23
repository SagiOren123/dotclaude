---
name: css-architecture
description: Structure a stylesheet to a consistent standard — cascade layers to control the cascade instead of specificity wars, flat single-class selectors, native nesting kept shallow, @scope for component isolation, :has() for parent and sibling conditions, and a file organization that scales. Use when asked to organize or refactor CSS, fix a specificity problem or an !important chain, set up cascade layers, name classes, adopt a methodology like BEM, choose between CSS Modules/Tailwind/vanilla, or debug why a style is not applying.
---

# CSS Architecture

Produces a stylesheet where the winner of any conflict is a decision you made in one place, not an
accident of specificity — and where the answer to "why isn't this applying?" takes seconds.

The rules are in `~/gitClones/dotclaude/customRepos/css-engineering/CLAUDE.md`. This skill is how to apply them.

## Start here

1. **Declare your layers once, at the top.** The order of that one line decides every conflict in the
   codebase. A style in a later layer beats *any* specificity in an earlier one.
   `references/layers-and-cascade.md`.
2. **Keep selectors flat.** One class does the job. Specificity is not a tool for winning — layers are.
   `references/layers-and-cascade.md`.
3. **Nest one level, at most two.** Native nesting makes deep descendant chains easy to write and just
   as brittle as they always were. `references/nesting-and-scope.md`.
4. **Name for meaning, not appearance.** `.card--featured`, never `.blue-border-lg`. The day the
   featured card turns green, one of those names is a lie. `references/organization.md`.
5. **Start the reset from `assets/reset.css`.** It is written to be copied in whole and imported with
   `layer(reset)` — do not rewrite one from memory. `references/organization.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The one line that runs the cascade

```css
@layer reset, base, tokens, layout, components, utilities;
```

Everything after that is placed into a layer, and the layer decides. This is the highest-leverage line
in a stylesheet, and it must appear **before** any of the layers are populated — the first declaration
of the order is the one that counts.

Consequences worth internalizing:

- A single class in `utilities` beats a 4-selector chain in `components`. Specificity does not cross a
  layer boundary.
- Third-party CSS goes in an early layer (`@import "lib.css" layer(vendor);`), and now you can override
  it with a plain class — no `!important`, no fighting.
- **Unlayered styles beat every layer.** Anything you forget to put in a layer wins over everything you
  carefully organized, which is its own trap.

## References

| File | Covers |
|---|---|
| `references/layers-and-cascade.md` | `@layer`, specificity, `:where()`/`:is()`, `!important`, how conflicts actually resolve |
| `references/nesting-and-scope.md` | Native nesting and its `&` rules, `@scope`, `:has()`, component isolation |
| `references/organization.md` | File layout, naming, BEM vs utilities vs CSS Modules, when each earns its place |
| `assets/reset.css` | The reset itself — copy it in, import it with `layer(reset)` |

## The three most often broken

**The specificity war, and the `!important` that ends it.** Someone adds `#app .sidebar .card h2`, the
next person needs to override it and cannot, and reaches for `!important` — which the person after them
answers with `!important` of their own. The cascade is now unmaintainable. Layers make the entire fight
unnecessary: put the override in a later layer and one class wins.
`references/layers-and-cascade.md`.

**Nesting three levels deep because it is easy now.** Native nesting compiles to the same descendant
selectors that made Sass codebases unreadable. Three levels of `&` produces `.card .header .title
.icon` — high specificity, impossible to reuse, and coupled to a DOM structure that will change.
`references/nesting-and-scope.md`.

**Names that describe the pixels.** `.mt-20`, `.red-text`, `.sidebar-300` — every one of them becomes a
lie the first time the design changes, and the alternative is renaming every call site. Name the role.
`references/organization.md`.

## Verify

```bash
npx stylelint "src/**/*.css"

grep -rn "!important" src --include=*.css    # each one must be justified, or converted to a layer
grep -rnE "#[a-zA-Z-]+\s*\{" src --include=*.css     # id selectors: specificity 100, unbeatable by a class
grep -rc "&" src --include=*.css | sort -t: -k2 -rn | head    # the deepest-nested files: inspect them
grep -rnE ":(where|is)\([^)]*::" src --include=*.css    # pseudo-element inside :where()/:is(): matches nothing
```

In DevTools, the Styles pane shows the layer each rule came from and strikes through the losers. If you
cannot tell at a glance why a rule lost, the architecture is the problem — not that rule.

The architecture is right when: one `@layer` line explains every conflict, no selector needs an id or an
`!important` to win, nesting never exceeds two levels, and a class name survives a redesign.
