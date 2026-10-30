# Review

Produces a findings report ordered by consequence. §1–§4 are also part of the Gate in `SKILL.md`, for a script you wrote.

## 0. Before you run anything

**Read the script before you run it, including `--help`.** A script that does not parse its arguments ignores `--help` and runs, so the probe meant to discover a missing `--help` fires the payload.

Reviewing `jetbrains_reset_linux.sh` with `--help` deleted files on the reviewer's machine, because the script ignores `$@` entirely:

```bash
#!/usr/bin/env bash
set -e
config_path=~/.config/JetBrains
figlet "…"                       # no argument parsing anywhere
rm -rf $d/eval &>/dev/null       # runs no matter what you passed
sed -i 's/evlsprt//' $d/options/other.xml
rm -rf ~/.java/.userPrefs
```

The static pass is always safe:

```bash
shellcheck -x -P SCRIPTDIR script
shfmt -i 4 -ci -d script          # after shellcheck, so its line numbers stay valid
grep -qE '(--help|-h\))' script || echo 'DOES NOT HANDLE --help — do not execute'
grep -nE '\brm\b|\bmv\b|\bsed -i\b|\bdd\b|\btruncate\b|\bchmod\b|\bchown\b|\bmkfs\b' script
```

ShellCheck finds mechanical defects only; [shellcheck-guide.md](shellcheck-guide.md) lists what a clean run still misses.

The question is not "does it use `getopts`": many scripts loop `for arg in "$@"` and handle `--help` correctly. It is **"does `--help` reach a branch that exits before doing work."** Grep for the string, then read the branch.

Execute only when **all** of these hold:

- the script recognizes `--help`, and that branch provably exits before any work
- you have read every destructive line and know it is unreachable from `--help`
- and even then, prefer a container, a throwaway VM, or a copied fixture directory

If any fails, review statically and say so. A static review is a complete review.

When execution is safe, run the Gate's probes in `SKILL.md`: they catch more defects than reading does.

## Severity

Work top to bottom. Report any **Critical** finding before continuing to style.

| Level | Meaning | Action |
|---|---|---|
| **Critical** | Data loss, secret exposure, or arbitrary code execution | Block. Fix before anything else. |
| **High** | The script is wrong: silent failures, wrong exit status, dead error handling | Fix before merge |
| **Medium** | Standards violation a user would notice: no `--help`, help on stdout after an error, color in a pipe | Fix |
| **Low** | Style, formatting, naming | Note |

Severity is about consequence, not about what ShellCheck calls it. `SC2086` is `info` in ShellCheck; on `rm -rf $dir/eval` it is **Critical**, because an empty `$dir` makes that `rm -rf /eval`.

## 1. Critical — data loss, secrets, code execution

- [ ] **The script ignores its arguments and acts anyway.** `script --help` performs the action.
      No `getopts`, no `case "$1"`, no `while [[ $# ]]`. Any argument, including `--help`, runs it.
      Critical, not Medium: the user typed `--help` to find out what it does, and it did it.
- [ ] Unquoted expansion on a destructive command: `rm $x`, `mv $x`, `chmod $x`, `> $x`
- [ ] `sed -i` on a user's config with no backup and no `--dry-run`
- [ ] `eval` on anything derived from input
- [ ] `printf "$var"` — the data becomes the format string
- [ ] `bash -c "$var"`, `ssh host "$var"`, `sh -c "$var"`
- [ ] Secrets in `argv` (`--password "$x"`) — readable in `/proc/PID/cmdline` and `ps`
- [ ] Secrets in environment variables — readable in `/proc/PID/environ`, inherited by children
- [ ] A password read without `read -s`, so it echoes
- [ ] Temp files with predictable names (`/tmp/foo.$$`) instead of `mktemp`
- [ ] Lock via `[[ -e $f ]] || touch "$f"` — not atomic; use `mkdir`
- [ ] `cd "$x"` without `|| exit`, followed by anything destructive
- [ ] Missing `--` before user-controlled operands (a file named `-rf`)
- [ ] Leading-dash or bare `-` operand handed to a child that mishandles it (`find`, `cat`) without `./` normalization — [security.md](security.md)
- [ ] `for f in $(ls)` or any word-splitting over filenames
- [ ] Arithmetic (`(( ))`, `$(( ))`, `let`, `[[ -eq ]]`) on input not first matched against `^[0-9]+$` — `PATH[$(cmd)]` runs `cmd` ([security.md](security.md))

## 2. High — the script is wrong

