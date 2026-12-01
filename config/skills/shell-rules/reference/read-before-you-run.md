# Read before you run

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
