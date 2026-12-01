# Bash

## Gaps in errexit

`set -e` does not fire when a command is the condition of `if`/`while`/`until`, any part of an `&&`/`||` chain except the last, negated with `!`, or inside a function whose result the caller tests. In that last case the body runs on after the failure: end each must-succeed step with `|| return` (`cd -- "$dir" || return`). ShellCheck stops reporting SC2164 once `set -e` is on, so it will not remind you.

A function whose last command is `cond && action` returns 1 when `cond` is false, and under `set -e` the caller dies. End it with `if … fi` or `return 0`.

Inside `$( )`, `set -e` is off: `dir=$(cd /nonexist; pwd)` succeeds with the wrong directory. On bash 4.4+, `shopt -s inherit_errexit` after `set -euo pipefail` turns it on there.

```bash
local out=$(failing_command)    # $? is local's status; set -e never sees the failure (SC2155)
local out
out=$(failing_command)          # now it does
```

`set -e` and `pipefail` never see the producer in `< <(cmd)` or `<<<"$(cmd)"`. When its failure matters, capture first (`out=$(cmd)`, which `set -e` checks) or `wait $!` after the loop.

`read` returns 1 at EOF, so under `set -e` a bare `read` exits without a word: give it `|| …`. Use `while IFS= read -r line || [[ -n $line ]]` when the last line may lack a newline.

## Status after fi

```bash
# WRONG: status is always 0
if "$@"; then
    return 0
fi
status=$?

# RIGHT
if "$@"; then
    return 0
else
    status=$?
fi
```

`$?` after `fi` is the exit status of the `if` statement, which is 0 whenever no branch ran. A retry loop written the wrong way reports every failure as success: `retry 2 0 false` returns 0.

`if [ $? -eq 0 ]` after a command (SC2181) has the same smell under `set -e`: the script has already exited on failure, so the `else` branch is dead code that looks like error handling. Write `if cmd; then`.

## Functions that print lose state

```bash
# WRONG
make_tempdir() {
    dir=$(mktemp -d)
    cleanup_register "$dir"     # appends to an array…
    printf '%s\n' "$dir"
}
workdir=$(make_tempdir)         # …inside a subshell; the parent never sees it

# RIGHT: assign, don't print
make_tempdir() {
    local __var=$1 dir
    dir=$(mktemp -d)
    cleanup_register "$dir"
    printf -v "${__var?}" '%s' "$dir"
}
make_tempdir workdir
```

Command substitution forks. Whatever the function registers, sets, or increments is lost when the subshell exits, so the `EXIT` trap finds an empty list and the temp directory survives. The same holds for a pipeline: `find … | while read -r f; do count=$((count + 1)); done` leaves `count` unchanged; feed the loop from `< <(find …)`.

## Arithmetic

An arithmetic command returns status 1 when its value is 0, and `set -e` then kills the script. The bug appears only for the values that make the expression zero, so it survives testing:

```bash
set -e
delay=0
(( attempt++, delay *= 2 ))    # value 0 -> status 1 -> script dies
attempt=$(( attempt + 1 ))     # RIGHT
```

Same trap: `(( i++ ))` when `i` is 0, and `(( count = 0 ))`.

A leading zero makes a number octal: `month=$(date +%m); next=$(( month + 1 ))` dies in August ("08: value too great for base"), and `010` is silently 8. `10#$month` forces base 10, but only on a signless number, so match `^[0-9]+$` first.

Arithmetic (`(( ))`, `$(( ))`, `let`, and `[[ -eq/-lt/… ]]`) evaluates a variable's contents as an expression: `x='PATH[$(cmd)]'; (( x > 0 ))` runs `cmd`. That is the second reason to match the digits before any arithmetic on input.

## Early readers under pipefail

```bash
set -o pipefail
first=$(list_items | head -n1)          # list_items still writing: SIGPIPE, status 141, script dies
if producer | grep -q needle; then …    # takes the else branch when grep exits first
```

A reader that stops early (`head`, `grep -q`, `awk '{…; exit}'`) kills the writer with SIGPIPE, and `pipefail` reports its 141. The capture-first form: `out=$(cmd); grep -q needle <<<"$out"`.

## touch does not truncate

```bash
touch -- "$outfile"             # WRONG: creates or updates mtime; keeps old content
cat -- "$infile" >>"$outfile"   # appends after stale data from a previous run
: >"$outfile"                   # RIGHT: truncate or create, no `truncate` binary needed
```

## Shebang and locale

- A Linux shebang passes one argument: `#!/usr/bin/env bash -e` runs `"bash -e"` and fails. Put `set` in the script (`env -S` would split it, but `set` keeps the script self-describing).
- `LC_ALL=C` when output order or `[a-z]` ranges must be stable; it also speeds up `sort` and `grep` on large input.
