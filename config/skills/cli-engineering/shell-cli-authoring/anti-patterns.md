# Anti-patterns

Every entry here is a bug that shellcheck does not catch and that reads as correct. Several were found by testing this skill's own `lib/`, not recalled from lore.

## `if cmd; then …; fi` then `status=$?`

```bash
# WRONG — status is always 0
if "$@"; then
    return 0
fi
status=$?
```

`$?` after `fi` is the exit status of **the `if` statement**, which is 0 whenever no `else` branch runs. A retry loop written this way reports every failure as a success.

```bash
# RIGHT
if "$@"; then
    return 0
else
    status=$?
fi
```

Found in `lib/retry.sh`. `retry 2 0 false` returned 0 until it was fixed. Caught by a test, not by review.

## A function that prints its result cannot register cleanup

```bash
# WRONG
make_tempdir() {
    dir=$(mktemp -d)
    cleanup_register "$dir"     # appends to an array…
    printf '%s\n' "$dir"
}
workdir=$(make_tempdir)         # …inside a SUBSHELL. The parent never sees it.
```

Command substitution forks. Anything the function registers, sets, or increments is lost when the subshell exits, so the `EXIT` trap finds an empty list and the temp directory survives.

```bash
# RIGHT — assign, don't print
make_tempdir() {
    local __var=$1 dir
    dir=$(mktemp -d)
    cleanup_register "$dir"
    printf -v "${__var?}" '%s' "$dir"
}
make_tempdir workdir
```

Found in `lib/cleanup.sh`. The trap was installed, the registration ran, and nothing was ever deleted.

## `getopts` silently swallows unknown long options

```bash
# WRONG — `--bogus` is ignored and the script exits 0
while getopts ':hVo:-:' opt; do
    case "$opt" in
        -) case "$OPTARG" in
               help) usage; exit 0 ;;
               output=*) output="${OPTARG#*=}" ;;
           esac ;;
        \?) die 64 "unknown option: -$OPTARG" ;;
    esac
done
```

`getopts` reports long options through `OPTARG`, never through `\?`. The outer `\?` branch never fires for them, so without a `*)` default **inside** the `-)` case, every unrecognized long option vanishes without a trace.

```bash
# RIGHT
        -) case "$OPTARG" in
               help) usage; exit 0 ;;
               output=*) output="${OPTARG#*=}" ;;
               *) die 64 "unknown option: --$OPTARG" ;;
           esac ;;
```

## `(( x++ ))` as a statement under `set -e`

```bash
set -e
delay=0
(( attempt++, delay *= 2 ))    # value is 0 -> exit status 1 -> script dies
```

An arithmetic *command* returns exit status 1 when its value is 0. With `set -e` that kills the script. The bug only appears for the values that make the expression zero, so it survives testing with `delay=1`.

```bash
# RIGHT
attempt=$(( attempt + 1 ))
delay=$(( delay * 2 ))
```

Same trap: `(( i++ ))` when `i` is 0, and `(( count = 0 ))`.

## `$(basename "$0")` for `--version`

GNU is explicit: "The program's name should be a constant string; **don't compute it from `argv[0]`.**"

```bash
readonly PROGNAME='pull-all'        # constant — for --version
readonly INVOKED_AS="${0##*/}"      # as typed — for usage and errors
```

Rename or symlink the script and `--version` must still print the canonical name. Usage and error messages should show what the user actually typed.

## `usage()` on stdout when the invocation was wrong

```bash
# WRONG
-*) usage; exit 64 ;;
```

`--help` is a successful operation: usage → stdout, exit 0. A usage *error* is a failure: usage → stderr, non-zero exit. Sending an error to stdout corrupts `cmd > out.txt`.

```bash
# RIGHT
-h|--help) usage; exit 0 ;;
-*)        usage >&2; die "$EX_USAGE" "unknown option: $1" ;;
```

## `[[ -e $lock ]] || touch "$lock"`

Not atomic. Two processes both pass the test, both create the file, both proceed.

```bash
# RIGHT — mkdir is atomic on every POSIX filesystem
if mkdir "$lockdir" 2>/dev/null; then
    trap 'rmdir "$lockdir"' EXIT
else
    die 75 'another instance is running'
fi
```

Do not "helpfully" break a stale lock by checking whether the recorded PID still exists. PIDs are reused; you will eventually kill an innocent process's lock.

## `trap … EXIT` alone — Ctrl-C makes the script exit 0

