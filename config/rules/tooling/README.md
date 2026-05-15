# Tooling Rules

Project-local guardrails and reusable rule templates for Claude Code and oh-my-claudecode.

## ECC Project-Local Rules

Source: `repos/everything-claude-code/.claude/rules/`
These are rules active when working inside the ECC repo itself.

| Rule | Title | What it covers | Path |
|---|---|---|---|
| everything-claude-code-guardrails.md | Everything Claude Code Guardrails | ECC-specific constraints, naming conventions, file placement, commit scope rules | `repos/everything-claude-code/.claude/rules/everything-claude-code-guardrails.md` |
| node.md | Node.js Rules for everything-claude-code | CommonJS vs ESM requirements, hook script conventions, test structure for ECC | `repos/everything-claude-code/.claude/rules/node.md` |

## oh-my-claudecode Template Rules

Source: `repos/oh-my-claudecode/templates/rules/`
Reusable templates for bootstrapping rules in new projects.

| Rule | Title | What it covers | Path |
|---|---|---|---|
| coding-style.md | Coding Style Rules | Minimal universal coding style template for new projects | `repos/oh-my-claudecode/templates/rules/coding-style.md` |
| git-workflow.md | Git Workflow Rules | Commit format, branching, PR checklist template | `repos/oh-my-claudecode/templates/rules/git-workflow.md` |
| karpathy-guidelines.md | Karpathy Coding Guidelines | LLM coding pitfall prevention — surgical changes, surface assumptions, verify success criteria | `repos/oh-my-claudecode/templates/rules/karpathy-guidelines.md` |
| performance.md | Performance Rules | Model selection and context management template | `repos/oh-my-claudecode/templates/rules/performance.md` |
| security.md | Security Rules | Security checklist template for new projects | `repos/oh-my-claudecode/templates/rules/security.md` |
| testing.md | Testing Rules | Test coverage and TDD requirements template | `repos/oh-my-claudecode/templates/rules/testing.md` |
