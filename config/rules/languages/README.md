# Language Rules

Language-specific overrides and extensions of the universal rules. Each language has 5 rule files covering the same topics with language-idiomatic guidance.

Source: `repos/everything-claude-code/rules/<lang>/`

All language dirs contain: `coding-style.md`, `hooks.md`, `patterns.md`, `security.md`, `testing.md`

## Available Languages

| Language | Dir | Extends common? | Path |
|---|---|---|---|
| TypeScript / JavaScript | `typescript/` | Yes | `repos/everything-claude-code/rules/typescript/` |
| Python | `python/` | Yes | `repos/everything-claude-code/rules/python/` |
| Go | `golang/` | Yes | `repos/everything-claude-code/rules/golang/` |
| Rust | `rust/` | Yes | `repos/everything-claude-code/rules/rust/` |
| Kotlin | `kotlin/` | Yes | `repos/everything-claude-code/rules/kotlin/` |
| Swift | `swift/` | Yes | `repos/everything-claude-code/rules/swift/` |
| Java | `java/` | Yes | `repos/everything-claude-code/rules/java/` |
| C++ | `cpp/` | Yes | `repos/everything-claude-code/rules/cpp/` |
| C# | `csharp/` | Yes | `repos/everything-claude-code/rules/csharp/` |
| Dart | `dart/` | Yes | `repos/everything-claude-code/rules/dart/` |
| PHP | `php/` | Yes | `repos/everything-claude-code/rules/php/` |
| Perl | `perl/` | Yes | `repos/everything-claude-code/rules/perl/` |

## Rule Files per Language

| File | What it covers |
|---|---|
| coding-style.md | Language-specific formatting, idioms, naming, and code organization |
| hooks.md | PostToolUse hooks for formatters, linters, and type checkers specific to the language |
| patterns.md | Language-idiomatic design patterns and architectural conventions |
| security.md | Language-specific security pitfalls, safe APIs, and vulnerability prevention |
| testing.md | Testing framework, test organization, coverage tools, and mock patterns |

## Rule Priority

Language rules override common rules where they conflict — specific beats general.
Each language file references its common counterpart with a `> This file extends` note.
