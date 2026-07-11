# Architecture — layers, specificity, nesting, file org

Part of the style deep dive. Siblings: `layout.md`, `tokens.md`, `interaction.md`, `performance.md`.

- Declare cascade layers once, first, before any rule populates them:
  `@layer reset, base, tokens, layout, components, utilities;`. Layer order beats specificity —
  a single class in `utilities` beats a 4-selector chain in `components`. **Unlayered styles beat
  every layer**, so a forgotten layer assignment silently wins over everything else.
- Vendor CSS goes in an early layer: `@import "lib.css" layer(vendor);` — now overridable with a
  plain class, no `!important` needed.
- Specificity wars end with layers, not with higher-specificity selectors or `!important` chains.
  Each `!important` invites a stronger one from the next person; a later layer just wins, once.
- `:where()` zeroes out specificity (useful for resettable defaults you want callers to override
  trivially); `:is()` keeps the highest specificity of its arguments. Prefer `:where()` for
  library/reset code.
- Native nesting: one level, two at most. Three levels of `&` reproduces
  `.card .header .title .icon` — high specificity, DOM-coupled, unreusable. Nesting is sugar over
  descendant selectors; it does not fix what made deep selectors brittle.
- `@scope (.card) to (.card-content)` isolates a component's rules to its own subtree and stops
  them leaking into nested unrelated components — an alternative to BEM-by-convention.
- `:has()` enables parent/sibling conditionals (`.card:has(img)`, `label:has(:invalid)`) — powerful
  but see Performance section for cost caveats on broad selectors.
- Naming: name for role/meaning (`.card--featured`), never appearance (`.blue-border-lg`,
  `.mt-20`). Appearance names become lies the moment the design changes.
- File org: one file per component/feature, colocated with markup; a dedicated `tokens.css` in an
  early layer; utilities last. Id selectors (specificity 100) are effectively unbeatable by a
  class — avoid styling by `#id`.
- Verify: `grep -rn "!important"` (each must be justified or replaced by a layer), `grep -rnE
  "#[a-zA-Z-]+\s*\{"` for id selectors, check DevTools Styles pane shows the layer each rule came
  from with losers struck through.
