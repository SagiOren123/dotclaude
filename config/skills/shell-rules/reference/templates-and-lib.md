# Templates and lib

Templates are executables, shellcheck- and shfmt-clean. Those that source `lib/` find it next to themselves, or at `$CLI_LIB`.

| Template | Use when |
|---|---|
| `templates/minimal` | A small tool, no `lib/`. `while`/`case` parsing. Start here. |
| `templates/strict` | A real tool. Sources `lib/`; `getopts` with long options, `--dry-run`, `--force`, `--plain`. |
| `templates/interactive` | It may prompt. Every prompt has a flag equivalent. |
| `templates/wrapper` | It wraps another command. Forwards unknown flags, `exec`s, preserves exit status. |
| `templates/installer` | It installs and uninstalls. XDG prefix, `--dry-run` through `run()`, refuses `/usr` without root. |
| `templates/backup` | It destroys things. rsync's own `--dry-run`, confirmation before `--prune`, lock. |
| `templates/cron-systemd` | It runs unattended. Lock, explicit `PATH`, no prompts, stderr as the log. |

`lib/` files are sourced, so they keep `.sh`; `tests/lib.bats` tests them. Source order: `sysexits` → `color` → `log` → `require` → the rest.

| File | Provides |
|---|---|
| `lib/sysexits.sh` | `EX_USAGE`, `EX_UNAVAILABLE`, … from `/usr/include/sysexits.h` |
| `lib/color.sh` | `color_supported`, `color_init`: TTY, `NO_COLOR`, `TERM=dumb`, `--no-color` |
| `lib/log.sh` | `log_debug/info/warn/error`, `die`, `usage_error`, all to stderr |
| `lib/require.sh` | `have_command`, `require_command(s)`, `require_root`, `require_file` |
| `lib/prompt.sh` | `is_interactive`, `ask_yes_no`, `confirm_destructive`, `read_secret` |
| `lib/cleanup.sh` | `cleanup_init` (EXIT, INT, TERM traps), `make_tempdir`, `make_tempfile`, `acquire_lock`, `require_lock` |
| `lib/retry.sh` | `retry`, `download` (curl or wget, degrades gracefully) |
| `lib/table.sh` | `print_table`: aligned for a TTY, tab-separated otherwise |

`make_tempdir workdir` assigns instead of printing, and `retry` captures the status in an `else` branch. Both look wrong and are deliberate: [Functions that print lose state](bash.md#functions-that-print-lose-state), [Status after fi](bash.md#status-after-fi).
