---
name: cli-standards-reference
description: Canonical reference for command-line interface standards — clig.dev, GNU Coding Standards, POSIX Utility Syntax Guidelines, sysexits.h exit codes, and man-pages(7) section conventions. This is a lookup surface cited by the other shell skills rather than a workflow. Use when you need the exact, authoritative wording of a CLI convention: what --help and --version must do, the standard flag-name table, POSIX guidelines 1-14, which exit code to return, or the canonical man page section order.
---

# CLI Standards Reference

The shared foundation for `shell-cli-authoring`, `shell-script-review`, `shell-cli-docs`, and `shell-testing`. Those skills duplicate the short checklist they need; this is where the full text lives.

## Reference files

| File | Covers |
|---|---|
| [`references/clig.md`](references/clig.md) | clig.dev — the modern CLI design guidelines. Output, errors, flags, interactivity, config precedence, env vars |
| [`references/gnu.md`](references/gnu.md) | GNU Coding Standards §4.8 — the `--help`/`--version` mandate and long-option policy |
| [`references/gnu-option-table.md`](references/gnu-option-table.md) | All 352 canonical GNU long-option names. Check before inventing a flag |
| [`references/posix.md`](references/posix.md) | POSIX (Issue 8, POSIX.1-2024) Utility Syntax Guidelines 1–14, verbatim |
| [`references/exit-codes.md`](references/exit-codes.md) | `sysexits.h` taxonomy, transcribed from `/usr/include/sysexits.h` |
| [`references/man-pages.md`](references/man-pages.md) | `man-pages(7)` section order and numbering |
| [`checklist.md`](checklist.md) | The condensed conformance checklist other skills copy from |

## The three standards, and when each governs

They overlap but do not conflict, because each claims a different scope.

**POSIX** defines the *syntax* a utility's arguments must have — single-character options, `-` and `--` delimiters, grouping, ordering. It is the narrowest and oldest, and says nothing about long options. Here, POSIX means Issue 8 (POSIX.1-2024).

**GNU** extends POSIX with *long options* (`--verbose`) and mandates two of them: every program must support `--help` and `--version`. Where GNU permits options after operands, POSIX does not — GNU calls this out explicitly as an extension.

**clig.dev** governs *behavior and UX*: what to print, where to print it, when to use color, how to fail, how to prompt. It assumes POSIX/GNU syntax underneath.

When they appear to disagree, the narrower standard wins on syntax and clig.dev wins on behavior.

## Two conflicts worth knowing

**`getopts` cannot parse long options.** The bash `getopts` builtin handles only single-character options. TLCL puts it plainly: "`getopts` does not (easily) support long-format options." Yet GNU mandates `--help` and `--version`, and clig.dev says to "have full-length versions of all flags." A script therefore cannot satisfy both by using bare `getopts`. See [`references/gnu.md`](references/gnu.md) for the two resolutions.

**Secrets must not travel through `argv` or the environment.** clig.dev forbids both: flags leak into `ps` output and shell history; environment variables leak into child processes and crash dumps. Read secrets from a file or from stdin. This is the one rule with no exception.
