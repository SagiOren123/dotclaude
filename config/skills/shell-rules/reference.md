# shell-rules reference

The traps and worked cases behind each SKILL.md section.

## Read before you run

Reviewing `jetbrains_reset_linux.sh` with `--help` deleted files on the reviewer's machine, because the script ignores `$@` entirely:

```bash
#!/usr/bin/env bash
set -e
d=~/.config/JetBrains
figlet "…"                       # no argument parsing anywhere
rm -rf $d/eval &>/dev/null       # runs no matter what you passed
rm -rf ~/.java/.userPrefs
```

The question is not "does it use `getopts`": many scripts loop `for arg in "$@"` and handle `--help` correctly. It is "does every argument you pass reach a branch that exits before doing work". `--help` can exit cleanly while an unknown option falls through to the payload, so read the `--help`, `--version`, and unknown-option branches. When execution is safe, the Gate's probes catch more defects than reading does.

A read-only sandbox for the probes, where bubblewrap is installed: `bwrap --ro-bind / / --dev /dev --tmpfs /tmp --unshare-all --die-with-parent ./script --help`. The working directory is kept, every write outside `/tmp` fails with `Read-only file system`, and `--unshare-all` cuts the network.

## Templates and lib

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

`make_tempdir workdir` assigns instead of printing, and `retry` captures the status in an `else` branch. Both look wrong and are deliberate: [Functions that print lose state](#functions-that-print-lose-state), [Status after fi](#status-after-fi).

## Bash

### Gaps in errexit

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

### Status after fi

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

### Functions that print lose state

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

### Arithmetic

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

### Early readers under pipefail

```bash
set -o pipefail
first=$(list_items | head -n1)          # list_items still writing: SIGPIPE, status 141, script dies
if producer | grep -q needle; then …    # takes the else branch when grep exits first
```

A reader that stops early (`head`, `grep -q`, `awk '{…; exit}'`) kills the writer with SIGPIPE, and `pipefail` reports its 141. The capture-first form: `out=$(cmd); grep -q needle <<<"$out"`.

### touch does not truncate

```bash
touch -- "$outfile"             # WRONG: creates or updates mtime; keeps old content
cat -- "$infile" >>"$outfile"   # appends after stale data from a previous run
: >"$outfile"                   # RIGHT: truncate or create, no `truncate` binary needed
```

### Shebang and locale

- A Linux shebang passes one argument: `#!/usr/bin/env bash -e` runs `"bash -e"` and fails. Put `set` in the script (`env -S` would split it, but `set` keeps the script self-describing).
- `LC_ALL=C` when output order or `[a-z]` ranges must be stable; it also speeds up `sort` and `grep` on large input.

## Streams and exit

### Per-item failure

```bash
# WRONG: every failure is logged, then the script reports success
for dir in "$base"/*; do
    git -C "$dir" pull --ff-only || log_error "failed: $dir"
done

# RIGHT: accumulate, never reset, exit with it
failed=0
for dir in "$base"/*; do
    if ! git -C "$dir" pull --ff-only; then
        log_error "failed: $dir"
        failed=1
    fi
done
exit "$failed"
```

Cron, CI, and any caller checking `$?` cannot tell "all succeeded" from "some failed" without scraping stderr.

### Signals

Cleanup is not the problem: bash runs the `EXIT` trap on `SIGINT`, `SIGTERM`, and `SIGHUP` (measured on 5.3.9). Only `SIGKILL` skips it. The exit status is the problem. `bash(1)`, on a `SIGINT` that arrives while bash waits for a foreground command: "If the command does not terminate due to SIGINT, … bash does not treat SIGINT as a fatal signal, either." Measured on bash 5.3.9, a script in `sleep 2`:

| Traps installed | `kill -INT` to the script only | Ctrl-C at a terminal |
|---|---|---|
| none | **runs on, exits 0** | 130 |
| `trap … EXIT` only | **runs on, exits 0** | 130 |
| `trap 'exit 130' INT` | 130 | 130 |

A terminal Ctrl-C signals the whole foreground process group. When the child dies of `SIGINT`, as `sleep` does, bash exits 130 either way. When the child catches it and exits on its own (rsync exits 20), bash without an `INT` trap takes that as an ordinary status: `set -e` stops with 20, and after `||` or inside an `if` the script runs on. Anything that signals only the script's PID (`kill`, a supervisor, a test harness) gets a script that finishes its work and reports success, so `script && deploy` deploys. The `EXIT` trap cannot repair the status: it sees `$? == 0`.

- The `INT` trap waits for the foreground child: a script inside `sleep 5` reacts after five seconds. A script that spends its life inside one long child cannot exit promptly on interrupt.
- `SIGTERM` yields 143 with or without a trap. The `TERM` trap is there for ordering: with it, bash waits for the foreground child before cleanup releases the lock; without it, bash exits at once and the orphaned child works on.
- A signal ignored when the shell started cannot be trapped, and a background job started without job control (from a script, or bats) starts with `SIGINT` ignored, so its `INT` trap is dead code. Testing it anyway: [Tests](#tests).

## Interface

### Help and version

```bash
usage() {
    cat <<EOF
Usage: $INVOKED_AS [OPTION]... SOURCE DEST

Back up SOURCE into DEST.

Examples:
  $INVOKED_AS ~/docs /backup/docs
  $INVOKED_AS --dry-run ~/docs /backup/docs

Options:
  -n, --dry-run   show what would be transferred, change nothing
  -f, --force     do not prompt before destructive actions
  -h, --help      display this help and exit
  -V, --version   output version information and exit

Exit status:
  0    success
  64   usage error
  66   SOURCE does not exist
EOF
}
version() { printf '%s %s\n' "$PROGNAME" "$VERSION"; }
```

```
$ NAME --bogus
NAME: error: unknown option: --bogus
Try 'NAME --help' for more information.
```

That is the coreutils shape. Help on stdout and usage errors on stderr is what makes `cmd --help | less` work while `cmd --bogus > out.txt` still shows the user the problem.

- GNU on `--version`: the first line is machine-parseable, "the version number proper starts after the last space"; it ignores all other options and does not perform the program's normal function. A program in a package names it in parentheses: `emacsserver (GNU Emacs) 19.30`. Rename or symlink the script and `--version` still prints the canonical name; usage still shows what the user typed.
- Use a quoted heredoc (`<<'EOF'`) when the text holds a `$` that must not expand.
- Called with no arguments when some are required, clig.dev asks for concise help. This package prints the usage error instead, so every usage error has one shape.

### Argument parsing

POSIX makes an option a single character, and bash's `getopts` implements POSIX, so bare `getopts` cannot parse the `--help` and `--version` GNU requires.

| | `while`/`case`/`shift` | `getopts` with `-:` |
|---|---|---|
| Long options | trivial | bolted on |
| Short-option grouping (`-hV`) | **not supported** | supported |
| `--opt value` | trivial | needs `${!OPTIND}` |
| Template | `templates/minimal` | `templates/strict` |

`getopts` with `-:` still handles many long options (`templates/strict` parses eight). Both shapes below were verified against `-o x`, `--output=x`, `--output x`, `-hV`, `--`, `--bogus`, bare `-o`, and bare `--output`; `templates/strict` implements the `getopts` one.

- **`while`/`case`:** without the value guard, `cmd --output` at the end of the line assigns the empty string or dies under `set -u`. This shape rejects `-hV`.

  ```bash
  while [[ $# -gt 0 ]]; do
      case "$1" in
          -h | --help)    usage; exit 0 ;;
          -V | --version) version; exit 0 ;;
          -o | --output)
              [[ $# -ge 2 ]] || usage_error "option $1 requires an argument"
              output=$2
              shift 2
              ;;
          --output=*) output=${1#*=}; shift ;;
          --)         shift; break ;;
          -*)         usage_error "unknown option: $1" ;;
          *)          break ;;             # first operand: stop parsing
      esac
  done
  ```

- **`getopts`:** long options arrive through `OPTARG` under the `-)` case, never through `\?`. Without a `*)` branch **inside** `-)`, every unknown long option is silently ignored and the script exits 0:

  ```bash
  -) case "$OPTARG" in
         help)     usage; exit 0 ;;
         output=*) output=${OPTARG#*=} ;;
         output)   [[ $OPTIND -le $# ]] || usage_error 'option --output requires an argument'
                   output=${!OPTIND}; OPTIND=$((OPTIND + 1)) ;;
         *)        usage_error "unknown option: --$OPTARG" ;;
     esac ;;
  ```

- The leading `:` in the optstring (`':hVo:-:'`) switches `getopts` to silent errors, which gives you the `\?` and `:` cases; without it `getopts` prints its own message and there is no `:` case.
- `shift "$((OPTIND - 1))"` handles `--` for free: `getopts` consumes it. Reset `OPTIND=1` when parsing inside a function that may run twice.

### Destructive actions

| Severity | Example | Requirement |
|---|---|---|
| Mild | delete one file | confirmation optional |
| Moderate | delete a directory; delete a remote resource | confirm by default; `--force` skips |
| Severe | irreversible, or hard to reconstruct | make the user type the name (`confirm_destructive`) |

Route every filesystem-touching call through one wrapper, so no branch can forget it:

```bash
run() {
    if [[ $CLI_DRY_RUN == 1 ]]; then
        printf 'would run: %s\n' "$*" >&2
        return 0
    fi
    "$@"
}
```

When the wrapped tool has its own dry run (rsync), use it: it lists each transfer and deletion, where `run()` could only print the command.

## Security

### Hostile operands

A filename may hold spaces, newlines, and leading hyphens; only `/` and NUL are excluded. Your own `--` handling does not protect the children you call:

```bash
# GNU find has no reliable `--`: a path starting with - is parsed as an expression
find -- "$path" -type f                  # WRONG: find: unknown predicate '-dashdir'
[[ $path == -* ]] && path=./$path        # RIGHT
find "$path" -type f

# `--` does not neutralize the operand `-`: cat, tar, grep -f still read stdin
cat -- "$f"                              # WRONG when f is exactly -
[[ $f == - ]] && f=./-                   # RIGHT: only the bare - needs it for cat
cat -- "$f"
```

That is why SKILL.md gives `-` one slot only: in a mixed operand list a literal file named `-` and stdin cannot be told apart.

## Tests

- Without `bats_require_minimum_version 1.5.0`, a file that uses `run --separate-stderr` makes bats print `BW02` on every run. Without `--separate-stderr`, `$output` merges both streams and the stream contract cannot be tested.
- Resolve the script under test from `$BATS_TEST_DIRNAME`, never from the caller's cwd. A bare command in a test aborts it on failure (bats runs tests under `set -e`); use `run` to get `$status`.
- **Signals in bats.** `bash script & kill -INT $!` never fires the script's `INT` trap ([Signals](#signals)). Reset the `SIGINT` disposition before `exec`, keep the foreground child short (the trap waits for it), and assert the effect as well as the status (temp file gone, lock released). `SIGTERM` needs no reset.

  ```bash
  @test "an interrupted script exits 130" {
      perl -e '$SIG{INT} = "DEFAULT"; exec @ARGV' bash "$SCRIPT" &
      local pid=$! st=0
      sleep 0.2
      kill -INT "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || st=$?
      [ "$st" -eq 130 ]
  }
  ```

- **ShellSpec** without a `.shellspec` at the project root warns `Not a shellspec project directory` and runs specs under `/bin/sh` (dash on Debian and Ubuntu), so bashisms fail for reasons unrelated to the script. Wrap the script in a function so `When run` can call it: `greet() { "${SHELLSPEC_PROJECT_ROOT}/examples/greet" "$@"; }`. `The output` merges both streams.
- ShellSpec's DSL breaks the linters: ShellCheck reports SC2286 on a `''` line, and `shfmt` strips the indentation it relies on. Bats does not: ShellCheck parses `@test` blocks, and `shfmt` reads the bats dialect from the `.bats` extension (checked with ShellCheck 0.11 and shfmt 3.14), so the Gate's checks apply to tests too.
- Starting points: `templates/example.bats` and `templates/example_spec.sh` (the interface contract, green against `examples/greet`), `.shellspec` and `.shellcheckrc` (copy to the project root; the second sets `source-path` and the Gate's three `-o` checks, so a plain `shellcheck -x` matches the Gate), and `tests/lib.bats` (a real suite, including the `INT` and `TERM` tests). `tooling/` holds a sample pre-commit config; the shared `~/.claude/hooks/lint-edit` hook runs the checks on every shell file Claude Code edits. `tooling/setup.md` explains both.

## Man pages and READMEs

`--help` answers "what are the flags again", the README "should I use this, how do I install it", the man page "what exactly does `-n` do".

### scdoc

`scdoc < tool.1.scd > tool.1` (stdin to stdout, no options). `templates/manpage.scd` is a complete page with every section-1 section in `man-pages(7)` order; `examples/pull-all.1` is its compiled output. Two rules that bite (measured): **indentation must be tabs** (spaces give `Error at 6:1: Tabs are required for indentation`), and **the `name(section)` first line is mandatory**.

| Markup | Renders as |
|---|---|
| `# NAME` / `## Sub` | section (`.SH`) / subsection (`.SS`) |
| `*bold*` | literal text the user types: commands, flags |
| `_underline_` | placeholders the user replaces |
| TAB indent | indented paragraph under the preceding line |
| `++` at line end | line break |
| `; ` (semicolon, space) at line start | comment; a bare `;` is a hard error (`Expected space after ; to begin comment`) |

Escape a literal `*` or `_` with a backslash. pandoc (`pandoc -s -t man tool.1.md`) is the alternative only when the README and the man page must share one source; it needs a YAML header with `title` and `section`, and its roff is noisier.

### Sections

Section 1 order: NAME, SYNOPSIS, DESCRIPTION, OPTIONS, EXIT STATUS, ENVIRONMENT, FILES, NOTES, CAVEATS, BUGS, EXAMPLES, SEE ALSO. Hand-written pages often flip EXIT STATUS with ENVIRONMENT/FILES, and BUGS with EXAMPLES. No AUTHORS (`man-pages(7)` marks it discouraged) and no COMMANDS (not a section): subcommands go under DESCRIPTION as `##` subsections, or get their own page (`git-commit(1)`).

- **NAME** is one line, `name - one-line description`, all lowercase. `lexgrog` (what `mandb` runs) must parse it, or `whatis` and `apropos` cannot find the page. It accepts both `-` and `\-` (scdoc 1.11.5+ emits `\-`); write `\-` when hand-writing roff.
- **SYNOPSIS** uses POSIX notation: `[]` optional, `|` alternatives, `...` repeatable. Bold what is typed, underline what is replaced.
- **ENVIRONMENT** includes `NO_COLOR` if you honor it; **FILES** uses XDG paths; **EXAMPLES** leads with the most common invocation.
- **SEE ALSO** is comma-separated, ordered by section then name, with no trailing period.

### Verify a man page

```bash
scdoc < page.1.scd > page.1        # compiles?
groff -man -Tutf8 -ww -z page.1    # all warnings, no output: empty means clean
lexgrog ./page.1                   # NAME parses as mandb will parse it
man --local-file ./page.1          # renders?
```

Install with `install -Dm644 tool.1 "$PREFIX/share/man/man1/tool.1"`, then `mandb -q`. `~/.local/share/man` is found through `manpath` when `~/.local/bin` is on `PATH`.

### README

Show real output (a three-line transcript beats a paragraph), only install steps you have run on a clean machine, and the requirements: the commands behind `require_command`. A repository of loose scripts gets a table of script, purpose, and a real usage line, plus how to add one (shebang, `chmod +x`, no `.sh`).

### Drift check

```bash
# Every -x and --long token on a line, but not the hyphen inside a word like machine-readable.
flags() { grep -oE -- '(^|[^[:alnum:]-])--?[[:alpha:]][[:alnum:]-]*' | grep -oE -- '--?[[:alpha:]][[:alnum:]-]*' | LC_ALL=C sort -u; }
diff <(./tool --help | grep -E '^[[:space:]]+-' | flags) \
     <(grep -E '^\*-' tool.1.scd | flags)
```

It compares every flag on an option line, so `-q, --quiet, --silent` checks all three; any divergence is a real bug in one of the two. `LC_ALL=C` is required: under a normal locale `sort` ignores punctuation, so `-V` lands in a different place on each side.

## Gate

- `-x` follows `source`d files, and `-P SCRIPTDIR` resolves a `# shellcheck source=lib/log.sh` directive from the script's directory. Without `-x` the directive is ignored; without `-P`, linting from elsewhere gives SC1091 plus SC2034 for every constant the unread file would have used.
- The three `-o` checks enforce `[[ ]]` over `[ ]`, `-n`/`-z` over a bare `[[ $x ]]`, and `command -v` over `which`.
- Suppress at the narrowest scope with a reason after the code: `# shellcheck disable=SC2034  # these constants are this library's public surface`. A directive covers the next command, so above a function or an `if` block it covers the whole block: put it above the one line that needs it. At the top of the file, before any command, it covers the file. A suppressed SC2086 says why splitting is intended.
- Run `shfmt` after ShellCheck, so ShellCheck's line numbers in a review stay valid. Bare `shfmt -d` uses tabs unless an `.editorconfig` says otherwise.

## Review

SC2086 is `info` in ShellCheck, but `rm -rf $dir/eval` is Critical: an empty `$dir` makes it `rm -rf /eval`. Report by severity, highest first:

```
CRITICAL  jetbrains_reset_linux.sh:16
  rm -rf $d/eval — unquoted. If $d is empty this becomes `rm -rf /eval`.
  Fix: rm -rf -- "$d/eval"

HIGH      jetbrains_reset_linux.sh:17
  `if [ $? -eq 0 ]` after a command, under `set -e`.
  The script exits before the check; the else branch is unreachable.
  Fix: if rm -rf -- "$d/eval" 2>/dev/null; then …
```

## Sources

Read the local copy when a claim needs a standard's exact wording; each file names its source URL. The web-only standards are copied into `standards/` so they need no fetch; the rest are installed on this machine.

| Question | Local source |
|---|---|
| CLI behavior: output, errors, flags, prompts, signals, config | [standards/clig.md](standards/clig.md) (clig.dev, condensed) |
| `--help`, `--version`, long options, operands vs outputs | [standards/gnu.md](standards/gnu.md) (GNU Coding Standards §4.8) |
| A long-option name already in use | [standards/gnu-option-table.md](standards/gnu-option-table.md) (GNU's 352-entry table, verbatim) |
| Option and operand syntax, `--`, `-` | [standards/posix.md](standards/posix.md) (POSIX.1-2024 Utility Conventions, the 14 guidelines verbatim) |
| Exit code meanings | `/usr/include/sysexits.h`; shell-reported codes (2, 126, 127, 128+N) in `man bash`, EXIT STATUS |
| Man page sections, order, and NAME format | `man 7 man-pages`, `man 7 man` |
| A ShellCheck code | No local copy: the wiki, <https://www.shellcheck.net/wiki/SC2086> (any code) |