A widely repeated claim is that the `EXIT` trap does not run when the shell is killed by a signal. **On bash that is false** — measured on 5.3.9, `EXIT` runs on `SIGINT`, `SIGTERM`, and `SIGHUP`. Only `SIGKILL` bypasses it, and nothing can catch that. Your temp files *are* cleaned up.

The real bug is the exit status. Measured on bash 5.3.9, sending `SIGINT` to a script that is waiting on a foreground child:

| Traps installed | Exit status |
|---|---|
| none | **0 — the script reports success** |
| `trap … EXIT` only | **0** |
| `trap 'exit 130' INT` | 130 |

So `interrupted-script && deploy` proceeds to deploy. The `EXIT` trap also observes `$? == 0`, meaning a cleanup handler that propagates `$?` propagates a lie.

```bash
trap cleanup_run EXIT
trap 'exit 130' INT      # 128 + SIGINT(2)
trap 'exit 143' TERM     # 128 + SIGTERM(15)
```

Install these for the **exit status**, not because cleanup would otherwise be skipped.

Three related facts, all measured on bash 5.3.9:

- **bash defers `SIGINT` until the foreground child completes.** A script running `sleep 5` does not react for five seconds, trap or no trap. clig.dev asks you to "exit as soon as possible" on interrupt; if your script spends its life inside one long child process, that is not free.
- `SIGTERM` with no trap already yields 143. It is `SIGINT` that silently reports success.
- **A signal that was ignored when the shell started cannot be trapped or reset.** Background jobs launched from a non-interactive shell inherit `SIGINT` as `SIG_IGN`, so `trap 'exit 130' INT` in such a script is dead code and it exits 0 regardless. This is why the `INT` trap cannot be tested from a background job — `tests/lib.bats` asserts the `SIGTERM` path instead and says why.

```bash
# the trap never fires: the parent ignored SIGINT before exec
bash -c 'trap "" INT; bash -c "trap \"exit 130\" INT; sleep 1" & kill -INT $!; wait $!'
```

## `"$*"` where you meant `"$@"`

`"$*"` joins all parameters into **one** word. `"$@"` preserves each as a separate word. TLCL: `"$@"` "is by far the most useful for most situations because it preserves the integrity of each positional parameter. To ensure safety, it should always be used, unless we have a compelling reason not to."

## `local x=$(cmd)` hides the exit status

```bash
local out=$(failing_command)    # $? is local's status (0), not the command's
```

`local`, `declare`, `export`, and `readonly` are commands with their own exit status. Under `set -e` the failure is swallowed.

```bash
local out
out=$(failing_command)          # now $? is the command's, and set -e sees it
```

This is shellcheck SC2155 — one of the few in this list it *does* catch.

## Secrets in `argv` or the environment

```bash
mytool --password "$SECRET"      # visible in `ps`, in shell history
export API_TOKEN=…               # inherited by every child, readable in /proc
```

Read from a file or stdin. There is no exception to this rule.

## Color without checking the destination

Color codes written to a pipe or a file become literal `\033[31m` garbage. Check all four conditions: not a TTY, `NO_COLOR` set non-empty, `TERM=dumb`, `--no-color`. See `lib/color.sh`.

## Prompting without checking for a TTY

A prompt in a script run from cron hangs forever, or reads garbage from a redirected stdin. Guard with `[[ -t 0 ]]`, honor `--no-input`, and always provide a flag that supplies the value instead.

## A loop that tolerates per-item failure but exits 0

```bash
# WRONG — every failure is logged, then the script reports success
for dir in "$base"/*; do
    git -C "$dir" pull --ff-only || log_error "failed: $dir"
done
# falls off the end → exit 0
```

Cron, CI, and any caller checking `$?` cannot tell "all succeeded" from "some failed" without scraping stderr. Printing a message is not reporting failure.

```bash
# RIGHT — accumulate, never reset, exit with it
failed=0
for dir in "$base"/*; do
    if ! git -C "$dir" pull --ff-only; then
        log_error "failed: $dir"
        failed=1
    fi
done
exit "$failed"
```

## `touch` does not truncate

```bash
# WRONG — updates mtime or creates; leaves existing content alone
touch -- "$outfile"
cat -- "$infile" >>"$outfile"   # appends after stale data from a previous run
```

`touch` is not "make this file empty." Opening for write truncates; attach the redirection to the no-op builtin:

```bash
# RIGHT — portable truncate-or-create
: >"$outfile"
```

Equivalent to `truncate -s 0`, without depending on the `truncate` binary.
