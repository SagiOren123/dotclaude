# Sources

Read the local copy when a claim needs a standard's exact wording; each file names its source URL. The web-only standards are copied into `standards/` so they need no fetch; the rest are installed on this machine.

| Question | Local source |
|---|---|
| CLI behavior: output, errors, flags, prompts, signals, config | [standards/clig.md](../standards/clig.md) (clig.dev, condensed) |
| `--help`, `--version`, long options, operands vs outputs | [standards/gnu.md](../standards/gnu.md) (GNU Coding Standards §4.8) |
| A long-option name already in use | [standards/gnu-option-table.md](../standards/gnu-option-table.md) (GNU's 352-entry table, verbatim) |
| Option and operand syntax, `--`, `-` | [standards/posix.md](../standards/posix.md) (POSIX.1-2024 Utility Conventions, the 14 guidelines verbatim) |
| Exit code meanings | `/usr/include/sysexits.h`; shell-reported codes (2, 126, 127, 128+N) in `man bash`, EXIT STATUS |
| Man page sections, order, and NAME format | `man 7 man-pages`, `man 7 man` |
| A ShellCheck code | No local copy: the wiki, <https://www.shellcheck.net/wiki/SC2086> (any code) |
