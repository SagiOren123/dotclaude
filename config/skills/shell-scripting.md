# Shell Scripting

Authoring, reviewing, documenting, and testing shell scripts and CLI tools to a consistent standard (clig.dev, GNU Coding Standards, POSIX Issue 8, `sysexits.h`, `man-pages(7)`, ShellCheck).

Distinct from [cli-tools.md](cli-tools.md), which tracks skills for *driving* external CLIs (Obsidian, Exa, Ollama) rather than *authoring* them.

Source package: `customRepos/cli-engineering/` — a locally authored, self-contained package with its own `CLAUDE.md` and `tooling/`. The always-on rules in `customRepos/cli-engineering/CLAUDE.md` are **not** installed into `~/.claude/rules/`; they apply within the package and wherever a project copies them.

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | shell-cli-authoring | Writes a conforming script from a tested template — strict mode, arg parsing, `--help`/`--version`, stdout/stderr split, `sysexits` codes. Ships 8 tested libraries and 7 templates | cli-engineering | `customRepos/cli-engineering/skills/shell-cli-authoring/` | installed |
| 2 | shell-script-review | Findings report by severity, plus the safety gate that stops you executing an unreviewed script — `--help` runs a script that ignores its arguments | cli-engineering | `customRepos/cli-engineering/skills/shell-script-review/` | installed |
| 3 | cli-standards-reference | The exact wording of clig.dev, GNU (incl. all 352 canonical long-option names), POSIX Issue 8, `sysexits.h`, and `man-pages(7)`. Cited by the other four | cli-engineering | `customRepos/cli-engineering/skills/cli-standards-reference/` | installed |
| 4 | shell-testing | bats and shellspec tests for the CLI interface contract, plus the signal-testing traps that silently make such tests assert nothing | cli-engineering | `customRepos/cli-engineering/skills/shell-testing/` | installed |
| 5 | shell-cli-docs | `man(1)` pages via scdoc in `man-pages(7)` section order, verified with `groff -ww -z` and `lexgrog`; READMEs and the three documentation layers | cli-engineering | `customRepos/cli-engineering/skills/shell-cli-docs/` | installed |
