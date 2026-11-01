# Bash Style

## Strict mode

```bash
set -euo pipefail
```

| Flag | Effect |
|---|---|
| `-e` | exit on an untested command failure |
| `-u` | error on expansion of an unset variable |
| `-o pipefail` | a pipeline's status is the last **non-zero** status, not the last status |

Without `pipefail`, `false | true` succeeds. Without `-u`, a typo'd `"$fiel"` silently expands to the empty string, and `rm -rf "$prefix/$fiel"` becomes `rm -rf "$prefix/"`.

### What `set -e` does not do

It does **not** fire when a command is:

- the condition of `if`, `while`, or `until`
- any part of an `&&` or `||` chain except the final command
- negated with `!`
- inside a function whose result is tested by the caller

In that last case the function body keeps running after the failure. End each must-succeed step in a function with `|| return` (`cd -- "$dir" || return`); ShellCheck stops reporting SC2164 once `set -e` is on.

A function whose last command is `cond && action` returns 1 when `cond` is false, and under `set -e` the caller dies. End it with `if … fi` or `return 0`.

Inside `$( )`, `set -e` is off: `dir=$(cd /nonexist; pwd)` succeeds with the wrong directory. On bash 4.4+, `shopt -s inherit_errexit` after `set -euo pipefail` turns it on there; macOS ships bash 3.2 ([portability.md](portability.md)).

Nor does it catch a failure hidden inside `local`:

```bash
local out=$(failing_command)    # $? is local's status. set -e never sees the failure
local out
out=$(failing_command)          # now it does
```

This is shellcheck **SC2155**.

## Quoting

Quote every expansion. The unquoted form performs word splitting and globbing:

```bash
"$var"        "${arr[@]}"        "$@"        "$(cmd)"
```

`"$@"` preserves each positional parameter as its own word. `"$*"` joins them into one. TLCL: `"$@"` "is by far the most useful for most situations because it preserves the integrity of each positional parameter."

Inside `[[ ]]` the right-hand side of `==` and `=~` is a pattern, so quoting changes meaning:

```bash
[[ $file == *.txt ]]      # glob match — do not quote the pattern
[[ $file == "$expected" ]] # literal compare — do quote
```

## `[[ ]]` over `[ ]`

`[[ ]]` is a bash keyword, not a command. It does no word splitting or glob expansion on its operands, so `[[ -n $var ]]` is safe without quotes and `[[ $a == $b ]]` never breaks on spaces. `[ ]` needs `[ -n "$var" ]`. The Gate's `require-double-brackets` check enforces it.

Use `(( ))` for arithmetic comparisons: `(( count > 3 ))`.

## Arithmetic and `set -e`

`(( i++ ))` at `i=0` kills the script; write `i=$(( i + 1 ))` ([anti-patterns.md](anti-patterns.md)).

## Functions

- `local` every variable. Bash has no block scope; an unlocalized variable is global.
- Name things `lower_snake_case`. Reserve `UPPER_SNAKE_CASE` for globals and constants, and `readonly` for constants.
- Prefix private helpers with `_`.
- Put the program in `main` and call it as the last line, `main "$@"`. Only `set`, sources and constants go above the functions. A truncated file then fails to parse instead of running half.
- Return data by assignment (`printf -v`), not by printing, when the caller also needs side effects — command substitution forks a subshell and loses them. See `anti-patterns.md`.

```bash
process() {
    local input=$1
    local result
    result=$(transform "$input") || return
    printf -v "$2" '%s' "$result"
}
```

## `printf` over `echo`

`echo` is not portable: behavior on `-n`, `-e`, and backslashes varies between bash, dash, and `/bin/echo`. `printf` is specified.

```bash
printf '%s\n' "$var"          # always literal
printf '%s\n' "$@"            # one line per argument
```

Never `printf "$var"` — the variable becomes the format string, and a `%` in the data is a bug or an exploit.

## Arrays

```bash
local -a args=()
args+=(--verbose)
args+=("$file")
cmd "${args[@]}"          # correct: each element one word
cmd ${args[@]}            # wrong: splits on whitespace
cmd "${args[*]}"          # wrong: one word
```

Under `set -u`, an empty array expands cleanly with `"${args[@]}"` on bash 4.4+. On older bash use `"${args[@]+"${args[@]}"}"`.

## Parameter expansion over external commands

```bash
"${path##*/}"     # basename
"${path%/*}"      # dirname
"${name%.txt}"    # strip suffix
"${var:-default}" # default if unset or empty
"${var:?message}" # error if unset or empty
"${var,,}"        # lowercase (bash 4+)
```

Each avoids a fork. `${0##*/}` is `$(basename "$0")` without the subprocess — and `--version` must not use either (see `help-usage.md`).

## Reading input

```bash
while IFS= read -r line; do
    printf '%s\n' "$line"
done < "$file"
```

`IFS=` stops leading/trailing whitespace being stripped. `-r` stops backslashes being interpreted. Both are needed; neither is the default.

`read` returns 1 at EOF, so under `set -e` a bare `read` exits without a word: give it `|| …`. Use `while IFS= read -r line || [[ -n $line ]]` when the last line may lack a newline.

For filenames, use NUL separation, because a newline is a legal filename character:

```bash
find . -type f -print0 | while IFS= read -r -d '' file; do
    process "$file"
done
```

## Process substitution over pipes when you need the parent's state

A pipeline runs its stages in subshells, so variables set inside are lost:

```bash
count=0
find . -type f | while IFS= read -r f; do count=$((count + 1)); done
printf '%s\n' "$count"        # 0 — the loop ran in a subshell

while IFS= read -r f; do count=$((count + 1)); done < <(find . -type f)
printf '%s\n' "$count"        # correct
```

`set -e` and `pipefail` never see the producer in `< <(cmd)` or `<<<"$(cmd)"`. When its failure matters, capture first (`out=$(cmd)`, which `set -e` checks) or `wait $!` after the loop.

## Formatting

`shfmt -i 4 -ci` is this package's style; the Gate in `SKILL.md` says when a project's `.editorconfig` takes over. `-d` checks, `-w` rewrites. Every script and library here passes both it and `shellcheck -x`.
