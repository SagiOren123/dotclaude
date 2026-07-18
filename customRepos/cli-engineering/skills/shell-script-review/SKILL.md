---
name: shell-script-review
description: Review, audit, check, or fix an existing shell script. Produces a findings report covering ShellCheck results, correctness bugs that ShellCheck misses, security (secrets, eval, temp-file races, locks), CLI/clig.dev conformance (--help, --version, stdout vs stderr, exit codes), portability, and maintainability. Use when asked to review a bash script, audit a shell script, find bugs in a script, check a script against standards, or make an existing script conform.
---

# Shell Script Review

Produces a findings report, ordered by consequence. The rules are in `~/gitClones/dotclaude/customRepos/cli-engineering/CLAUDE.md`; the authority is in `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-reference/`; how to *write* a conforming script is in `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-authoring/`.

## NEVER execute an unreviewed script

**Read the script before you run it, including `--help`.**

`--help` is not a safe probe. A script that does not parse its arguments ignores `--help` and simply *runs*. The probe meant to discover "this script has no `--help`" is the thing that fires its payload.

This is not hypothetical. Reviewing `jetbrains_reset_linux.sh` with `--help` deleted files on the reviewer's machine, because the script ignores `$@` entirely:

```bash
#!/usr/bin/env bash
set -e
config_path=~/.config/JetBrains
figlet "…"                       # no argument parsing anywhere
rm -rf $d/eval &>/dev/null       # runs no matter what you passed
sed -i 's/evlsprt//' $d/options/other.xml
rm -rf ~/.java/.userPrefs
```

### The gate, before any execution

```bash
# 1. Static pass — always safe
shellcheck -x script
shfmt -i 4 -ci -d script          # after shellcheck, so line numbers stay valid

# 2. Does it recognize --help at all? If not, passing --help does NOT show help.
grep -qE '(--help|-h\))' script || echo 'DOES NOT HANDLE --help — do not execute'

# 3. What can it destroy?
grep -nE '\brm\b|\bmv\b|\bsed -i\b|\bdd\b|\btruncate\b|\bchmod\b|\bchown\b|\bmkfs\b' script
```

The question is not "does it parse arguments" — many scripts loop `for arg in "$@"` without `getopts`. The question is **"does `--help` reach a branch that exits before doing work."** Grep for the string; then read the branch.

Execute only when **all** of these hold:

- the script recognizes `--help`, and that branch provably exits before any work
- you have read every destructive line and know it is unreachable from `--help`
- and even then, prefer a container, a throwaway VM, or a copied fixture directory

If any check fails, review it **statically** and say so in the report. A static review is a complete review; an executed one that destroys the reviewer's machine is not.

Read the script top to bottom before running it, every time. Nothing else in this checklist can undo an `rm -rf`.

### When execution is safe

For a script that demonstrably parses arguments and exits early on `--help`:

```bash
./script --help;    echo "exit=$?"      # expect stdout, 0
./script --version; echo "exit=$?"      # expect stdout, 0, a constant name
./script --bogus;   echo "exit=$?"      # expect stderr, non-zero
./script --help >/dev/null              # expect nothing on stderr
./script --bogus 2>/dev/null            # expect nothing on stdout
```

Those five invocations catch more real defects than reading does — *once you have earned the right to run them*.

## Then read for what the tools cannot see

ShellCheck finds mechanical defects. It reports a clean file that:

- prints `--version` from `$(basename "$0")`
- silently ignores `--bogus` and exits 0
- passes a password in `argv`
- captures `status=$?` after `fi` and always sees 0
- exits `0` when the user hits Ctrl-C
- writes usage to stdout after a usage error

Each is valid bash. Each is a real bug. `references/shellcheck-guide.md` has the full table.

## Order of work

1. `references/review-checklist.md` §1 — **Critical**: data loss, secrets, code execution. Stop and report anything here before continuing.
2. §2 — **High**: silent failures, dead error handling, wrong exit status.
3. §3 — **Medium**: `--help`, `--version`, stream discipline, exit codes, color, prompts.
4. §4/§5 — **Low**: style, formatting, forks.

## Severity is about consequence

Not about what ShellCheck calls it.

`SC2086` is `info` in ShellCheck. On `rm -rf $dir/eval` it is **Critical**: an empty `$dir` makes that `rm -rf /eval`. Verified, not theorized.

## The three findings that recur

**`if [ $? -eq 0 ]` after a command.** Under `set -e` the script already exited if the command failed, so the failure branch is unreachable. It reads like error handling and is dead code. ShellCheck flags the shape as `SC2181` (style) without noticing the branch can never run.

**Unquoted expansion on a destructive command.** `rm -rf $d/eval`, `mv $x $y`, `> $out`. Word splitting plus an empty variable is how directories disappear.

**No `--help`, or `--help` on stderr, or `--version` computed from `$0`.** GNU mandates both options; both are successes and belong on stdout; `--version` must print a constant.

## References

| File | Covers |
|---|---|
| `references/review-checklist.md` | The checklist, by severity, with the report format |
| `references/shellcheck-guide.md` | Which SC codes matter, how to suppress correctly, what ShellCheck cannot see |
| `references/security.md` | Secrets, `eval`, temp-file races, locks, hostile filenames, validation |

`security.md` is duplicated from `shell-cli-authoring`. Skills do not import each other; keep the two copies in sync.

## Report format

Group by severity, highest first. File, line, what breaks, the fix.

```
CRITICAL  script:16
  rm -rf $d/eval — unquoted. If $d is empty this becomes `rm -rf /eval`.
  Fix: rm -rf -- "$d/eval"

HIGH      script:17
  `if [ $? -eq 0 ]` after a command, under `set -e`.
  The script exits before the check; the else branch is unreachable.
  Fix: if rm -rf -- "$d/eval" 2>/dev/null; then …
```

Say what you ran. If a check was skipped, say so.

## Fixing

When asked to fix as well as review:

- Fix Critical and High. Ask before restructuring for Medium.
- Change only what the finding names. Do not reformat the file as a side effect — run `shfmt` as its own commit.
- Re-run the tools after each fix.
- If the script has no tests, the fix is unverified. Say so, or add one — see `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-testing/`.
