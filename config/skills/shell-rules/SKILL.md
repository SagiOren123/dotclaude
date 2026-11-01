---
name: shell-rules
description: "Non-negotiables for any shell script or CLI tool, its tests, man page, or README. Load before writing, changing, fixing, or reviewing one, including a snippet in a chat answer."
---

# Shell / CLI Engineering

Non-negotiables for any shell script or CLI tool. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

## Read before you run

Read a script before executing it, even to pass `--help`: a script that never parses its arguments runs its payload on `--help`. Execute it only when `--help` reaches a branch that exits before any work; otherwise work statically and say so. The full gate: [references/review.md](references/review.md) §0.

## Bash

- Shell glues commands together. When the job needs data structures, parsing beyond `jq`, or real control flow, say so and offer another language before writing it.
- `#!/usr/bin/env bash`. Write POSIX `sh` only when explicitly asked.
- `set -euo pipefail` on every script.
- Quote every expansion: `"$var"`, `"${arr[@]}"`, `"$@"`. Never bare `$*`.
- `local` on every variable inside a function.
- Guard external commands with `command -v` before use; degrade or fail loudly, never silently.

## Streams and exit

- **stdout carries data only.** All messages, logs, progress, and errors go to stderr.
- Exit `0` on success, non-zero on failure: `sysexits.h` codes (`EX_USAGE`=64, `EX_UNAVAILABLE`=69, …), or the script's existing documented `1`/`2` convention. One convention per program.
- Never use an application exit code above 125 — `bash(1)`: "the shell may use values above 125 specially."
- `--help` and `--version` are successful operations: print to stdout, exit `0`.
- A usage error prints the message, then `Try 'NAME --help' for more information.`, both to stderr — not the full usage.

## Interface

- Every tool supports `-h`/`--help` **and** `--version`. Both are mandatory (GNU Coding Standards).
- Every flag has a long form. Reserve single letters for common options.
- Three separate constants: `readonly PROGNAME='name'` and `readonly VERSION='x.y.z'` for `--version`; `readonly INVOKED_AS="${0##*/}"` for usage and errors.
- Prefer flags to positional arguments. Operands are inputs; outputs go to `-o`/`--output`.
- `--` ends option parsing. `-` means stdin/stdout wherever a file is accepted.
- Confirm before destructive actions. Support `--dry-run` and `--force` where relevant.

## Security

- **Never accept secrets via `argv`** — they leak into `ps` and shell history.
- **Never accept secrets via environment variables** — they leak into child processes and `/proc`.
- Read secrets from a file or from stdin.
- Never `eval` untrusted input. Create temp files with `mktemp`, remove them with a `trap`.
- Validate all input before anything irreversible happens.

## Output

- Disable color when stdout/stderr is not a TTY, when `NO_COLOR` is set non-empty, when `TERM=dumb`, or on `--no-color`.
- No animation when output is not interactive.
- If you change state, say so.

## Files

- Final executables have **no** `.sh` extension. Only sourced libraries use `.sh`.

## Gate

A change is done when it clears [references/review.md](references/review.md) §1–§4 and these pass:

```bash
# -P SCRIPTDIR resolves `source` paths from the script, not the cwd
shellcheck -x -P SCRIPTDIR -o require-double-brackets,avoid-nullary-conditions,deprecate-which script
shfmt -i 4 -ci -d script            # project has an .editorconfig: bare `shfmt -d` (-i or -ci disables it)
bats tests/                         # when the project has tests; or its own runner, e.g. shellspec
```

For a CLI, also run the probes on a script you wrote or have read:

```bash
./script --help >/dev/null    # exit 0, nothing on stderr
./script --version            # stdout, exit 0, constant name
./script --bogus 2>/dev/null  # exit 64 (2 under a 1/2 convention), nothing on stdout
```

A wrapper that forwards unknown flags to the command it wraps skips the `--bogus` probe.

## Where things live

| Task | Read |
|---|---|
| New script or CLI: pick a template, reuse `lib/` | [references/authoring.md](references/authoring.md) |
| Flags, `--help`, `--version` | [references/arg-parsing.md](references/arg-parsing.md), [references/help-usage.md](references/help-usage.md) |
| Streams, exit codes, prompts, destructive actions, machine-readable output | [references/cli-design.md](references/cli-design.md) |
| Strict mode, quoting, arrays, reading input | [references/bash-style.md](references/bash-style.md) |
| Bugs that pass shellcheck and read as correct | [references/anti-patterns.md](references/anti-patterns.md) |
| Secrets, `eval`, temp files, locks, hostile filenames | [references/security.md](references/security.md) |
| POSIX `sh`, macOS bash 3.2, GNU vs BSD tools | [references/portability.md](references/portability.md) |
| Review, audit, or fix a script; the done-check for your own | [references/review.md](references/review.md) |
| ShellCheck codes, suppressions, what it cannot see | [references/shellcheck-guide.md](references/shellcheck-guide.md) |
| Tests: bats, ShellSpec | [references/testing.md](references/testing.md) |
| Man page, README | [references/docs.md](references/docs.md) |
| Exact wording of clig.dev, GNU, POSIX, `sysexits.h`, `man-pages(7)` | [references/standards/](references/standards/) |

When standards seem to conflict, the narrower one wins on syntax (POSIX over GNU: options before operands), clig.dev on behavior.
