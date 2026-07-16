# Web Rules

| # | Rule | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | design-quality.md | Anti-template policy with specific banned patterns — the only rule that actively prevents generic-looking UI from shipping | ECC web | `repos/everything-claude-code/rules/web/design-quality.md` | installed |
| 2 | performance.md | Concrete CWV targets and bundle budgets — gives Claude measurable constraints instead of vague "be fast" instructions | ECC web | `repos/everything-claude-code/rules/web/performance.md` | installed |
| 3 | security.md | CSP nonce setup, XSS prevention, HTTPS headers — web-specific attack surface not covered by common security rules | ECC web | `repos/everything-claude-code/rules/web/security.md` | installed |
| 4 | patterns.md | Component composition, state management by concern, URL as state — prevents the most common React/Vue architectural mistakes | ECC web | `repos/everything-claude-code/rules/web/patterns.md` | installed |
| 5 | hooks.md | Format-on-save, lint, type-check hooks wired to Write/Edit — automated quality enforcement without manual steps | ECC web | `repos/everything-claude-code/rules/web/hooks.md` | installed |
| 6 | coding-style.md | Web-specific file organization, CSS custom properties, animation-only-property discipline, semantic HTML — was installed alongside the originally-tracked rules as part of the full `web/` directory, previously untracked | ECC web | `repos/everything-claude-code/rules/web/coding-style.md` | installed |
| 7 | testing.md | Priority order for web QA — visual regression, accessibility, performance, cross-browser, responsive — was installed alongside the originally-tracked rules as part of the full `web/` directory, previously untracked | ECC web | `repos/everything-claude-code/rules/web/testing.md` | installed |
