# GNU Coding Standards — Command-Line Interfaces

Source: [GNU Coding Standards §4.8](https://www.gnu.org/prep/standards/html_node/Command_002dLine-Interfaces.html)

## The mandate

> All programs should support two standard options: `--version` and `--help`.

This is unconditional. It is the single most-cited rule in the standard, and the one most often skipped in personal scripts.

## Relationship to POSIX

> It is a good idea to follow the POSIX guidelines for the command-line options of a program. The easiest way to do this is to use `getopt` to parse them. Note that the GNU version of `getopt` will normally permit options anywhere among the arguments unless the special argument `--` is used. **This is not what POSIX specifies; it is a GNU extension.**

So option permutation — `cmd file --verbose` — works with GNU tools and violates POSIX Guideline 9. Do not rely on it in scripts meant to be portable.

## Long options

> Please define long-named options that are equivalent to the single-letter Unix-style options. We hope to make GNU more user friendly this way. This is easy to do with the GNU function `getopt_long`.

> One of the advantages of long-named options is that they can be consistent from program to program. For example, users should be able to expect the "verbose" option of any GNU program which has one, to be spelled precisely `--verbose`.

The canonical list of long-option names — 352 entries — is transcribed in [`gnu-option-table.md`](gnu-option-table.md). **Consult it before inventing a name.** The practical subset for shell scripts is the clig.dev table in [`clig.md`](clig.md); the two agree wherever they overlap.

Two obligations from that table are easy to miss: every program accepting `--quiet` should also accept `--silent`, and `--verbose` is the one spelling for verbosity.

## Input and output files

> It is usually a good idea for file names given as ordinary arguments to be input files only; any output files would be specified using options (preferably `-o` or `--output`). Even if you allow an output file name as an ordinary argument for compatibility, try to provide an option as another way to specify it.

Operands are inputs. Outputs are flags. This prevents the `cp`-style ambiguity where the last operand is special.

## What `--version` must print

> The standard `--version` option should direct the program to print information about its name, version, origin and legal status, all on standard output, and then exit successfully. Other options and arguments should be ignored once this is seen, and the program should not perform its normal function.

> The first line is meant to be easy for a program to parse; the version number proper starts after the last space. In addition, it contains the canonical name for this program, in this format:
>
> ```
> GNU Emacs 19.30
> ```

> The program's name should be a constant string; **don't compute it from `argv[0]`.** The idea is to state the standard or canonical name for the program, not its file name.

If the program is part of a larger package, name the package in parentheses: `emacsserver (GNU Emacs) 19.30`.

Note the tension with the common bash idiom `PROGNAME="$(basename "$0")"`. That idiom is correct for *usage* and *error* messages — where the user needs to see what they typed — and wrong for `--version`, which must print a constant canonical name.

```bash
readonly PROGNAME='pull-all'          # canonical, constant — for --version
readonly INVOKED_AS="${0##*/}"        # as typed — for usage and errors
readonly VERSION='1.2.0'

version() { printf '%s %s\n' "$PROGNAME" "$VERSION"; }   # stdout, exit 0
usage()   { printf 'Usage: %s [-v] [dir]\n' "$INVOKED_AS"; }
```

## `getopts` cannot do this

Bash's `getopts` builtin implements POSIX Guideline 3 — single alphanumeric option names only. TLCL, ch. 32: "`getopts` does not (easily) support long-format options."

GNU mandates `--help` and `--version`. Both are long options. Bare `getopts` therefore cannot satisfy the GNU mandate. Two resolutions:

Both resolutions below assume `usage`, `version`, `die`, and `EX_USAGE` are already defined — see [`exit-codes.md`](exit-codes.md) for `die`.

**1. `while`/`case`/`shift`** — full control, long options are trivial, more code. TLCL: "The `while`/`shift` method affords the most control (including easy implementation of long option names), while `getopts` needs less code and supports single-hyphen multi-option syntax."

```bash
while [[ $# -gt 0 ]]; do
    case "$1" in
        -h|--help)    usage; exit 0 ;;
        -V|--version) version; exit 0 ;;
        -o|--output)  [[ $# -ge 2 ]] || die "$EX_USAGE" "option $1 requires an argument"
                      output="$2"; shift 2 ;;
        --output=*)   output="${1#*=}"; shift ;;
        --)           shift; break ;;
        -*)           die "$EX_USAGE" "unknown option: $1" ;;
        *)            break ;;
    esac
done
```

The `[[ $# -ge 2 ]]` guard is required. Without it, `cmd --output` at end of line silently assigns the empty string under `set -u`… or crashes. This method does **not** support grouping: `-hV` is rejected as an unknown option.

**2. `getopts` with a `-` in the optstring** — keeps option grouping (`-hV` works), bolts long options on.

```bash
while getopts ':hVo:-:' opt; do
    case "$opt" in
        -)  case "$OPTARG" in
                help)     usage; exit 0 ;;
                version)  version; exit 0 ;;
                output=*) output="${OPTARG#*=}" ;;
                output)
                    [[ $OPTIND -le $# ]] || die "$EX_USAGE" "option --output requires an argument"
                    output="${!OPTIND}"; OPTIND=$((OPTIND + 1)) ;;
                *)        die "$EX_USAGE" "unknown option: --$OPTARG" ;;
            esac ;;
        h)  usage; exit 0 ;;
        V)  version; exit 0 ;;
        o)  output="$OPTARG" ;;
        \?) die "$EX_USAGE" "unknown option: -$OPTARG" ;;
        :)  die "$EX_USAGE" "option -$OPTARG requires an argument" ;;
    esac
done
shift "$((OPTIND - 1))"
```

Two things this shape gets right that the obvious version does not:

- **The `*)` branch inside the `-)` case is mandatory.** Omit it and every unknown long option — `--bogus`, `--helpp` — is silently swallowed, and the script exits 0 as if nothing happened. `getopts` reports long options through `OPTARG`, never through `\?`, so the outer `\?` branch never fires for them.
- **`--opt value` needs `${!OPTIND}`.** `getopts` hands you only `output` in `OPTARG`; the value is the *next* positional parameter. Reading it means an indirect expansion plus a manual `OPTIND` bump, guarded so `--output` at end of line fails loudly.

Prefer (1) when the interface has more than a couple of long options. Prefer (2) when short-option grouping matters and long options are just `--help`/`--version`.

Both forms above are verified against `-o x`, `--output=x`, `--output x`, `-hV`, `--`, `--bogus`, and a bare `-o` / `--output`, and are `shellcheck` clean.

Note `-V` for `--version`: clig.dev flags `-v` as ambiguous between *verbose* and *version*, and says to disambiguate. Reserve `-v` for verbose.
