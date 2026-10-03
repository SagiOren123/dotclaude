# POSIX Utility Conventions

Source: [The Open Group Base Specifications **Issue 8** (POSIX.1-2024), Chapter 12 — Utility Conventions](https://pubs.opengroup.org/onlinepubs/9799919799/basedefs/V1_chap12.html)

## Utility argument syntax

```
utility_name [-a][-b][-c option_argument][-d|-e][-f[option_argument]][operand...]
```

| Notation | Meaning |
|---|---|
| `[...]` | Optional |
| `\|` | Mutually exclusive alternatives |
| `...` | One or more occurrences |
| `<name>` | Symbolic grouping of a parameter. "Conforming applications shall not include them in data submitted to the utility." |

Arguments made of a hyphen-minus plus a single letter or digit are **options** (historically, "flags"). Arguments following the last option and option-argument are **operands**.

### The two historical exceptions

Guidelines 6 and 7 say each option and option-argument is a separate argument, and that option-arguments are never optional. Issue 8 carves out two exceptions "to provide for continued operation of historical applications":

1. **Mandatory option-argument** (shown as `[-c option_argument]`) — a conforming *application* shall use separate arguments, but a conforming *implementation* shall also accept them joined with no intervening blank. So `-c value` and `-cvalue` must both work.

2. **Optional option-argument** (shown as `[-f[option_argument]]`) — the application shall place the option-argument directly adjacent, with no intervening blank. If the utility receives only the option, "it shall not treat the next argument (if any) as the option-argument for that option."

Also: "If an option that does not have option-arguments is repeated, the results are undefined, unless otherwise stated."

## The 14 Utility Syntax Guidelines

Verbatim from Issue 8.

| # | Guideline |
|---|---|
| 1 | Utility names should be between two and nine characters, inclusive. |
| 2 | Utility names should include lowercase letters (the `lower` character classification) and digits only from the portable character set. |
| 3 | Each option name should be a single alphanumeric character (the `alnum` character classification) from the portable character set. The `-W` (capital-W) option shall be reserved for vendor options. **Multi-digit options should not be allowed.** |
| 4 | All options should be preceded by the `-` delimiter character. |
| 5 | One or more options without option-arguments, followed by at most one option that takes an option-argument, should be accepted when grouped behind one `-` delimiter. |
| 6 | Each option and option-argument should be a separate argument, except as noted in 12.1 Utility Argument Syntax, item (2). |
| 7 | Option-arguments should not be optional. |
| 8 | When multiple option-arguments are specified to follow a single option, they should be presented as a single argument, using `<comma>` characters within that argument or `<blank>` characters within that argument to separate them. |
| 9 | **All options should precede operands on the command line.** |
| 10 | The first `--` argument that is not an option-argument should be accepted as a delimiter indicating the end of options. Any following arguments should be treated as operands, even if they begin with the `-` character. |
| 11 | The order of different options relative to one another should not matter, unless the options are documented as mutually-exclusive and such an option is documented to override any incompatible options preceding it. If an option that has option-arguments is repeated, the option and option-argument combinations should be interpreted in the order specified on the command line. |
| 12 | The order of operands may matter and position-related interpretations should be determined on a utility-specific basis. |
| 13 | For utilities that use operands to represent files to be opened for either reading or writing, the `-` operand should be used to mean only standard input (or standard output when it is clear from context that an output file is being specified) or a file named `-`. |
| 14 | If an argument can be identified according to Guidelines 3 through 10 as an option, or as a group of options without option-arguments behind one `-` delimiter, then it should be treated as such. |

### "Should" becomes "shall"

> The utilities in the Shell and Utilities volume of POSIX.1-2024 that claim conformance to these guidelines **shall conform completely to these guidelines as if these guidelines contained the term "shall" instead of "should"**.

The guidelines read as advisory. For a utility claiming conformance, they are mandatory.

## Consequences for bash scripts

Guideline 3 is why bash's `getopts` accepts only single characters — it implements POSIX, not GNU. "Multi-digit options should not be allowed" forecloses `-10` as an option spelling; make it `-n 10`.

Guideline 9 is why GNU documents permuting options among operands as a *GNU extension*. If portability to POSIX `sh` matters, require options first.

Guideline 10 is why every script that forwards arguments should handle `--`. `getopts` consumes the `--` itself and advances `OPTIND` past it, so a single `shift` is all that is needed:

```bash
#!/usr/bin/env bash
set -uo pipefail
verbose=0
while getopts ':hv' opt; do
    case "$opt" in
        h)  printf 'help\n'; exit 0 ;;
        v)  verbose=1 ;;
        \?) printf 'unknown option: -%s\n' "$OPTARG" >&2; exit 64 ;;
    esac
done
shift "$((OPTIND - 1))"      # OPTIND accounts for a trailing --
printf 'verbose=%s operands=[%s]\n' "$verbose" "$*"
```

Verified: `-v -- -file` yields `OPTIND=3` and leaves `-file` as an operand rather than parsing it as an option.

Guideline 11 matters for repeated flags: `-o a -o b` is interpreted left to right, so a later `-o` wins only because it comes later.

Guideline 13 is why `-` should mean stdin/stdout wherever a file operand is accepted. clig.dev restates this: "If input or output is a file, support `-` to read from `stdin` or write to `stdout`."
