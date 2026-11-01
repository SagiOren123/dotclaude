# Portability

## Default to bash

```bash
#!/usr/bin/env bash
```

GNU extensions are permitted. Write POSIX `sh` only when explicitly asked — for an installer that must run before bash exists, an init script, or a container with only BusyBox.

`#!/usr/bin/env bash` finds bash on `PATH`. `#!/bin/bash` is wrong on systems where bash lives elsewhere (NixOS, and macOS if you want a modern bash rather than the 3.2 Apple ships).

## What you lose in POSIX `sh`

Everything below is bash-only. If the shebang says `sh`, none of it is available.

| Bash | POSIX `sh` equivalent |
|---|---|
| `[[ ]]` | `[ ]`, with every operand quoted |
| `(( ))` | `$(( ))` inside `[ ]`, or `expr` |
| arrays `a=(x y)` | positional parameters, or `set --` |
| `local` | not standardized (widely supported anyway) |
| `${var,,}` | `tr '[:upper:]' '[:lower:]'` |
| `${var/a/b}` | `sed` |
| `<<<` here-string | `printf '%s\n' "$x" \|` |
| `<( )` process substitution | temp file, or a FIFO |
| `printf -v` | not available; capture with `$( )` |
| `read -r -d ''` | not available |
| `set -o pipefail` | not standardized |
| `${BASH_SOURCE[0]}` | `$0` |
| `EUID` | `$(id -u)` |

The loss of `pipefail` and arrays is the one that hurts. Consider whether POSIX is really required.

Check with `shellcheck -s sh`, which flags bashisms that `-s bash` allows.

## macOS

macOS ships **bash 3.2** (2007), because bash 4 is GPLv3. Anything you write that must run on a stock Mac cannot use:

- associative arrays (`declare -A`) — bash 4.0
- `${var,,}` / `${var^^}` — bash 4.0
- `mapfile` / `readarray` — bash 4.0
- `&>>` — bash 4.0
- negative array indices — bash 4.2
- `declare -n` namerefs — bash 4.3
- `"${arr[@]}"` on an empty array under `set -u` — safe from 4.4

If your users install bash via Homebrew, `#!/usr/bin/env bash` picks that up. If they do not, it does not.

macOS also uses **BSD** userland: `sed -i` requires an argument, `date` has different flags, `readlink -f` does not exist, `find` lacks `-printf`, `stat` differs entirely. Prefer:

- `sed -i.bak` then remove the backup, or use `perl -pi -e`
- parameter expansion instead of `sed`
- `find -print0 | xargs -0` rather than `-printf`

## Detecting bash version

```bash
if (( BASH_VERSINFO[0] < 4 )); then
    die "$EX_UNAVAILABLE" 'bash 4.0 or newer is required'
fi
```

Fail loudly at the top rather than mysteriously at the first associative array.

## Shebang caveats

- A shebang line takes **one** argument on Linux. `#!/usr/bin/env bash -e` passes `"bash -e"` as a single word and fails. Put `set -e` in the script.
- `#!/usr/bin/env -S bash -e` works on GNU coreutils 8.30+ and FreeBSD, not everywhere.

## Filenames and locale

Sorting depends on `LC_COLLATE`. `[a-z]` matches different sets under different locales. When a script's output must be stable, set the locale:

```bash
export LC_ALL=C
```

This also makes `sort`, `grep`, and `[[ ]]` ranges behave predictably, and speeds them up.

## `echo`

Not portable. `echo -n` prints `-n` on some systems; `echo "a\tb"` interprets the tab on others. Use `printf`.

## GNU vs BSD flags in common tools

| Task | GNU | Portable |
|---|---|---|
| in-place edit | `sed -i` | `sed -i.bak` + `rm` |
| ISO date | `date -Iseconds` | `date -u +%Y-%m-%dT%H:%M:%SZ` |
| resolve symlink | `readlink -f` | a `while [[ -L ]]` loop |
| null-separated find | `find -print0` | same (both have it) |
| `xargs` null | `xargs -0` | same |

The symlink loop, used in `templates/strict`:

```bash
_self="${BASH_SOURCE[0]}"
while [[ -L $_self ]]; do
    _dir=$(cd -P "$(dirname "$_self")" && pwd)
    _self=$(readlink "$_self")
    [[ $_self != /* ]] && _self="$_dir/$_self"
done
SCRIPT_DIR=$(cd -P "$(dirname "$_self")" && pwd)
```
