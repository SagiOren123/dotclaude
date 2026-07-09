# Exit Codes

The shell convention is minimal: `0` means success, anything else means failure. `sysexits.h` adds a taxonomy for *which* failure, so callers can branch on the reason.

## The rule

- Exit `0` on success, non-zero on failure.
- Reserve `1` for generic failure and `2` for usage errors *or* adopt the `sysexits` codes below — pick one and stay consistent within a program.
- Never exit non-zero for a successful `--help` or `--version`; both are successful operations. GNU: `--version` should "print information ... and then exit successfully."

## `sysexits.h`

Transcribed from `/usr/include/sysexits.h`. Codes start at 64 to stay clear of the shell's own reserved values.

| Code | Constant | Meaning |
|---|---|---|
| 0 | `EX_OK` | Successful termination |
| 64 | `EX_USAGE` | Command line usage error — bad flag, wrong arity |
| 65 | `EX_DATAERR` | Input data was incorrect in some way |
| 66 | `EX_NOINPUT` | An input file did not exist or was not readable |
| 67 | `EX_NOUSER` | The specified user did not exist |
| 68 | `EX_NOHOST` | The specified host did not exist |
| 69 | `EX_UNAVAILABLE` | A required service or support program is unavailable |
| 70 | `EX_SOFTWARE` | An internal software error — the bug is yours |
| 71 | `EX_OSERR` | A system error, e.g. `fork` failed |
| 72 | `EX_OSFILE` | A system file did not exist or could not be opened |
| 73 | `EX_CANTCREAT` | A user-specified output file could not be created |
| 74 | `EX_IOERR` | An I/O error occurred |
| 75 | `EX_TEMPFAIL` | Temporary failure; the caller may retry |
| 76 | `EX_PROTOCOL` | A remote system returned something invalid during a protocol exchange |
| 77 | `EX_NOPERM` | Permission denied — not a filesystem problem |
| 78 | `EX_CONFIG` | Something was unconfigured or misconfigured |

`EX__BASE` is 64 and `EX__MAX` is 78; anything outside `64..78` is not a `sysexits` code.

## Codes the shell reserves

Do not use these as application exit codes — they collide with what the shell itself reports. All from `bash(1)`, section EXIT STATUS.

| Code | Meaning |
|---|---|
| 1 | Generic failure (also `false`) |
| 2 | "All builtins return an exit status of 2 to indicate incorrect usage, generally invalid options or missing arguments." |
| 126 | "If a command is found but is not executable, the return status is 126." |
| 127 | "If a command is not found, the child process created to execute it returns a status of 127." |
| 128+N | "When a command terminates on a fatal signal N, bash uses the value of 128+N as the exit status." 130 is SIGINT (Ctrl-C); 137 is SIGKILL |

`bash(1)`: "Exit statuses fall between 0 and 255, though … **the shell may use values above 125 specially.**" That is the reason an application code above 125 is always ambiguous — it may be read as a signal death.

## In bash

```bash
readonly EX_UNAVAILABLE=69

die() {                       # die <exit-code> <message...>
    local code=$1; shift
    printf '%s: %s\n' "${0##*/}" "$*" >&2
    exit "$code"
}

command -v jq >/dev/null 2>&1 || die "$EX_UNAVAILABLE" 'jq is required but not installed'
```

The message goes to stderr and stdout stays empty, so `cmd > data.txt` still shows the user what went wrong.

Note `set -e` does not fire on a command in a condition, in `&&`/`||` chains (except the last), or when the exit status is inspected. Check explicitly when the status matters.

## Ctrl-C

clig.dev: "If a user hits Ctrl-C (the INT signal), exit as soon as possible." Say something immediately, then skip long clean-up rather than making the user wait — and if clean-up is skipped, exit `130`.
