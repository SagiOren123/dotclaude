# Language Rules

Picks are the most complete and broadly applicable language rule sets.
Each entry represents a full set of 5 rule files for that language.

| # | Language | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | TypeScript | Most complete language ruleset — covers modern TS patterns, strict type safety, ESLint hooks, and async correctness | ECC | `repos/everything-claude-code/rules/typescript/` | installed |
| 2 | Python | Highest signal-to-noise for AI/ML/script work — covers type hints, async, pytest patterns, and security | ECC | `repos/everything-claude-code/rules/python/` | installed |
| 3 | Go | Go's explicit error handling and concurrency make a rule set essential — prevents the most common goroutine and interface mistakes | ECC | `repos/everything-claude-code/rules/golang/` | installed |
| 4 | Rust | Rust's compiler strictness means LLMs make ownership/lifetime mistakes without rules — highest payback per install | ECC | `repos/everything-claude-code/rules/rust/` | installed |
| 5 | Kotlin | Coroutines, sealed classes, and null safety have enough footguns to warrant explicit rules — especially useful for Android/KMP | ECC | `repos/everything-claude-code/rules/kotlin/` | installed |
