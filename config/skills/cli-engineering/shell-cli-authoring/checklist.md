# Authoring Checklist

Run through this before calling a script done. Every line is enforceable; most are enforced by `shellcheck`, `shfmt -i 4 -ci`, or a test.

## Mechanics

- [ ] `#!/usr/bin/env bash` (POSIX `sh` only if explicitly required)
- [ ] `set -euo pipefail`
- [ ] Every expansion quoted: `"$var"`, `"${arr[@]}"`, `"$@"`
- [ ] `"$@"` never `$*`
- [ ] `[[ ]]` not `[ ]`; `(( ))` for arithmetic comparison
- [ ] `local` on every variable inside a function
- [ ] `local x` and `x=$(cmd)` on separate lines (SC2155)
- [ ] `printf` not `echo`; never `printf "$var"`
- [ ] No `(( i++ ))` as a bare statement under `set -e`
- [ ] `IFS= read -r` when reading lines; `-d ''` with `find -print0` for filenames
- [ ] Passes `shellcheck -x`
- [ ] Passes `shfmt -i 4 -ci -d`

## Interface

- [ ] `-h` and `--help` → stdout, exit 0
- [ ] `--version` → stdout, exit 0, **constant** name (not `$0`)
- [ ] Usage error → usage on stderr, exit 64
- [ ] Every flag has a long form
- [ ] Long-option names checked against the GNU option table
- [ ] `-v` is verbose; `-V` is version
- [ ] `--quiet` also accepts `--silent`
- [ ] `--` ends option parsing
- [ ] `-` means stdin/stdout wherever a file is accepted
- [ ] Operands are inputs; outputs go to `-o`/`--output`
- [ ] Unknown long options are rejected, not silently ignored (the `*)` inside `-)`)
- [ ] Options that take a value fail loudly when the value is missing

## Streams

- [ ] stdout carries data only
- [ ] All messages, logs, progress, prompts, errors → stderr
- [ ] Verified: `cmd > /dev/null` still shows errors; `cmd 2>/dev/null` still shows data

## Exit codes

- [ ] 0 on success, non-zero on failure
- [ ] `sysexits.h` codes, or a documented 1/2 convention — not both
- [ ] No application code above 125
- [ ] `trap 'exit 130' INT` and `trap 'exit 143' TERM` installed, so an interrupted script reports failure

## Output

- [ ] Color disabled when: stdout/stderr is not a TTY, `NO_COLOR` set, `TERM=dumb`, or `--no-color`
- [ ] No animation when not interactive
- [ ] `-q`/`--quiet` suppresses non-essential output
- [ ] Machine-readable form available (`--plain` or `--json`) where useful
- [ ] Tables separated by a real delimiter, not by alignment alone
- [ ] State changes are reported

## Interactivity

- [ ] Prompts only when `[[ -t 0 ]]`
- [ ] `--no-input` disables prompting and fails with instructions
- [ ] Every prompt has a flag equivalent — the script runs unattended
- [ ] Passwords read with `read -s`, never echoed

## Destructive actions

- [ ] `--dry-run` supported, and routed through a single `run()` wrapper
- [ ] Moderate destruction confirms; `--force` skips
- [ ] Severe destruction requires typing the name
- [ ] A lock (via `mkdir`) prevents concurrent runs where it matters

## Security

- [ ] No secrets in `argv`
- [ ] No secrets in environment variables
- [ ] Secrets read from a file or stdin
- [ ] No `eval`; no `printf "$var"`; no `bash -c "$var"`
- [ ] Temp files via `mktemp`, cleaned by a `trap`
- [ ] Cleanup registered in the caller's shell, not inside `$( )`
- [ ] Locks via `mkdir`, never `[[ -e ]] || touch`
- [ ] `--` before user-controlled operands
- [ ] All input validated before anything irreversible
- [ ] Regexes anchored with `^…$`
- [ ] External commands guarded with `command -v`
- [ ] `PATH` set explicitly if the script runs from cron

## Files

- [ ] Final executable has **no** `.sh` extension
- [ ] Sourced libraries keep `.sh`
- [ ] Executable bit set

## Documentation

- [ ] `--help` shows usage, one-line description, examples first, all flags, exit status
- [ ] Examples lead with the common case
- [ ] Man page, if any, is in `man-pages(7)` section order (see `shell-cli-docs`)
