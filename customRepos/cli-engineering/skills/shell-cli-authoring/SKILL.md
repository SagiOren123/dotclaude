---
name: shell-cli-authoring
description: Write a new shell script or CLI tool to a consistent standard — strict mode, quoted expansions, getopts or while/case argument parsing, mandatory -h/--help and --version, stdout-for-data/stderr-for-messages, sysexits exit codes, NO_COLOR and TTY handling, safe temp files and locks. Use when asked to write, create, build, or scaffold a shell script, a bash CLI, an installer, a wrapper, a backup script, or a cron/systemd job. Also use when adding flags, help text, or argument parsing to an existing script.
---

# Shell / CLI Authoring

Produces a complete, conforming script: strict mode, quoted, argument parsing with a long form for every flag, `-h`/`--help` and `--version`, data on stdout and messages on stderr, `sysexits.h` exit codes.

The rules are in `~/gitClones/dotclaude/customRepos/cli-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-reference/`. This skill is how to apply them.

## Start here

1. **Pick a template.** Copy it, do not write from scratch.
2. **Reuse `lib/`.** Do not reimplement logging, color, prompting, cleanup, or locking.
3. **Check `anti-patterns.md`** before finishing. Every entry is a bug that shellcheck misses and that reads as correct.
4. **Run `checklist.md`.**
5. **Verify:** `shellcheck -x`, `shfmt -i 4 -ci -d`, and run the thing.

## Templates

Executables, no `.sh` extension. All are shellcheck- and shfmt-clean, and all were run before being committed.

| Template | Use when |
|---|---|
| `templates/minimal` | A small tool. No dependencies on `lib/`. Start here. |
| `templates/strict` | A real tool. Sources `lib/`, `getopts` with long options, `--dry-run`, `--force`, `--plain`. |
| `templates/interactive` | It may prompt. Every prompt has a flag equivalent, so it still runs from cron. |
| `templates/wrapper` | It wraps another command. Forwards unknown flags, `exec`s, preserves exit status. |
| `templates/installer` | It installs and uninstalls. XDG prefix, `--dry-run`, refuses `/usr` without root. |
| `templates/backup` | It destroys things. `--dry-run`, confirmation, lock, `run()` wrapper. |
| `templates/cron-systemd` | It runs unattended. Lock, explicit `PATH`, no prompts, stderr as the log. |

## `lib/`

Sourced libraries, so these keep `.sh`. Tested by `tests/lib.bats` (19 tests).

| File | Provides |
|---|---|
| `lib/sysexits.sh` | `EX_USAGE`, `EX_UNAVAILABLE`, … from `/usr/include/sysexits.h` |
| `lib/color.sh` | `color_supported`, `color_init` — honors TTY, `NO_COLOR`, `TERM=dumb`, `--no-color` |
| `lib/log.sh` | `log_debug/info/warn/error`, `die` — all to stderr |
| `lib/require.sh` | `have_command`, `require_command(s)`, `require_root`, `require_file` |
| `lib/prompt.sh` | `is_interactive`, `ask_yes_no`, `confirm_destructive`, `read_secret` |
| `lib/cleanup.sh` | `cleanup_init`, `make_tempdir`, `make_tempfile`, `acquire_lock`, `require_lock` |
| `lib/retry.sh` | `retry`, `download` (curl or wget, degrades gracefully) |
| `lib/table.sh` | `print_table` — aligned for a TTY, tab-separated otherwise |

Source order matters: `sysexits` → `color` → `log` → the rest.

Two signatures that look wrong and are not:

- `make_tempdir workdir` assigns to a variable; it does **not** print. A function that prints its result must be called with `$( )`, which forks a subshell, and the cleanup registration would be lost with it.
- `retry` captures the command's status in an `else` branch. `if cmd; then …; fi; status=$?` captures the status of the `if`, which is always 0.

## References

| File | Covers |
|---|---|
| `references/cli-design.md` | Streams, exit codes, flags vs args, destructive actions, machine-readable output |
| `references/bash-style.md` | Strict mode and what `set -e` misses, quoting, arrays, `printf`, subshells |
| `references/arg-parsing.md` | The `getopts` vs `while`/`case` decision, and both parsers |
| `references/help-usage.md` | What `--help` and `--version` must do and print |
| `references/security.md` | Secrets, `eval`, temp-file races, locks, hostile filenames, validation |
| `references/portability.md` | bash vs POSIX `sh`, macOS bash 3.2, GNU vs BSD tools |

## The three rules most often broken

**`--version` must print a constant.** GNU: "don't compute it from `argv[0]`." Keep `PROGNAME` constant for `--version` and `INVOKED_AS="${0##*/}"` for usage and errors.

**Unknown long options must be rejected.** With `getopts`, long options arrive through `OPTARG`, never `\?`. Without a `*)` branch inside the `-)` case, `--bogus` is silently ignored and the script exits 0.

**Secrets never go in `argv` or the environment.** `/proc/PID/cmdline` and `/proc/PID/environ` are readable. Use a file or stdin. No exceptions.

## Verify

```bash
shellcheck -x script lib/*.sh
shfmt -i 4 -ci -d script lib/*.sh
bats tests/lib.bats

./script --help    # stdout, exit 0
./script --version # stdout, exit 0, constant name
./script --bogus   # stderr, exit 64
./script --help >/dev/null   # nothing on stderr
./script --bogus 2>/dev/null # nothing on stdout
```
