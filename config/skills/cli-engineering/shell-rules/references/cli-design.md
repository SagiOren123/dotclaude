# CLI Design

Behavior, not syntax. The condensed clig.dev text is in [standards/clig.md](standards/clig.md).

## The stream contract

**stdout is data. stderr is everything else.**

That single rule is what makes `cmd > out.txt` show you errors while capturing results, `cmd | jq` work, and `cmd 2>/dev/null` silence the chatter without losing the output.

| Goes to stdout | Goes to stderr |
|---|---|
| the thing the user asked for | progress, status, warnings, errors |
| machine-readable output (`--json`, `--plain`) | prompts (bash's `read -p` already does this) |
| `--help` and `--version` (success) | usage errors, with their `--help` pointer |

If you cannot decide, ask: *would a user piping this into another program want it?*

## Exit codes

`0` on success. Non-zero on failure. Map distinct failures to distinct codes so a caller can branch.

Use the `sysexits.h` taxonomy (`lib/sysexits.sh`), or a documented `1`/`2` convention — consistently, not both. Never use a code above 125: `bash(1)` says "the shell may use values above 125 specially," and `128+N` is signal territory.

`--help` and `--version` exit `0`. They succeeded.

## Flags over positional arguments

clig.dev: "Prefer flags to args." A flag is self-describing and can be added without breaking anyone. A third positional argument is a guessing game.

Multiple positionals are fine for the one case they read naturally: acting on many files.

Operands are inputs. Outputs go to `-o`/`--output`. GNU is explicit about this, and it is why `cp`'s "last argument is the destination" rule confuses everyone who has ever typed `cp *.txt backup/` with an empty glob.

## Every flag has a long form

Single-letter flags are a tiny shared namespace. Spend them only on options the user types often. Everything else gets a long name, checked against the canonical GNU names in [standards/gnu-option-table.md](standards/gnu-option-table.md).

## Defaults, and the escape hatch

"Make the default the right thing for most users." Then make every default overridable, and make every prompt skippable:

- prompting? provide a flag that supplies the answer, and `--no-input`
- destructive? provide `--dry-run` and `--force`
- colorful? honor `NO_COLOR`, `TERM=dumb`, `--no-color`, and a non-TTY stdout

A script that *requires* interaction cannot run from cron. That is a design bug, not a limitation.

## Destructive actions

| Severity | Example | Requirement |
|---|---|---|
| Mild | delete one file | confirmation optional |
| Moderate | delete a directory; delete a remote resource | confirm by default; `--force` skips |
| Severe | irreversible, or hard to reconstruct | make the user type the name (`confirm_destructive`) |

Always support `--dry-run` for anything in the bottom two rows. Route every filesystem-touching call through a `run()` wrapper so `--dry-run` cannot be forgotten in one branch:

```bash
run() {
    if [[ $CLI_DRY_RUN == 1 ]]; then
        printf 'would run: %s\n' "$*" >&2
        return 0
    fi
    "$@"
}
```

## Say what you did

clig.dev: "If you change state, tell the user." A silent `rm -rf` is hostile. A one-line summary on stderr costs nothing and prevents the "did it work?" re-run that does the damage twice.

Equally: "Display output on success, but keep it brief." Provide `-q`/`--quiet`.

## Errors are for humans

Catch the failure, rewrite it, and say what to do about it:

```bash
# unhelpful
rsync: command not found

# helpful
backup: error: 'rsync' is required but not installed. Try: pacman -S rsync
```

Put the important information last, where the eye lands. Group repeated errors rather than printing a thousand lines. Write tracebacks to a file, not the terminal.

If the user made a typo and you can guess what they meant, say so.

## Machine-readable output

"Have machine-readable output where it does not impact usability."

- `--plain` — one record per line, fields separated by a stable delimiter (a tab), so `cut -f2` and `awk -F'\t'` work.
- `--json` — for `jq`.

Alignment is for humans. Never let column alignment be the only thing separating fields; the first value containing a space breaks every downstream parser. `lib/table.sh` aligns for a TTY and passes raw tab-separated records through otherwise — including when stdout is a pipe, without the user asking.

## Configuration precedence

Highest wins:

1. flags
2. environment variables
3. project configuration
4. user configuration (`$XDG_CONFIG_HOME`, defaulting to `~/.config`)
5. system configuration

Follow the XDG Base Directory Specification. Do not scatter dotfiles in `$HOME`.

## Responsiveness

"Responsive is more important than fast." Print something within 100 ms. Show progress for anything long. Show a spinner only when the output is a TTY — a spinner in a CI log is thousands of lines of noise.

Make things time out, with sane, configurable defaults. Make operations recoverable: re-running after a transient failure should work, which means the operation must be idempotent. `lib/retry.sh` retries; it cannot make a `POST` safe to repeat.

## Signals

Exit promptly on interrupt. Say something immediately, then clean up — with a timeout, so a hung cleanup is not the user's problem. If the user interrupts *during* a long cleanup, skip it.

Install `trap 'exit 130' INT` (`cleanup_init` in `lib/cleanup.sh` does) so an interrupted script reports failure; without it the script can carry on and exit `0`: [anti-patterns.md](anti-patterns.md).
