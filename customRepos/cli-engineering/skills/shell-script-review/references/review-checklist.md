# Review Checklist

Work top to bottom. Stop and report at the first **Critical** finding rather than continuing to style.

## Severity

| Level | Meaning | Action |
|---|---|---|
| **Critical** | Data loss, secret exposure, or arbitrary code execution | Block. Fix before anything else. |
| **High** | The script is wrong: silent failures, wrong exit status, dead error handling | Fix before merge |
| **Medium** | Standards violation a user would notice: no `--help`, help on stdout after an error, color in a pipe | Fix |
| **Low** | Style, formatting, naming | Note |

Severity is about consequence, not about what ShellCheck calls it. `SC2086` is `info` in ShellCheck and **Critical** on an `rm`.

## 0. Before you run anything

**Do not execute an unreviewed script — not even with `--help`.**

A script that does not parse its arguments ignores `--help` and runs. The probe intended to detect a missing `--help` is what triggers the payload.

```bash
grep -qE '(--help|-h\))' script || echo 'DOES NOT HANDLE --help — do not execute'
grep -nE '\brm\b|\bmv\b|\bsed -i\b|\bdd\b|\btruncate\b|\bchmod\b|\bchown\b' script
```

Execute only if the script recognizes `--help`, that branch provably exits before doing work, and you have read every destructive line. Otherwise review statically and say so.

Note the test is *`--help` recognition*, not "uses `getopts`". Plenty of scripts loop `for arg in "$@"; do case "$arg" in` and handle `--help` correctly without `getopts`.

## 1. Critical — data loss and code execution

- [ ] **The script ignores its arguments and acts anyway.** `script --help` performs the action.
      No `getopts`, no `case "$1"`, no `while [[ $# ]]`. Any argument, including `--help`, runs it.
      This is Critical, not Medium: the user typed `--help` to find out what it does, and it did it.
- [ ] Unquoted expansion on a destructive command: `rm $x`, `mv $x`, `chmod $x`, `> $x`
      An empty `$dir` turns `rm -rf $dir/eval` into `rm -rf /eval`. Verified.
- [ ] `sed -i` on a user's config with no backup and no `--dry-run`
- [ ] `eval` on anything derived from input
- [ ] `printf "$var"` — the data becomes the format string
- [ ] `bash -c "$var"`, `ssh host "$var"`, `sh -c "$var"`
- [ ] Secrets in `argv` (`--password "$x"`) — readable in `/proc/PID/cmdline` and `ps`
- [ ] Secrets in environment variables — readable in `/proc/PID/environ`, inherited by children
- [ ] Temp files with predictable names (`/tmp/foo.$$`) instead of `mktemp`
- [ ] Lock via `[[ -e $f ]] || touch "$f"` — not atomic; use `mkdir`
- [ ] `cd "$x"` without `|| exit`, followed by anything destructive
- [ ] Missing `--` before user-controlled operands (a file named `-rf`)
- [ ] Leading-dash or bare `-` operand handed to a child that mishandles it (`find`, `cat`) without `./` normalization
- [ ] `for f in $(ls)` or any word-splitting over filenames

## 2. High — the script is wrong

- [ ] A loop that continues after per-item failure but never sets a non-zero exit — callers see success
- [ ] `if [ $? -eq 0 ]` after a command. Under `set -e` the failure branch is unreachable dead code.
- [ ] `if cmd; then …; fi` followed by `status=$?` — captures the `if`'s status, always 0
- [ ] `local x=$(cmd)` — masks the exit status (SC2155)
- [ ] `(( i++ ))` as a bare statement under `set -e` — exit status 1 when the value is 0
- [ ] A function that prints its result *and* registers cleanup or sets state — `$( )` forks a subshell and discards it
- [ ] Missing `set -euo pipefail`, or `set -e` alone
- [ ] Pipeline whose loop body sets a variable the parent then reads — subshell
- [ ] Unknown long options silently ignored: `getopts` with `-:` and no `*)` branch inside the `-)` case
- [ ] Option that takes a value with no guard for a missing value
- [ ] No `trap 'exit 130' INT` — an interrupted script exits `0`
- [ ] Unguarded external command (`figlet`, `jq`, `rsync`) — fails with a bare "command not found"
- [ ] Unanchored regex used as validation: `[[ $x =~ [0-9]+ ]]` matches `abc1def`
- [ ] `PATH` assumed, in a script that runs from cron

## 3. Medium — standards conformance

- [ ] `-h` and `--help` exist, print to **stdout**, exit `0`
- [ ] `--version` exists, prints to stdout, exits `0`
- [ ] `--version` prints a **constant** name, not `$(basename "$0")` or `$0`
- [ ] Usage error prints usage to **stderr** and exits non-zero (64)
- [ ] stdout carries data only; every message, warning, and progress line goes to stderr
- [ ] Exit codes follow `sysexits.h` or a documented 1/2 convention — not both
- [ ] No application exit code above 125
- [ ] Every flag has a long form
- [ ] `-v` is verbose, not version
- [ ] `--quiet` also accepts `--silent`
- [ ] `--` terminates option parsing
- [ ] `-` means stdin/stdout where a file is accepted
- [ ] Operands are inputs; outputs specified with `-o`/`--output`
- [ ] Color suppressed when not a TTY, when `NO_COLOR` is set, when `TERM=dumb`, or on `--no-color`
- [ ] Prompts guarded by `[[ -t 0 ]]`; `--no-input` honored; every prompt has a flag equivalent
- [ ] Destructive actions confirm; `--dry-run` and `--force` exist
- [ ] State changes are reported to the user
- [ ] Machine-readable output available where useful, with a real delimiter — not alignment

## 4. Low — style and hygiene

- [ ] `#!/usr/bin/env bash`, not `#!/bin/bash`
- [ ] Final executable has no `.sh` extension; sourced libraries keep it
- [ ] `[[ ]]` not `[ ]`; `(( ))` for arithmetic comparison
- [ ] `printf` not `echo`
- [ ] Parameter expansion (`${x##*/}`) instead of forking `basename`
- [ ] `local` on every function variable
- [ ] Consistent naming: `lower_snake_case` locals, `UPPER_SNAKE_CASE` globals
- [ ] Passes `shfmt -i 4 -ci -d`
- [ ] Executable bit set

## 5. Performance

- [ ] No `cat file | grep` (use `grep … file`)
- [ ] No fork per loop iteration where parameter expansion would do
- [ ] `find -print0 | xargs -0` or `-exec … +` instead of `-exec … \;`
- [ ] `LC_ALL=C` when sorting or matching large inputs and locale is irrelevant

## Report format

Report findings grouped by severity, highest first. For each: file, line, what breaks, and the fix.

```
CRITICAL  jetbrains_reset_linux.sh:16
  rm -rf $d/eval  — unquoted. If $d is empty this becomes `rm -rf /eval`.
  Fix: rm -rf -- "$d/eval"

HIGH      jetbrains_reset_linux.sh:17
  `if [ $? -eq 0 ]` after a command, under `set -e`.
  The script exits before the check; the else branch is unreachable.
  Fix: if rm -rf -- "$d/eval" 2>/dev/null; then …
```

State what you ran. A review that did not run `shellcheck -x` and did not execute `--help` is an opinion, not a review.
