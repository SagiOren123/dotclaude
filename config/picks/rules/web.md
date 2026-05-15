# Top 5: Web Rules

| # | Rule | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | design-quality.md | Anti-template policy with specific banned patterns — the only rule that actively prevents generic-looking UI from shipping | ECC web | `repos/everything-claude-code/rules/web/design-quality.md` | active |
| 2 | performance.md | Concrete CWV targets and bundle budgets — gives Claude measurable constraints instead of vague "be fast" instructions | ECC web | `repos/everything-claude-code/rules/web/performance.md` | active |
| 3 | security.md | CSP nonce setup, XSS prevention, HTTPS headers — web-specific attack surface not covered by common security rules | ECC web | `repos/everything-claude-code/rules/web/security.md` | active |
| 4 | patterns.md | Component composition, state management by concern, URL as state — prevents the most common React/Vue architectural mistakes | ECC web | `repos/everything-claude-code/rules/web/patterns.md` | active |
| 5 | hooks.md | Format-on-save, lint, type-check hooks wired to Write/Edit — automated quality enforcement without manual steps | ECC web | `repos/everything-claude-code/rules/web/hooks.md` | active |
