# CLI Conformance Checklist

The condensed form. Each line traces to a standard; follow the link when you need the exact wording.

## Interface

- [ ] `-h` and `--help` both work, and print to stdout, exit 0 — [GNU](references/gnu.md)
- [ ] `--version` works, prints a **constant** canonical name (not `$0`), exits 0 — [GNU](references/gnu.md)
- [ ] Every flag has a long form — [clig](references/clig.md)
- [ ] Single-letter flags reserved for common options only — [clig](references/clig.md)
- [ ] Standard flag names used with standard meanings (`-f` force, `-n` dry-run, `-o` output, `-q` quiet) — [clig](references/clig.md)
- [ ] Any invented long-option name checked against the [GNU option table](references/gnu-option-table.md) first
- [ ] `--quiet` also accepts `--silent` — [GNU option table](references/gnu-option-table.md)
- [ ] `-v` means verbose, not version — [clig](references/clig.md)
- [ ] Flags preferred over positional arguments — [clig](references/clig.md)
- [ ] Operands are inputs; outputs specified with `-o`/`--output` — [GNU](references/gnu.md)
- [ ] `--` terminates option parsing — [POSIX G10](references/posix.md)
- [ ] `-` means stdin/stdout wherever a file is accepted — [POSIX G13](references/posix.md)
- [ ] Running with no args (when args are required) prints concise help — [clig](references/clig.md)

## Streams

- [ ] stdout carries data only
- [ ] All messages, logs, progress, and errors go to stderr
- [ ] `usage()` writes to stderr on error, stdout on `--help`
- [ ] Machine-readable output available (`--json` or `--plain`) where it doesn't hurt usability

## Exit codes

- [ ] 0 on success, non-zero on failure — [exit-codes](references/exit-codes.md)
- [ ] Codes follow `sysexits.h`, or a documented 1/2 convention — consistently, not both
- [ ] No application codes above 125 (signal territory)
- [ ] `--help` and `--version` exit 0

## Color and TTY

- [ ] Color disabled when stdout/stderr is not a TTY (`[[ -t 1 ]]`)
- [ ] `NO_COLOR` (non-empty) disables color — [no-color.org](https://no-color.org/)
- [ ] `TERM=dumb` disables color
- [ ] `--no-color` supported
- [ ] No animation when not interactive

## Interactivity

- [ ] Prompts only when stdin is a TTY (`[[ -t 0 ]]`)
- [ ] `--no-input` disables all prompts and fails with instructions instead
- [ ] Nothing *requires* a prompt — every prompt has a flag equivalent
- [ ] Passwords never echoed
- [ ] Ctrl-C exits promptly

## Destructive actions

- [ ] State changes are reported to the user
- [ ] `--dry-run` supported where relevant
- [ ] Confirmation before moderate/severe destruction; `--force` to skip
- [ ] Severe destruction requires typing the name or `--confirm=name`

## Security

- [ ] **No secrets in `argv`** — they leak into `ps` and shell history
- [ ] **No secrets in environment variables** — they leak into child processes and `/proc`
- [ ] Secrets read from a file or stdin
- [ ] No `eval` on untrusted input
- [ ] Temp files created with `mktemp`, cleaned up via `trap`
- [ ] All input validated before anything irreversible

## Bash mechanics

- [ ] `#!/usr/bin/env bash`
- [ ] `set -euo pipefail`
- [ ] Every expansion quoted: `"$var"`, `"${arr[@]}"`, `"$@"`
- [ ] `"$@"` not `$*` — [TLCL ch. 32](references/gnu.md)
- [ ] `[[ ]]` not `[ ]`
- [ ] `local` on every function variable
- [ ] External commands guarded with `command -v` before use
- [ ] Final executables have **no** `.sh` extension; sourced libraries keep it
- [ ] `shellcheck` clean
- [ ] `shfmt -d` clean

## Documentation

- [ ] `--help` exists (mandatory, independent of any man page)
- [ ] Man page, if present, is section 1 (or 8 for root-only tools)
- [ ] Man page sections in `man-pages(7)` order — [man-pages](references/man-pages.md)
- [ ] `NAME` line uses `\-`
- [ ] Examples lead with the common case
