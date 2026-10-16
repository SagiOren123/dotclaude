# ShellCheck Guide

ShellCheck is the first pass, not the review. It finds mechanical defects. It cannot tell you that `--version` prints `$0`, that secrets travel in `argv`, or that an unknown long option is silently ignored.

## Running it

```bash
shellcheck script                 # single file
shellcheck -x -P SCRIPTDIR script # follow `source`d files, resolved from the script's directory
shellcheck -s bash script         # force the dialect
shellcheck -s sh script           # flag bashisms
shellcheck -S warning script      # only warning and error
shellcheck -f gcc script          # machine-readable, for CI
```

Severities, highest first: `error`, `warning`, `info`, `style`. Default output shows all four.

## Suppressing, correctly

A blanket disable at the top of a file hides future bugs. Prefer the narrowest scope, and always state a reason.

```bash
# shellcheck disable=SC2034  # these constants are this library's public surface
```

Placed immediately above a single line, it applies to that line. At the top of the file, before any command, it applies to the whole file. Never suppress `SC2086` without a comment saying why splitting is intended.

Legitimate blanket cases are rare. `lib/sysexits.sh` and `lib/color.sh` disable SC2034 file-wide because a library of constants is *defined* here and *used* elsewhere, which ShellCheck cannot see.

## The codes that matter

### SC2086 — unquoted expansion

The single most important one. Word splitting and globbing on an unquoted `$var`.

```bash
rm -rf $dir/eval        # if dir is empty: rm -rf /eval
rm -rf "$dir"/eval
```

Severity is only `info`, which badly understates it. On an `rm`, a `mv`, or a `chmod`, this is a data-loss bug. Treat every SC2086 on a destructive command as **critical**.

### SC2181 — `if [ $? -eq 0 ]`

```bash
some_command
if [ $? -eq 0 ]; then …
```

Two problems. First, it is fragile: any command between — even `echo` — resets `$?`. Second, **under `set -e` the script has already exited** if the command failed, so the `else` branch is unreachable dead code that looks like error handling.

```bash
if some_command; then …
```

### SC2155 — `local x=$(cmd)` masks the exit status

```bash
local out=$(failing_command)   # $? is local's status (0)
local out
out=$(failing_command)         # now set -e sees the failure
```

`local`, `declare`, `export`, and `readonly` are commands with their own exit status.

### SC2164 — `cd` without a guard

```bash
cd "$dir"                      # if this fails, the next line runs in the wrong place
cd "$dir" || exit
```

A `cd` that silently fails followed by `rm -rf *` is how directories die.

### SC2046 — unquoted command substitution

```bash
rm $(find . -name '*.tmp')     # breaks on any filename with a space
find . -name '*.tmp' -exec rm -- {} +
```

### SC2016 — single quotes prevent expansion

```bash
echo 'value is $var'           # literal $var
```

Often intentional (awk programs, `sed` scripts). Suppress with a reason when it is.

### SC2015 — `A && B || C` is not if-then-else

```bash
[[ -f $f ]] && process "$f" || echo 'missing'
```

If `process` fails, `C` also runs. Use `if`.

### SC2034 — unused variable

Usually a typo, occasionally a library's public surface. Check which before suppressing.

### SC1091 — cannot follow `source`

Not a bug. Give ShellCheck the path:

```bash
# shellcheck source=lib/log.sh
. "$CLI_LIB/log.sh"
```

Then run with `-x`. Without `-x`, the directive is ignored. A relative `source=` path resolves from the current directory unless you add `-P SCRIPTDIR`, so linting from elsewhere gives SC1091 again, plus SC2034 for every constant the unread file would have used.

### SC2129 — repeated `>>` redirects

```bash
echo a >> f
echo b >> f
{ echo a; echo b; } >> f       # one open, one close
```

Style only.

## What ShellCheck cannot see

Every item below is a real defect that passes a clean ShellCheck run. This is the whole reason the review has a second pass.

| Defect | Why ShellCheck misses it |
|---|---|
| `--version` printing `$(basename "$0")` | valid bash |
| unknown long option silently ignored by `getopts` | valid `case` statement |
| `if cmd; then …; fi; status=$?` capturing 0 | valid; the `if` really does exit 0 |
| a function that prints its result, called with `$( )`, losing state | valid; subshells are legal |
| `(( i++ ))` killing the script under `set -e` when `i` is 0 | valid arithmetic |
| secrets passed in `argv` | valid arguments |
| `[[ -e $lock ]] \|\| touch "$lock"` — non-atomic lock | valid test |
| no `--help`, no `--version` | not a syntax matter |
| usage text printed to stdout on a usage error | valid redirection |
| color emitted when stdout is a pipe | valid `printf` |
| a prompt with no `[[ -t 0 ]]` guard, hanging under cron | valid `read` |
| no `INT` trap, so an interrupted script can exit 0 ([anti-patterns.md](anti-patterns.md)) | valid; traps are optional |

## `shfmt`

Formatting, not correctness.

```bash
shfmt -i 4 -ci -d script    # diff; non-zero exit if it would reformat
shfmt -i 4 -ci -w script    # rewrite in place
```

This package's style is `-i 4 -ci`. Bare `shfmt -d` uses tabs unless an `.editorconfig` says otherwise, so on this package's files it reports everything.

Run `shfmt` **after** ShellCheck. Reformatting first makes the ShellCheck line numbers in your review stale.
