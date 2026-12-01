# Streams and exit

## Per-item failure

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

## Signals

Cleanup is not the problem: bash runs the `EXIT` trap on `SIGINT`, `SIGTERM`, and `SIGHUP` (measured on 5.3.9). Only `SIGKILL` skips it. The exit status is the problem. `bash(1)`, on a `SIGINT` that arrives while bash waits for a foreground command: "If the command does not terminate due to SIGINT, … bash does not treat SIGINT as a fatal signal, either." Measured on bash 5.3.9, a script in `sleep 2`:

| Traps installed | `kill -INT` to the script only | Ctrl-C at a terminal |
|---|---|---|
| none | **runs on, exits 0** | 130 |
| `trap … EXIT` only | **runs on, exits 0** | 130 |
| `trap 'exit 130' INT` | 130 | 130 |

A terminal Ctrl-C signals the whole foreground process group. When the child dies of `SIGINT`, as `sleep` does, bash exits 130 either way. When the child catches it and exits on its own (rsync exits 20), bash without an `INT` trap takes that as an ordinary status: `set -e` stops with 20, and after `||` or inside an `if` the script runs on. Anything that signals only the script's PID (`kill`, a supervisor, a test harness) gets a script that finishes its work and reports success, so `script && deploy` deploys. The `EXIT` trap cannot repair the status: it sees `$? == 0`.

- The `INT` trap waits for the foreground child: a script inside `sleep 5` reacts after five seconds. A script that spends its life inside one long child cannot exit promptly on interrupt.
- `SIGTERM` yields 143 with or without a trap. The `TERM` trap is there for ordering: with it, bash waits for the foreground child before cleanup releases the lock; without it, bash exits at once and the orphaned child works on.
- A signal ignored when the shell started cannot be trapped, and a background job started without job control (from a script, or bats) starts with `SIGINT` ignored, so its `INT` trap is dead code. Testing it anyway: [Tests](tests.md).
