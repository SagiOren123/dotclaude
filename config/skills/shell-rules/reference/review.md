# Review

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
