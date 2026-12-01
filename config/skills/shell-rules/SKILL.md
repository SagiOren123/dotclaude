---
name: shell-rules
description: "Non-negotiables for any shell script or CLI tool, its tests, man page, or README. Load before writing, changing, fixing, or reviewing one, including a snippet in a chat answer."
---

# Shell / CLI Engineering

Non-negotiable means you never drop one of these rules on your own judgement. Where the project's own config, its CLAUDE.md, or the user says otherwise, follow that and name the rule you are departing from. Read before you run and Security are the exception: nothing overrides them.

Each section links its part of [reference.md](reference.md), which holds the traps behind the rules (most pass ShellCheck and read as correct) with the failing and fixed code. Read that part when a case is borderline, and the whole part before the first time you write what it covers (tests, a man page, argument parsing). When standards seem to conflict, the narrower one wins on syntax (POSIX over GNU: options before operands) and clig.dev wins on behavior. Exact wording: [Sources](reference/sources.md).

## Read before you run

Read a script before executing it, even to pass `--help`: a script that never parses its arguments runs its payload on `--help` ([case](reference/read-before-you-run.md)). Execute it only when every argument you will pass (`--help`, `--version`, an unknown option such as `--bogus`) reaches a branch that exits before any work, and every destructive line is unreachable from those branches; even then prefer a read-only sandbox ([bwrap](reference/read-before-you-run.md)), a container, or a copied fixture. Otherwise work statically and say so: a static review is a complete review.

## Start here

A new script copies a template from `templates/`, and reuses `lib/` (copied next to the script) when the template sources it: [which template](reference/templates-and-lib.md).

## Bash

[reference: Bash](reference/bash.md)

