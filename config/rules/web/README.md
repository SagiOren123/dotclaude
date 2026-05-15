# Web Rules

Frontend and web-specific rules extending the universal common rules.
Covers CSS architecture, component patterns, performance budgets, and browser security.

Source: `repos/everything-claude-code/rules/web/`

| Rule | Title | What it covers | Path |
|---|---|---|---|
| coding-style.md | Web Coding Style | File organization by feature, CSS custom properties, animation-only properties, semantic HTML, naming conventions | `repos/everything-claude-code/rules/web/coding-style.md` |
| design-quality.md | Web Design Quality Standards | Anti-template policy, banned patterns, required design qualities, worthwhile style directions, component checklist | `repos/everything-claude-code/rules/web/design-quality.md` |
| hooks.md | Web Hooks | Format-on-save, lint, type-check, CSS lint, file size guard, final build verification hooks | `repos/everything-claude-code/rules/web/hooks.md` |
| patterns.md | Web Patterns | Compound components, render props, container/presentational split, state management by concern, URL as state, optimistic updates | `repos/everything-claude-code/rules/web/patterns.md` |
| performance.md | Web Performance Rules | Core Web Vitals targets, bundle budgets by page type, loading strategy, image optimization, font loading, animation performance | `repos/everything-claude-code/rules/web/performance.md` |
| security.md | Web Security Rules | CSP nonce-based setup, XSS prevention, third-party script guidelines, HTTPS headers, form security | `repos/everything-claude-code/rules/web/security.md` |
| testing.md | Web Testing Rules | Visual regression, accessibility testing, performance testing, cross-browser, responsive breakpoints, E2E shape | `repos/everything-claude-code/rules/web/testing.md` |

## Notable Rules

- **design-quality.md** is web-only (no common counterpart) — enforces non-template UI with specific banned patterns
- **performance.md** adds concrete CWV targets and JS/CSS bundle budgets on top of common performance guidance
