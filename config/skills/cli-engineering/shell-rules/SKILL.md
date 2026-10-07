---
name: shell-rules
description: "Non-negotiables for any shell script or CLI tool. Load before writing, changing, or reviewing it."
---

# Shell / CLI Engineering

Non-negotiables for any shell script or CLI tool. These are defaults, not overrides: where the project's own config, its CLAUDE.md, or the user says otherwise, follow them and name the rule you are departing from.

## Bash

- `#!/usr/bin/env bash`. Write POSIX `sh` only when explicitly asked.
- `set -euo pipefail` on every script.
- Quote every expansion: `"$var"`, `"${arr[@]}"`, `"$@"`. Never bare `$*`.
- `local` on every variable inside a function.
- Guard external commands with `command -v` before use; degrade or fail loudly, never silently.

## Streams and exit

- **stdout carries data only.** All messages, logs, progress, and errors go to stderr.
- Exit `0` on success, non-zero on failure, following the `sysexits.h` taxonomy (`EX_USAGE`=64, `EX_UNAVAILABLE`=69, …).
- Never use an application exit code above 125 — `bash(1)`: "the shell may use values above 125 specially."
- `--help` and `--version` are successful operations: print to stdout, exit `0`.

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
- Read secrets from a file or from stdin. This rule has no exception.
- Never `eval` untrusted input. Create temp files with `mktemp`, remove them with a `trap`.
- Validate all input before anything irreversible happens.

## Output

- Disable color when stdout/stderr is not a TTY, when `NO_COLOR` is set non-empty, when `TERM=dumb`, or on `--no-color`.
- No animation when output is not interactive.
- If you change state, say so.

## Files

- Final executables have **no** `.sh` extension. Only sourced libraries use `.sh`.
- Every script must pass `shellcheck` and `shfmt -d`.

## Where the reasoning lives

Rules above are terse on purpose. The authority and the exact wording behind each:

| Need | Skill |
|---|---|
| Write a script or CLI tool | the `shell-cli-authoring` skill |
| Look up the exact standard | the `shell-cli-reference` skill |
| Review or fix an existing script | the `shell-script-review` skill |
| Man page, README, usage docs | the `shell-cli-docs` skill |
| Tests (bats / shellspec) | the `shell-testing` skill |