- Shell glues commands together. When the job needs data structures, parsing beyond `jq`, or real control flow, say so and offer another language before writing it.
- `#!/usr/bin/env bash`. The target is current bash and GNU userland on Linux: no POSIX `sh`, macOS, or old-bash workarounds ([shebang and locale](reference/bash.md#shebang-and-locale)).
- `set -euo pipefail` on every script, knowing where it does not fire (a function its caller tests, inside `$( )`, `local x=$(…)`, the producer of `< <(cmd)`) and where it fires unexpectedly (a function ending in `cond && action`, a bare `read` at EOF) ([gaps](reference/bash.md#gaps-in-errexit)).
- Quote every expansion: `"$var"`, `"${arr[@]}"`, `"$@"`. Never bare `$*`, and `"$*"` only to join on purpose.
- `local` on every variable inside a function. The program lives in `main`, called as the last line, `main "$@"`, so a truncated file fails to parse instead of running half; only `set`, sources, and constants sit above the functions. Names: `lower_snake_case` locals, `UPPER_SNAKE_CASE` globals and `readonly` constants, a `_` prefix on private helpers.
- A function that sets state or registers cleanup returns its result with `printf -v`, never by printing: `$( )` runs it in a subshell that discards the state ([why](reference/bash.md#functions-that-print-lose-state)).
- Capture a status in the `else` branch: after `fi`, `$?` is the `if` statement's own status ([why](reference/bash.md#status-after-fi)).
- Arithmetic on input only after `[[ $x =~ ^[0-9]+$ ]]`, read as `10#$x`; increment with `i=$(( i + 1 ))`, never a bare `(( i++ ))` ([why](reference/bash.md#arithmetic)).
- Under `pipefail`, a reader that stops early (`head`, `grep -q`) fails the pipeline with 141: read from `< <(cmd)` or capture first ([why](reference/bash.md#early-readers-under-pipefail)).
- `while IFS= read -r line`; NUL-separated (`find -print0`, `read -r -d ''`) for filenames, never `for f in $(ls)`. `printf '%s\n'`, never `echo`, never `printf "$var"`.
- `: >"$f"` truncates; `touch` does not ([why](reference/bash.md#touch-does-not-truncate)). Parameter expansion (`${path##*/}`) over a fork per loop iteration.
- Guard external commands with `command -v` before use; degrade or fail loudly, never silently. Set `PATH` explicitly in anything cron or systemd runs.

## Streams and exit

[reference: Streams and exit](reference/streams-and-exit.md)

- **stdout carries data only.** All messages, logs, progress, prompts, and errors go to stderr.
- Exit `0` on success, non-zero on failure: `sysexits.h` codes (`EX_USAGE`=64, `EX_DATAERR`=65, `EX_NOINPUT`=66, `EX_UNAVAILABLE`=69, `EX_CANTCREAT`=73, `EX_TEMPFAIL`=75, … in `lib/sysexits.sh`), or the script's existing documented `1`/`2` convention. One convention per program; distinct failures get distinct codes.
- Keep application exit codes at 125 or below — `bash(1)`: "the shell may use values above 125 specially."
- `--help` and `--version` are successful operations: print to stdout, exit `0`.
- A usage error (unknown option, missing value, missing operand, no arguments when some are required) prints the message, then `Try 'NAME --help' for more information.`, both to stderr, and exits 64 (2 under a 1/2 convention). Not the full usage.
- A loop that tolerates per-item failure still exits non-zero when any item failed ([why](reference/streams-and-exit.md#per-item-failure)).
- `trap 'exit 130' INT` and `trap 'exit 143' TERM` beside the `EXIT` trap (`cleanup_init` installs them): without the `INT` trap an interrupted script can carry on and exit 0 ([measured](reference/streams-and-exit.md#signals)).

## Interface

[reference: Interface](reference/interface.md)

- Every tool supports `-h`/`--help` **and** `--version` (GNU Coding Standards). `--help` gives a usage line, one line on what it does, examples, then every flag (short and long together), and the exit status when codes carry meaning ([shape](reference/interface.md#help-and-version)).
- Every flag has a long form; single letters only for common options. Check GNU's option table ([Sources](reference/sources.md)) before inventing a long name. `-v` is `--verbose` and `-V` is `--version` (this package's convention, not clig.dev's); `--quiet` also accepts `--silent`; `-n` is `--dry-run`, `-f` `--force`, `-o` `--output`, `-d` `--debug`, `-a` `--all`; `--no-input` never prompts.
- Three separate constants: `readonly PROGNAME='name'` and `readonly VERSION='x.y.z'` for `--version` (GNU: never compute the name from `argv[0]`); `readonly INVOKED_AS="${0##*/}"` for usage and errors (with `lib/`, that is `CLI_INVOKED_AS` from `lib/log.sh`).
- Parse with `while`/`case`/`shift` (`templates/minimal`) unless short-option grouping matters (`getopts` with `-:`, `templates/strict`). Either way, an option that takes a value rejects a missing one, and an unknown long option is a usage error, never ignored ([traps](reference/interface.md#argument-parsing)).
- Prefer flags to positional arguments. Operands are inputs; outputs go to `-o`/`--output`. Options precede operands.
- `--` ends option parsing. `-` means stdin/stdout in a single-file slot (`-o -`, one input file); in a mixed operand list, reject a bare `-` and document `./-` for a file of that name ([why](reference/security.md#hostile-operands)).
- Destructive actions confirm as their [severity](reference/interface.md#destructive-actions) requires, `--force` skips the confirmation, and a moderate or severe one supports `--dry-run`, through one `run()` wrapper or the wrapped tool's own dry run.
- Prompt only when `[[ -t 0 ]]`, honor `--no-input`, and give every prompt a flag equivalent, so the tool still runs from cron.
- Configuration precedence, highest first: flags, environment, project config, user config (`$XDG_CONFIG_HOME`, default `~/.config`), system config. No dotfiles scattered in `$HOME`.

## Security

[reference: Security](reference/security.md)

- **Never accept secrets via `argv`** (readable in `ps` and `/proc/PID/cmdline`, kept in shell history) **or environment variables** (inherited by every child, readable in `/proc/PID/environ`). Read them from a file (`--password-file`) or stdin; interactively with `read -r -s`.
- Never `eval`, `bash -c "$x"`, `ssh host "$x"`, or `source` a string built from input. Build commands as arrays, dispatch with `case`, and quote with `printf '%q'` when a remote command string is unavoidable.
- Temp files with `mktemp`, removed by a `trap` registered before anything can fail. Locks with `mkdir` (atomic), never a test-then-`touch`; a stale lock left by a crash is removed by hand, never broken by checking its PID, since PIDs are reused.
- A command that changes state converges when rerun, including after a crash at any point (a stale lock excepted, as above): compare the current state with the goal and apply only the difference. Write a file to a `mktemp` path in the same directory and `mv` it into place, so a crash never leaves it half-written.
- `--` before user-controlled operands, and normalize the operands `--` does not protect in the tools you call: a leading `-` for `find`, a bare `-` for `cat` ([why](reference/security.md#hostile-operands)).
- Validate all input before anything irreversible happens. Anchor every regex (`^…$`). `umask 077` before creating anything secret.

## Output

- Disable color when stdout/stderr is not a TTY, when `NO_COLOR` is set non-empty, when `TERM=dumb`, or on `--no-color` (`lib/color.sh`). Show an animation or spinner only when output is interactive.
- Machine-readable output whenever the output is records another program may parse: `--plain` (one record per line, tab-separated) or `--json`. Column alignment is never the only field separator (`lib/table.sh`).
- If you change state, say so on stderr; `-q`/`--quiet` silences it.
- An error says what failed and what to do: `backup: error: 'rsync' is required but not installed. Try: pacman -S rsync`.

## Files

- Final executables have **no** `.sh` extension and have the executable bit set. Only sourced libraries use `.sh`.

## Testing

[reference: Tests](reference/tests.md). What makes any test good is the `tdd` skill's; pinning an untested script before changing it is the `refactoring` skill's legacy loop.

- bats by default; ShellSpec when parameterized cases help. Point every test at a fixture in `$BATS_TEST_TMPDIR`, never at real data.
- Test the interface contract first: the Gate's three probes as assertions, a missing required operand as a usage error, `script -- -weird` taking `-weird` as an operand, `script "two words"` keeping one word. Then the data path, then edge cases: empty string, embedded newline, leading hyphen, a path with a space.
- Assert stdout and stderr separately: `run --separate-stderr` in bats, `The stdout`/`The stderr` in ShellSpec.
- `bats_require_minimum_version 1.5.0` atop a file that uses `run --separate-stderr`. ShellSpec needs a `.shellspec` holding `--shell bash` at the project root. Lint `*.bats` like any script; keep `*_spec.sh` out of `shellcheck` and `shfmt` ([why](reference/tests.md)).
- A destructive script takes an override for every root it touches (`--config-path`), so its tests aim it at the fixture, never at `$HOME`.
- Coverage means every flag exercised, every exit code produced, every error branch reached; an error branch no test can reach is a finding.

## Docs

[reference: Man pages and READMEs](reference/man-pages-and-readmes.md)

- `--help` first; a man page never replaces it. A man page is scdoc, started from `templates/manpage.scd`, in section 1, or 8 for a tool only root can usefully run, and it passes the [checks](reference/man-pages-and-readmes.md#verify-a-man-page).
- A README opens with what the tool is and an example, says what it does not do, and lists only the flags a reader needs to start, pointing at `--help` for the rest.
- Exit codes a caller branches on are documented in `--help` and the man page's `EXIT STATUS`, nowhere else.
- The [drift check](reference/man-pages-and-readmes.md#drift-check) keeps the flag lists of `--help` and the man page equal.

## Gate

A change is done when the Review below finds nothing at High or above, and these pass ([tool notes](reference/gate.md)):

```bash
# -P SCRIPTDIR resolves `source` paths from the script, not the cwd
shellcheck -x -P SCRIPTDIR -o require-double-brackets,avoid-nullary-conditions,deprecate-which script
shfmt -i 4 -ci -d script            # project has an .editorconfig: bare `shfmt -d` (-i or -ci disables it)
bats tests/                         # when the project has tests; or its own runner, e.g. shellspec
```

For a CLI, also run the probes on a script you wrote, or one that [Read before you run](#read-before-you-run) clears to execute:

```bash
./script --help >/dev/null    # exit 0, nothing on stderr
./script --version            # stdout, exit 0, constant name
./script --bogus 2>/dev/null  # exit 64 (2 under a 1/2 convention), nothing on stdout
```

A wrapper that forwards unknown flags to the command it wraps skips the `--bogus` probe.

## Review

For someone else's script, or your own diff before calling it done:

1. Run the static pass, which is always safe: `shellcheck -x -P SCRIPTDIR script`, `grep -qE '(--help|-h\))' script` (no hit: do not execute), and `grep -nE '\b(rm|mv|sed -i|dd|truncate|chmod|chown|mkfs)\b' script` to list every destructive line.
2. Walk every rule in each section the change touches. Each finding gets a severity, `file:line`, what breaks, and the fix ([example](reference/review.md)).

| Level | Meaning | Action |
|---|---|---|
| **Critical** | Data loss, secret exposure, or arbitrary code execution (an unquoted expansion on `rm`, `eval` on input, `sed -i` on a user's config with no backup or `--dry-run`, a script that acts on `--help`) | Block. Report before anything else. |
| **High** | The script is wrong: silent failures, wrong exit status, dead error handling | Fix before merge |
| **Medium** | A standards violation a user would notice: no `--help`, help on stdout after an error, color in a pipe | Fix |
| **Low** | Style, formatting, naming | Note |

Severity follows consequence, not ShellCheck's level. Say what you ran, and what you skipped and why.

When asked to fix as well: fix Critical and High, and ask before restructuring for Medium. Change only what the finding names; run `shfmt` as its own commit, not as a side effect of a fix. Re-run the tools after each fix. A script with no tests has an unverified fix: say so, or add one.

Done when every touched section has been walked and every finding is reported.
