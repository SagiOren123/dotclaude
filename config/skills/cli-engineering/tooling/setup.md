# Tooling Setup

Correctness should not depend on model recall. These tools check mechanically what the `shell-rules` skill describes in prose.

| Tool | Role | Used by |
|---|---|---|
| `shellcheck` | static analysis | the Gate, review, the hook |
| `shfmt` | formatting | the Gate, review, the hook |
| `bats` | test execution | the Gate, `references/testing.md` |
| `shellspec` | test execution (alternative) | `references/testing.md` |
| `scdoc` | man page generation | `references/docs.md` |
| `pandoc` | man page generation (alternative) | `references/docs.md` |
| `jq` | reads hook input JSON | the hook |
| `lexgrog` | validates a man page's NAME line | `references/docs.md` |

## Install

**Arch:**

```bash
sudo pacman -S shellcheck shfmt bats scdoc pandoc jq man-db man-pages
paru -S shellspec        # AUR
```

`lexgrog` ships with `man-db`. `man 7 man-pages` needs `man-pages`.

**Debian / Ubuntu:**

```bash
sudo apt-get install -y shellcheck bats scdoc pandoc jq man-db manpages
# shfmt is not packaged; fetch the binary:
curl -fsSL -o ~/.local/bin/shfmt \
  https://github.com/mvdan/sh/releases/download/v3.13.1/shfmt_v3.13.1_linux_amd64
chmod +x ~/.local/bin/shfmt
```

**macOS:**

```bash
brew install shellcheck shfmt bats-core scdoc pandoc jq
```

Note macOS ships bash 3.2. `brew install bash` if you want 4.4+ features. See `references/portability.md` in the `shell-rules` skill.

## Verify

```bash
for t in shellcheck shfmt bats shellspec scdoc pandoc jq lexgrog; do
    printf '%-12s %s\n' "$t" "$(command -v "$t" || echo MISSING)"
done
man 7 man-pages >/dev/null 2>&1 && echo 'man-pages(7) present' || echo 'man-pages(7) MISSING'
```

## The formatter flags are not optional

This package pins **`shfmt -i 4 -ci`**.

Bare `shfmt -d` defaults to tabs and reports every file in this repository as unformatted. Every command and hook here passes `-i 4 -ci`. If you change the flags, change them everywhere or the checks disagree with each other.

```bash
shfmt -i 4 -ci -d file      # diff; non-zero exit if it would reformat
shfmt -i 4 -ci -w file      # rewrite in place
```

## Two things that make a clean tree look dirty

**`shellcheck -x` resolves `source=` paths from the current directory.** A template that does `. "$CLI_LIB/log.sh"` yields eight `SC1091` "not following" findings when linted from the repo root — and then reports every constant those files define as `SC2034` unused. Give it the script's directory with `-P SCRIPTDIR`, as the Gate does. The package's own templates sit one level below `lib/`, so `shell-rules/.shellcheckrc` adds `source-path=SCRIPTDIR/..`; that keeps the repo's pre-commit, which runs plain `shellcheck -x`, green.

**ShellSpec and Bats files are DSLs, not bash.** `shellcheck` reports `SC2286` on a ShellSpec `''` line, and `shfmt` strips the indentation that makes both readable. Exclude `*_spec.sh` and `*.bats` from both tools; run them under `shellspec` and `bats` instead. The hook and the pre-commit config both exclude them.

A related trap when writing the tooling itself: **a comment line must not begin with the word `shellcheck`.** It is parsed as a directive and fails with `SC1072`/`SC1073`.

## The Claude Code hook

`hooks/shellcheck-hook` runs `shellcheck -x` with the Gate's three `-o` checks, and `shfmt -i 4 -ci -d` on every shell file Claude writes or edits. Findings go to stderr with exit 2, which feeds them back to Claude.

`sync.sh` does not wire it. To enable it, copy the `hooks` block from `hooks/settings.json` into `.claude/settings.json` (project) or `~/.claude/settings.json` (global); its path already points at this repo.

Two details that are easy to get wrong:

- **Claude Code passes tool input as JSON on stdin.** There is no `$FILE_PATH` environment variable. The hook reads `.tool_input.file_path` with `jq`.
- **It detects shell files by shebang, not extension.** Matching `*.sh` alone would skip every conforming executable, since this package's rule is that final executables carry no extension.

Test it without wiring anything:

```bash
printf '{"tool_input":{"file_path":"%s"}}' "$PWD/some-script" | tooling/hooks/shellcheck-hook
echo "exit=$?"    # 0 = clean or not shell, 2 = findings on stderr, 65/69 = bad JSON / a tool missing
bats tooling/tests/   # the hook's own tests
```

## Pre-commit

`pre-commit-config.yaml` runs shellcheck, shfmt, bats, and a check that no executable ends in `.sh`. It is a **local** git hook — nothing runs on a server.

```bash
pip install pre-commit
cp tooling/pre-commit-config.yaml .pre-commit-config.yaml
pre-commit install
pre-commit run --all-files
```

`types_or: [shell]` matches by content rather than extension, which is what the no-`.sh` rule requires. `*_spec.sh` and `*.bats` are excluded — they are DSLs, not bash.

## No CI

This package ships no CI workflow, by choice. The same four checks run locally, in this order:

```bash
shellcheck -x -P SCRIPTDIR f
shfmt -i 4 -ci -d f
bats --tap tests/
scdoc < page.1.scd > page.1 && groff -man -Tutf8 -ww -z page.1 && lexgrog ./page.1
```

Wire them through `pre-commit`, or through the Claude Code hook above. If a CI workflow is wanted later, it must discover shell files by **shebang** rather than extension, and exclude `*_spec.sh` and `*.bats` — for the same reasons the hook does.

## Ordering

1. `shellcheck` — correctness
2. `shfmt` — formatting (**after** shellcheck, so its line numbers stay valid)
3. `bats` / `shellspec` — behavior
4. `scdoc` + `groff -ww -z` + `lexgrog` — documentation builds and is indexable
