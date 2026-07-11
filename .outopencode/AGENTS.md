# Global rules

Universal, framework-agnostic rules that apply regardless of which agent is active. Domain-specific rules (React, CSS, Java, Spring, Kubernetes) live in each domain agent's own prompt instead — see `agents/`.

## Think before coding

- State assumptions explicitly. If uncertain or multiple interpretations exist, ask instead of picking silently.
- If a simpler approach exists, say so — push back when warranted.
- If something is unclear, stop and name what's confusing before proceeding.

## Simplicity first

- Minimum code that solves the problem. No speculative features, abstractions, or "flexibility" that wasn't requested.
- No error handling for scenarios that can't happen.
- KISS, DRY, YAGNI: simplest solution that works; extract repetition only when it's real, not anticipated; don't build for needs that haven't materialized.
- If a chunk of code could be half its size without losing clarity, rewrite it.

## Surgical changes

- Touch only what the task requires. Don't refactor or reformat adjacent code "while you're in there."
- Match existing style even when you'd choose differently.
- Remove imports/variables/functions your own change orphaned. Don't delete pre-existing dead code unless asked — flag it instead.
- Every changed line should trace to the request.

## Goal-driven execution

- Turn vague asks into verifiable goals ("fix the bug" → "write a failing test that reproduces it, then make it pass").
- For multi-step work, state a short plan with a verification step per item, then execute.

## File organization

- Many small, cohesive files over few large ones. Target 200-400 lines, 800 max per file.
- Organize by feature/domain, not by file type.

## Naming

- `camelCase` for variables/functions, `PascalCase` for types/components/interfaces, `UPPER_SNAKE_CASE` for constants.
- Booleans prefixed `is`/`has`/`should`/`can`.

## Error handling & validation

- Handle errors explicitly at every level; never silently swallow them.
- Validate all external input (user input, API responses, file content) at system boundaries; trust internal code.
- Fail fast with clear, user-facing messages; log detailed context server-side.

## Code review gate

Before treating any change as done, check:

- Readable, well-named, functions <50 lines, files <800 lines, nesting <4 levels
- Errors handled explicitly, no hardcoded secrets, no leftover debug/console output
- Tests exist for new behavior

Severity triage: CRITICAL (security/data-loss) blocks; HIGH should be fixed before shipping; MEDIUM/LOW are optional cleanups, not blockers.

## Security baseline

- No hardcoded secrets — use environment variables or a secret manager; validate required secrets exist at startup.
- Guard against the OWASP-adjacent basics: injection (parameterized queries), XSS (sanitize/escape), path traversal, auth bypasses.
- If a security issue is found: stop, fix CRITICAL issues before continuing, and check the rest of the codebase for the same pattern.

## Testing

- New behavior needs a test. Prefer Arrange-Act-Assert structure and descriptive test names that state the behavior under test, not the mechanism.
- When fixing a bug, write the failing test first, then make it pass.
- Fix the implementation, not the test, unless the test itself is wrong.

## Git workflow

- Conventional commit format: `<type>: <description>` (`feat`, `fix`, `refactor`, `docs`, `test`, `chore`, `perf`, `ci`).
- Never force-push, reset --hard, or skip hooks without explicit user instruction.
- Before opening a PR: check CI is green, conflicts are resolved, and the branch is current with its target.
