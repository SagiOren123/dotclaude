# Argument Parsing

The standards text is in [standards/gnu.md](standards/gnu.md) and [standards/posix.md](standards/posix.md). This is the decision and the code.

## The conflict you must resolve first

- POSIX Guideline 3: an option name is **a single alphanumeric character**.
- GNU: every program **must** support `--help` and `--version`.
- clig.dev: **every** flag should have a long form.

Bash's `getopts` implements POSIX. It cannot parse long options. TLCL, ch. 32: "`getopts` does not (easily) support long-format options."

So bare `getopts` cannot satisfy the GNU mandate. Pick one of two shapes.

## Decision

| | `while`/`case`/`shift` | `getopts` with `-:` |
|---|---|---|
| Long options | trivial | bolted on |
| Short-option grouping (`-hV`) | **not supported** | supported |
| `--opt value` | trivial | needs `${!OPTIND}` |
| Code size | larger | smaller |

**Choose `while`/`case`/`shift`** when the interface has more than a couple of long options — which is most tools, since `--help` and `--version` are mandatory.

**Choose `getopts`** when short-option grouping matters and the only long options are `--help` and `--version`.

Both are verified against `-o x`, `--output=x`, `--output x`, `-hV`, `--`, `--bogus`, bare `-o`, and bare `--output`.

## `while`/`case`/`shift`

```bash
while [[ $# -gt 0 ]]; do
    case "$1" in
        -h | --help)    usage; exit 0 ;;
        -V | --version) version; exit 0 ;;
        -o | --output)
            [[ $# -ge 2 ]] || usage_error "option $1 requires an argument"
            output=$2
            shift 2
            ;;
        --output=*) output=${1#*=}; shift ;;
        --)         shift; break ;;          # POSIX Guideline 10
        -*)         usage_error "unknown option: $1" ;;
        *)          break ;;                 # first operand: stop parsing
    esac
done
```

The `[[ $# -ge 2 ]]` guard is not optional. Without it, `cmd --output` at end of line either assigns the empty string or dies under `set -u`, depending on the phase of the moon.

Note this shape rejects `-hV`. If you need grouping, use the other one.

## `getopts` with a `-` in the optstring

```bash
while getopts ':hVo:-:' opt; do
    case "$opt" in
        -)
            case "$OPTARG" in
                help)     usage; exit 0 ;;
                version)  version; exit 0 ;;
                output=*) output=${OPTARG#*=} ;;
                output)
                    [[ $OPTIND -le $# ]] || usage_error 'option --output requires an argument'
                    output=${!OPTIND}
                    OPTIND=$((OPTIND + 1))
                    ;;
                *) usage_error "unknown option: --$OPTARG" ;;
            esac
            ;;
        o)  output=$OPTARG ;;
        h)  usage; exit 0 ;;
        V)  version; exit 0 ;;
        \?) usage_error "unknown option: -$OPTARG" ;;
        :)  usage_error "option -$OPTARG requires an argument" ;;
    esac
done
shift "$((OPTIND - 1))"
```

Three details that are easy to get wrong:

**The `*)` inside `-)` is mandatory.** `getopts` reports long options through `OPTARG`, never through `\?`. Omit that branch and `--bogus` is silently ignored while the script exits 0.

**The leading `:` in the optstring** switches `getopts` to silent error reporting, giving you the `\?` and `:` cases. Without it, `getopts` prints its own message to stderr and you get no `:` case at all.

**`shift "$((OPTIND - 1))"` handles `--` for free.** `getopts` consumes the `--` and advances `OPTIND` past it. Verified: `-v -- -file` leaves `-file` as an operand.

Reset `OPTIND=1` at the top if you parse arguments inside a function that may be called twice.

## Rules that apply to both

- **Stop at the first operand.** POSIX Guideline 9: all options precede operands. Permuting them is a GNU extension.
- **`--` ends option parsing.** Guideline 10. Everything after is an operand, even if it starts with `-`.
- **`-` means stdin or stdout** wherever a file is accepted. Guideline 13.
- **Operands are inputs.** Outputs go to `-o`/`--output`. GNU: "file names given as ordinary arguments [should] be input files only."
- **Never accept a secret as a flag value.** It appears in `ps` and in shell history. Take a `--password-file`, or read stdin.
- **Check the GNU option table** before inventing a long-option name: [standards/gnu-option-table.md](standards/gnu-option-table.md).
- **`-v` is verbose, `-V` is version.** This package's convention, as in many GNU tools. clig.dev suggests otherwise: `-d` for verbose and `-v` for version, or no `-v` at all.
- **`--quiet` must also accept `--silent`.** GNU states this explicitly.

## Standard flag names

Use these spellings with these meanings, or do not use them at all.

| Short | Long | Meaning |
|---|---|---|
| `-a` | `--all` | all items |
| `-d` | `--debug` | debug output |
| `-f` | `--force` | skip confirmation |
| `-h` | `--help` | help, and only help |
| `-n` | `--dry-run` | describe, do not act |
| | `--no-input` | never prompt |
| `-o` | `--output` | output file |
| `-q` | `--quiet` | less output (alias `--silent`) |
| `-v` | `--verbose` | more output |
| `-V` | `--version` | version information |
| | `--json` | JSON output |
| | `--plain` | tabular text output |
