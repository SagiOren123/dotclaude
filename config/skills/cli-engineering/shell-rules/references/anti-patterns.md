# Anti-patterns

Every entry here is a bug that shellcheck does not catch and that reads as correct.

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

`retry 2 0 false` returns 0.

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

The trap is installed and the registration runs, yet nothing is deleted.

## `getopts` silently swallows unknown long options

```bash
# WRONG — `--bogus` is ignored and the script exits 0
while getopts ':hVo:-:' opt; do
    case "$opt" in
        -) case "$OPTARG" in
               help) usage; exit 0 ;;
               output=*) output="${OPTARG#*=}" ;;
           esac ;;
        \?) usage_error "unknown option: -$OPTARG" ;;
    esac
done
```

`getopts` reports long options through `OPTARG`, never through `\?`. The outer `\?` branch never fires for them, so without a `*)` default **inside** the `-)` case, every unrecognized long option vanishes without a trace.

```bash
# RIGHT
        -) case "$OPTARG" in
               help) usage; exit 0 ;;
               output=*) output="${OPTARG#*=}" ;;
               *) usage_error "unknown option: --$OPTARG" ;;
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

## Zero-padded input in arithmetic

```bash
# WRONG — 08 and 09 are invalid octal; 010 is 8
month=$(date +%m)
next=$(( month + 1 ))           # in August: "08: value too great for base", script dies

# RIGHT — check the digits, then force base 10
[[ $month =~ ^[0-9]+$ ]] || die "$EX_DATAERR" "bad month: $month"
next=$(( 10#$month + 1 ))
```

A leading zero makes a number octal: an error under `set -e`, or a silently wrong value. `10#` works only on a signless number, so match `^[0-9]+$` first ([security.md](security.md)).

## `pipefail` and a reader that stops early

```bash
set -o pipefail
first=$(list_items | head -n1)   # list_items still writing: SIGPIPE, status 141, script dies
if producer | grep -q needle; then …   # takes the else branch when grep exits first
```

A reader that stops early (`head`, `grep -q`, `awk '{…; exit}'`) kills the writer with SIGPIPE, and `pipefail` reports its 141. Read from `< <(cmd)`, or capture first: `out=$(cmd); grep -q needle <<<"$out"`.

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

`--help` is a successful operation: usage → stdout, exit 0. A usage *error* is a failure: the message and a `--help` pointer → stderr, non-zero exit ([help-usage.md](help-usage.md)). Sending an error to stdout corrupts `cmd > out.txt`.

```bash
# RIGHT
-h|--help) usage; exit 0 ;;
-*)        usage_error "unknown option: $1" ;;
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

## No `INT` trap — an interrupted script can exit 0

Cleanup is not the problem: bash runs the `EXIT` trap on `SIGINT`, `SIGTERM`, and `SIGHUP` (measured on 5.3.9). Only `SIGKILL` skips it, and nothing can catch that.

The exit status is. `bash(1)`, on a `SIGINT` that arrives while bash waits for a foreground command: "If the command does not terminate due to SIGINT, … bash does not treat SIGINT as a fatal signal, either. However, bash will run any trap set on SIGINT". Measured on bash 5.3.9, a script in `sleep 2`:

| Traps installed | `kill -INT` to the script only | Ctrl-C at a terminal |
|---|---|---|
| none | **runs on, exits 0** | 130 |
| `trap … EXIT` only | **runs on, exits 0** | 130 |
| `trap 'exit 130' INT` | 130 | 130 |

A terminal Ctrl-C signals the whole foreground process group. When the child dies of `SIGINT`, as `sleep` does, bash exits 130 either way. When the child catches it and exits on its own — rsync exits 20 — bash without an `INT` trap takes that as an ordinary exit status: `set -e` stops the script with 20, and after `||` or inside an `if` the script runs on. With the trap, both cases exit 130.

Anything that signals only the script's PID — `kill`, a supervisor, a test harness — gets a script that ignores the interrupt, finishes its work, and reports success, so `script && deploy` deploys. The `EXIT` trap cannot repair the status: it sees `$? == 0`, so a handler that returns `$?` passes the 0 on.

```bash
trap cleanup_run EXIT
trap 'exit 130' INT      # 128 + SIGINT(2)
trap 'exit 143' TERM     # 128 + SIGTERM(15)
```

The `INT` trap is there for the **exit status**; cleanup runs either way.

Related, all measured on bash 5.3.9:

- **The `INT` trap waits for the foreground child.** A script running `sleep 5` reacts after five seconds, trap or no trap. clig.dev asks you to "exit as soon as possible" on interrupt; a script that spends its life inside one long child cannot.
- `SIGTERM` yields 143 with or without a trap. The `TERM` trap is there for ordering: bash waits for the foreground child before it exits, so the lock and temp files outlive the child. Without the trap, bash exits at once, cleanup releases the lock, and the orphaned child works on.
- **A signal ignored when the shell started cannot be trapped**, so a background job's `INT` trap is dead code. Testing the trap anyway: [testing.md](testing.md).

## `"$*"` where you meant `"$@"`

`"$*"` joins all parameters into **one** word. `"$@"` preserves each as a separate word. TLCL: `"$@"` "is by far the most useful for most situations because it preserves the integrity of each positional parameter. To ensure safety, it should always be used, unless we have a compelling reason not to."

## Secrets in `argv` or the environment

```bash
mytool --password "$SECRET"      # visible in `ps`, in shell history
export API_TOKEN=…               # inherited by every child, readable in /proc
```

Read from a file or stdin: [security.md](security.md).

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
