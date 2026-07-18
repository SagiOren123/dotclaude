---
name: shell-testing
description: Test a shell script. Produces a test strategy plus generated bats-core or ShellSpec tests covering the CLI interface contract (--help, --version, unknown options, stdout vs stderr, exit codes), the data path, edge cases (spaces, newlines, leading hyphens, empty strings), and error branches. Use when asked to test a bash script, write bats tests, write shellspec tests, add test coverage to a script, or check that a script behaves correctly.
---

# Shell Testing

Both frameworks are installed. **Default to bats** — it is plain bash with nothing to learn. Use shellspec when you want parameterized cases or its stdout/stderr matchers.

## Read the script before you run it

A script that does not handle `--help` ignores it and **runs**. Executing it under a test harness does whatever the script does, including `rm -rf`. Check first:

```bash
grep -qE '(--help|-h\))' script || echo 'DOES NOT HANDLE --help — do not execute'
grep -nE '\brm\b|\bmv\b|\bsed -i\b|\bdd\b|\btruncate\b' script
```

Run tests against a fixture in `$BATS_TEST_TMPDIR`, never against real data. See `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-script-review/`.

## Test the contract first

A CLI's interface is its contract. These tests survive every rewrite of the internals.

| Invocation | Assert |
|---|---|
| `--help` | stdout non-empty, **stderr empty**, exit 0 |
| `--version` | stdout non-empty, exit 0, constant name |
| `--bogus` | **stdout empty**, stderr non-empty, exit 64 |
| no args (if required) | usage on stderr, non-zero |
| `-- -weird` | `-weird` is an operand, not a flag |
| `"two words"` | survives as one argument |

Then the data path. Then edge cases: empty string, embedded newline, leading hyphen, spaces in paths.

## Start from a template

| File | What |
|---|---|
| `templates/example.bats` | 9 tests covering the full contract. Runs green against `examples/greet`. |
| `templates/example_spec.sh` | The same contract in shellspec. 8 examples, green. |
| `templates/.shellspec` | The project marker shellspec requires. Copy it to the project root. |
| `examples/greet` | A tiny conforming script the templates test against. |

```bash
bats templates/example.bats
shellspec templates/example_spec.sh
```

## Four things that will waste an hour

**`run --separate-stderr` needs bats-core 1.5.0.** Declare `bats_require_minimum_version 1.5.0` or bats prints `BW02` on every run. Without `--separate-stderr`, `$output` merges stdout and stderr and the stream contract cannot be tested at all.

**shellspec needs a `.shellspec` file at the project root.** Without one it warns and runs your spec under `/bin/sh` instead of bash. Contents: `--shell bash`.

**Signals cannot be tested from a background job.** A signal ignored when the shell started cannot be trapped, and background jobs from a non-interactive shell inherit `SIGINT` as `SIG_IGN`. `bash script & kill -INT $!` asserts nothing — the `INT` trap never fires and the script exits 0 regardless. Test `SIGTERM` instead, or assert the observable effect (the temp file is gone) rather than the exit status.

**bash defers `SIGINT` until the foreground child finishes.** Signal a script that is `sleep 5` and your test waits five seconds.

## Legacy scripts: characterize before you change

Capture what the script does now — stdout, stderr, exit status, files touched — and write that down as tests. They assert *current* behavior, not correct behavior. Then change the script; a failure means you moved something you did not intend to.

Do not edit a characterization test to match new behavior without deciding, deliberately, that the old behavior was wrong.

## Coverage

There is no useful line-coverage tool for bash. Coverage means: every flag exercised, every exit code produced, every error branch reached. Enumerate them from `--help` and from the `case` statement.

An error branch no test can reach is either dead code or unreachable by construction. Both are findings — report them.

## Before you commit

Run the checks in this order. Static analysis first: it fails faster and its findings are cheaper to fix.

```bash
shellcheck -x -P lib script lib/*.sh
shfmt -i 4 -ci -d script lib/*.sh
bats --tap tests/
```

Wire them with `../../tooling/pre-commit-config.yaml`, or with the Claude Code hook in `../../tooling/hooks/`. This package ships no CI workflow.

## Reference

`references/testing.md` — what to test, both frameworks in depth, the bats and shellspec gotchas, characterization testing, coverage.

A real suite lives at `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-authoring/tests/lib.bats`: 19 tests, including the `SIGTERM` workaround and a comment explaining why the `SIGINT` case is deliberately absent.