- [ ] A loop that continues after per-item failure but never sets a non-zero exit — callers see success
- [ ] `if [ $? -eq 0 ]` after a command. Under `set -e` the failure branch is unreachable dead code.
- [ ] `if cmd; then …; fi` followed by `status=$?` — captures the `if`'s status, always 0
- [ ] `local x=$(cmd)` — masks the exit status (SC2155)
- [ ] `(( i++ ))` as a bare statement under `set -e` ([anti-patterns.md](anti-patterns.md))
- [ ] A function that prints its result *and* registers cleanup or sets state — `$( )` forks a subshell and discards it
- [ ] Missing `set -euo pipefail`, or `set -e` alone
- [ ] `"$*"` where `"$@"` was meant — arguments containing spaces merge
- [ ] `read` without `-r`, or without `IFS=` where leading/trailing whitespace matters, or a filename loop that is not NUL-separated (`-print0`, `read -d ''`)
- [ ] Pipeline whose loop body sets a variable the parent then reads — subshell
- [ ] Unknown long options silently ignored: `getopts` with `-:` and no `*)` branch inside the `-)` case
- [ ] Option that takes a value with no guard for a missing value
- [ ] No `trap 'exit 130' INT` — an interrupted script can carry on and exit 0 ([anti-patterns.md](anti-patterns.md))
- [ ] Unguarded external command (`figlet`, `jq`, `rsync`) — fails with a bare "command not found"
- [ ] Input not validated before an irreversible step
- [ ] Unanchored regex used as validation: `[[ $x =~ [0-9]+ ]]` matches `abc1def`
- [ ] `PATH` assumed, in a script that runs from cron

## 3. Medium — standards conformance

- [ ] `-h` and `--help` exist, print to **stdout**, exit `0`
- [ ] `--help` gives a usage line, a one-line description, examples first, and every flag ([help-usage.md](help-usage.md))
- [ ] `--version` exists, prints to stdout, exits `0`
- [ ] `--version` prints a **constant** name, not `$(basename "$0")` or `$0`
- [ ] Usage error, including no arguments when some are required: the message and the `--help` pointer (`SKILL.md`) on **stderr**, nothing on stdout, exit 64 (2 under a 1/2 convention)
- [ ] stdout carries data only; every message, warning, and progress line goes to stderr
- [ ] Exit codes follow `sysexits.h` or a documented 1/2 convention — not both
- [ ] No application exit code above 125
- [ ] Every flag has a long form; an invented long name is checked against [standards/gnu-option-table.md](standards/gnu-option-table.md)
- [ ] `-v` is `--verbose` and `-V` is `--version` (this package's convention, not clig.dev's)
- [ ] `--quiet` also accepts `--silent` (GNU)
- [ ] `--` terminates option parsing
- [ ] `-` means stdin/stdout where a file is accepted
- [ ] Operands are inputs; outputs specified with `-o`/`--output`
- [ ] Color suppressed when not a TTY, when `NO_COLOR` is set, when `TERM=dumb`, or on `--no-color`; no animation when not interactive
- [ ] Prompts guarded by `[[ -t 0 ]]`; `--no-input` honored; every prompt has a flag equivalent
- [ ] Destructive actions confirm and `--force` skips; `--dry-run` goes through one `run()` wrapper or the wrapped tool's own dry run; severe destruction makes the user type the name
- [ ] State changes are reported to the user
- [ ] Machine-readable output available where useful, with a real delimiter — not alignment
- [ ] A man page, if any, passes the checks in [docs.md](docs.md)

## 4. Low — style and hygiene

- [ ] `#!/usr/bin/env bash`, not `#!/bin/bash`
- [ ] Final executable has no `.sh` extension and its executable bit set; sourced libraries keep `.sh`
- [ ] `(( ))` for arithmetic comparison
- [ ] `printf` not `echo`
- [ ] Parameter expansion (`${x##*/}`) instead of forking `basename`
- [ ] `local` on every function variable
- [ ] Consistent naming: `lower_snake_case` locals, `UPPER_SNAKE_CASE` globals
- [ ] Passes `shfmt -i 4 -ci -d`

## 5. Performance

- [ ] No `cat file | grep` (use `grep … file`)
- [ ] No fork per loop iteration where parameter expansion would do
- [ ] `find -print0 | xargs -0` or `-exec … +` instead of `-exec … \;`
- [ ] `LC_ALL=C` when sorting or matching large inputs and locale is irrelevant

## Report format

Group by severity, highest first. For each: file, line, what breaks, the fix.

```
CRITICAL  jetbrains_reset_linux.sh:16
  rm -rf $d/eval — unquoted. If $d is empty this becomes `rm -rf /eval`.
  Fix: rm -rf -- "$d/eval"

HIGH      jetbrains_reset_linux.sh:17
  `if [ $? -eq 0 ]` after a command, under `set -e`.
  The script exits before the check; the else branch is unreachable.
  Fix: if rm -rf -- "$d/eval" 2>/dev/null; then …
```

Say what you ran, and what you skipped and why.

## Fixing

When asked to fix as well as review:

- Fix Critical and High. Ask before restructuring for Medium.
- Change only what the finding names. Run `shfmt` as its own commit, not as a side effect of a fix.
- Re-run the tools after each fix.
- If the script has no tests, the fix is unverified. Say so, or add one: [testing.md](testing.md).
