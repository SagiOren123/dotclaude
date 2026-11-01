# Security

## Secrets never travel through `argv` or the environment

**`argv` leaks.** Every process on the system can read another process's command line from `/proc/PID/cmdline`. It lands in shell history, in `ps` output, in process accounting, and in your terminal scrollback.

**Environment variables leak.** They are inherited by every child process, appear in `/proc/PID/environ`, get captured by crash reporters, and are printed by any `env` a script runs for debugging.

```bash
# WRONG
mytool --password "$SECRET"
export API_TOKEN=…

# RIGHT — a file
mytool --password-file ~/.config/mytool/token

# RIGHT — stdin
printf '%s' "$secret" | mytool --password-stdin
```

clig.dev forbids both independently: "Do not read secrets directly from flags" and "Do not read secrets from environment variables."

Reading a secret interactively must not echo it:

```bash
read -r -s -p 'Password: ' password
printf '\n' >&2
```

## Never `eval` untrusted input

```bash
eval "$user_input"        # arbitrary code execution, full stop
```

There is nearly always a better construct: an array for building commands, `${!var}` or a nameref for indirect variable access, `printf -v` for dynamic assignment, an associative array for a dispatch table.

```bash
# building a command
local -a cmd=(rsync --archive)
[[ $dry_run == 1 ]] && cmd+=(--dry-run)
"${cmd[@]}" -- "$src" "$dst"

# dispatch instead of eval "$action"
case "$action" in
    start) do_start ;;
    stop)  do_stop ;;
    *)     usage_error "unknown action: $action" ;;
esac
```

The same applies to anything that evaluates a string: `bash -c "$x"`, `source /dev/stdin <<< "$x"`, and `printf "$x"` — where a `%` or `\` in the data is executed as a format directive.

```bash
printf "$var"          # WRONG: var is the format string
printf '%s' "$var"     # RIGHT
```

## Temp files: `mktemp`, always

```bash
# WRONG — predictable name, TOCTOU race, symlink attack
tmp=/tmp/myscript.$$
echo data > "$tmp"

# RIGHT
tmp=$(mktemp) || die "$EX_CANTCREAT" 'cannot create temp file'
trap 'rm -f -- "$tmp"' EXIT
```

`$$` is predictable. An attacker pre-creates `/tmp/myscript.1234` as a symlink to a file you can write and your script clobbers it. `mktemp` creates the file atomically with mode 0600 and a random name.

Honor `TMPDIR`. Use `mktemp -d` for a directory. Register cleanup **before** anything can fail — see `lib/cleanup.sh`.

Remember that a function which prints its result runs in a subshell under `$( )`, so registration inside it is lost. Assign with `printf -v` instead.

## Locks: `mkdir`, not `-e` plus `touch`

```bash
# WRONG — not atomic, both processes pass the test
[[ -e $lock ]] || touch "$lock"

# RIGHT — mkdir is atomic on every POSIX filesystem
if mkdir "$lockdir" 2>/dev/null; then
    trap 'rmdir -- "$lockdir"' EXIT
else
    die "$EX_TEMPFAIL" 'another instance is running'
fi
```

Do not auto-break a stale lock by testing whether the recorded PID still exists. PIDs are reused, and you will eventually delete the lock of an innocent process.

## Filenames are hostile

A filename may contain spaces, newlines, and leading hyphens. It may not contain `/` or NUL — that is all you can rely on.

```bash
# WRONG on several axes
for f in $(ls); do rm $f; done

# RIGHT
find . -maxdepth 1 -type f -print0 | while IFS= read -r -d '' f; do
    rm -f -- "$f"
done
```

Use `--` before user-controlled operands so a file named `-rf` is not read as an option. Prefix relative paths with `./` when passing to a tool that lacks `--`.

## Your `--` does not fix the tools you call

A script that correctly implements Guideline 10 (`--` ends option parsing) can still hand a leading-dash or bare-`-` operand to a child that mishandles it. The two layers are independent; verify both.

**GNU `find` has no reliable `--`.** A path that starts with `-` is parsed as an expression, not a path:

```bash
# WRONG — find: unknown predicate '-dashdir'
find -- "$path" -type f

# RIGHT — make the path unambiguous
find_path=$path
[[ $find_path == -* ]] && find_path=./$find_path
find "$find_path" -type f
```

**`--` does not neutralize the operand `-`.** Many tools (`cat`, `tar`, `grep -f`, …) still treat the exact string `-` as stdin/stdout after option parsing is done:

```bash
# WRONG — cat -- - reads stdin, even when a file named - exists
cat -- "$f"

# RIGHT — only the exact string - needs normalizing for cat
[[ $f == - ]] && f=./-
cat -- "$f"
```

Narrower than the `find` fix: `cat` only special-cases bare `-`, not every `-`-prefixed name. Prefer rejecting a bare `-` positional when the slot is a mixed file/dir list; reserve `-` for a single well-defined FILE slot (`-o -`, or one input file) and document `./-` as the escape hatch for a literal file of that name.

## Validate before anything irreversible

clig.dev: "Validate user input" early; fail before bad things happen.

```bash
[[ -d $source ]]    || die "$EX_NOINPUT"  "not a directory: $source"
[[ $port =~ ^[0-9]+$ ]] || die "$EX_DATAERR" "port must be numeric: $port"
(( 10#$port > 0 && 10#$port < 65536 )) || die "$EX_DATAERR" "port out of range: $port"
```

Anchor every regex (`^…$`). `[[ $x =~ [0-9]+ ]]` matches `abc1def`.

Arithmetic (`(( ))`, `$(( ))`, `let`, and `[[ -eq/-lt/… ]]`) evaluates a variable's *contents*: `x='PATH[$(cmd)]'; (( x > 0 ))` runs `cmd`. Match `^[0-9]+$` before any arithmetic on input, then read it as `10#$x`, since a leading zero makes it octal ([anti-patterns.md](anti-patterns.md)).

## Guard external commands

```bash
command -v jq >/dev/null 2>&1 || die "$EX_UNAVAILABLE" 'jq is required'
```

Never assume `PATH`. Under cron it is nearly empty; set it explicitly. Never put `.` on `PATH`.

## Set restrictive permissions when you create secrets

```bash
umask 077                       # before creating anything sensitive
install -m 0600 /dev/null "$config"
```

`mktemp` already creates with 0600. `>` respects the current `umask`, which is usually 022 — world-readable.

## Quote to prevent injection into other languages

Passing shell data into `sh -c`, `ssh`, `awk`, or SQL re-parses it. Prefer argument arrays and parameterized interfaces. When you must build a remote command, `printf '%q'` quotes for re-input to bash:

```bash
ssh host "$(printf '%q ' rm -f -- "$file")"
```

Better: avoid constructing remote command strings at all.
