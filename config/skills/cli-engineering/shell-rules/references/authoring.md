# Authoring a script

How to apply the rules in `SKILL.md` to a new script or CLI.

## Steps

1. **Copy a template** from `templates/` (table below) and edit it, rather than writing from scratch.
2. **Reuse `lib/`** for logging, color, prompts, cleanup, locks, retries, and tables. Copy it next to the script.
3. **Check [anti-patterns.md](anti-patterns.md).** Every entry passes shellcheck and reads as correct.
4. **Done** when it passes the Gate in `SKILL.md`.

## Templates

Executables, no `.sh` extension, shellcheck- and shfmt-clean. Those that source `lib/` find it next to themselves, or at `$CLI_LIB`.

| Template | Use when |
|---|---|
| `templates/minimal` | A small tool. No dependencies on `lib/`. Start here. |
| `templates/strict` | A real tool. Sources `lib/`, `getopts` with long options, `--dry-run`, `--force`, `--plain`. |
| `templates/interactive` | It may prompt. Every prompt has a flag equivalent, so it still runs from cron. |
| `templates/wrapper` | It wraps another command. Forwards unknown flags, `exec`s, preserves exit status. |
| `templates/installer` | It installs and uninstalls. XDG prefix, `--dry-run` through a `run()` wrapper, refuses `/usr` without root. |
| `templates/backup` | It destroys things. rsync's own `--dry-run`, confirmation before `--prune`, lock. |
| `templates/cron-systemd` | It runs unattended. Lock, explicit `PATH`, no prompts, stderr as the log. |

## `lib/`

Sourced libraries, so these keep `.sh`. Tested by `tests/lib.bats`.

| File | Provides |
|---|---|
| `lib/sysexits.sh` | `EX_USAGE`, `EX_UNAVAILABLE`, … from `/usr/include/sysexits.h` |
| `lib/color.sh` | `color_supported`, `color_init` — honors TTY, `NO_COLOR`, `TERM=dumb`, `--no-color` |
| `lib/log.sh` | `log_debug/info/warn/error`, `die`, `usage_error` — all to stderr |
| `lib/require.sh` | `have_command`, `require_command(s)`, `require_root`, `require_file` |
| `lib/prompt.sh` | `is_interactive`, `ask_yes_no`, `confirm_destructive`, `read_secret` |
| `lib/cleanup.sh` | `cleanup_init`, `make_tempdir`, `make_tempfile`, `acquire_lock`, `require_lock` |
| `lib/retry.sh` | `retry`, `download` (curl or wget, degrades gracefully) |
| `lib/table.sh` | `print_table` — aligned for a TTY, tab-separated otherwise |

Source order: `sysexits` → `color` → `log` → `require` → the rest.

`make_tempdir workdir` assigns instead of printing, and `retry` captures the status in an `else` branch. Both look wrong and are deliberate; [anti-patterns.md](anti-patterns.md) has the bug each one avoids.
