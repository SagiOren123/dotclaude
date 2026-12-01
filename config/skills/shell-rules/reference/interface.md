# Interface

## Help and version

```bash
usage() {
    cat <<EOF
Usage: $INVOKED_AS [OPTION]... SOURCE DEST

Back up SOURCE into DEST.

Examples:
  $INVOKED_AS ~/docs /backup/docs
  $INVOKED_AS --dry-run ~/docs /backup/docs

Options:
  -n, --dry-run   show what would be transferred, change nothing
  -f, --force     do not prompt before destructive actions
  -h, --help      display this help and exit
  -V, --version   output version information and exit

Exit status:
  0    success
  64   usage error
  66   SOURCE does not exist
EOF
}
version() { printf '%s %s\n' "$PROGNAME" "$VERSION"; }
```

```
$ NAME --bogus
NAME: error: unknown option: --bogus
Try 'NAME --help' for more information.
```

That is the coreutils shape. Help on stdout and usage errors on stderr is what makes `cmd --help | less` work while `cmd --bogus > out.txt` still shows the user the problem.

- GNU on `--version`: the first line is machine-parseable, "the version number proper starts after the last space"; it ignores all other options and does not perform the program's normal function. A program in a package names it in parentheses: `emacsserver (GNU Emacs) 19.30`. Rename or symlink the script and `--version` still prints the canonical name; usage still shows what the user typed.
- Use a quoted heredoc (`<<'EOF'`) when the text holds a `$` that must not expand.
- Called with no arguments when some are required, clig.dev asks for concise help. This package prints the usage error instead, so every usage error has one shape.

## Argument parsing

POSIX makes an option a single character, and bash's `getopts` implements POSIX, so bare `getopts` cannot parse the `--help` and `--version` GNU requires.

| | `while`/`case`/`shift` | `getopts` with `-:` |
|---|---|---|
| Long options | trivial | bolted on |
| Short-option grouping (`-hV`) | **not supported** | supported |
| `--opt value` | trivial | needs `${!OPTIND}` |
| Template | `templates/minimal` | `templates/strict` |

`getopts` with `-:` still handles many long options (`templates/strict` parses eight). Both shapes below were verified against `-o x`, `--output=x`, `--output x`, `-hV`, `--`, `--bogus`, bare `-o`, and bare `--output`; `templates/strict` implements the `getopts` one.

- **`while`/`case`:** without the value guard, `cmd --output` at the end of the line assigns the empty string or dies under `set -u`. This shape rejects `-hV`.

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
          --)         shift; break ;;
          -*)         usage_error "unknown option: $1" ;;
          *)          break ;;             # first operand: stop parsing
      esac
  done
  ```

- **`getopts`:** long options arrive through `OPTARG` under the `-)` case, never through `\?`. Without a `*)` branch **inside** `-)`, every unknown long option is silently ignored and the script exits 0:

  ```bash
  -) case "$OPTARG" in
         help)     usage; exit 0 ;;
         output=*) output=${OPTARG#*=} ;;
         output)   [[ $OPTIND -le $# ]] || usage_error 'option --output requires an argument'
                   output=${!OPTIND}; OPTIND=$((OPTIND + 1)) ;;
         *)        usage_error "unknown option: --$OPTARG" ;;
     esac ;;
  ```

- The leading `:` in the optstring (`':hVo:-:'`) switches `getopts` to silent errors, which gives you the `\?` and `:` cases; without it `getopts` prints its own message and there is no `:` case.
- `shift "$((OPTIND - 1))"` handles `--` for free: `getopts` consumes it. Reset `OPTIND=1` when parsing inside a function that may run twice.

## Destructive actions

| Severity | Example | Requirement |
|---|---|---|
| Mild | delete one file | confirmation optional |
| Moderate | delete a directory; delete a remote resource | confirm by default; `--force` skips |
| Severe | irreversible, or hard to reconstruct | make the user type the name (`confirm_destructive`) |

Route every filesystem-touching call through one wrapper, so no branch can forget it:

```bash
run() {
    if [[ $CLI_DRY_RUN == 1 ]]; then
        printf 'would run: %s\n' "$*" >&2
        return 0
    fi
    "$@"
}
```

When the wrapped tool has its own dry run (rsync), use it: it lists each transfer and deletion, where `run()` could only print the command.
