# `--help` and `--version`

Both are mandatory. GNU Coding Standards: "All programs should support two standard options: `--version` and `--help`."

## They are successful operations

```bash
-h | --help)    usage;   exit 0 ;;    # stdout, exit 0
-V | --version) version; exit 0 ;;    # stdout, exit 0
```

A *usage error* is different — it is a failure. Print the message and a pointer to `--help` on stderr, and exit 64. Not the full usage: it buries the message.

```bash
-*) usage_error "unknown option: $1" ;;   # lib/log.sh; standalone templates define their own
```

```
$ NAME --bogus
NAME: error: unknown option: --bogus
Try 'NAME --help' for more information.
```

That is the shape GNU coreutils use: `cp: missing file operand`, then `Try 'cp --help' for more information.` Help on stdout and usage errors on stderr is what makes `cmd --help | less` work while `cmd --bogus > out.txt` still shows the user the problem.

## `--version` must print a constant

GNU: "The program's name should be a constant string; **don't compute it from `argv[0]`.** The idea is to state the standard or canonical name for the program, not its file name."

```bash
readonly PROGNAME='pull-all'      # canonical, constant — for --version
readonly INVOKED_AS="${0##*/}"    # as typed — for usage and error messages

version() { printf '%s %s\n' "$PROGNAME" "$VERSION"; }
usage()   { printf 'Usage: %s [OPTION]...\n' "$INVOKED_AS"; }
```

Symlink the script to another name and `--version` still identifies the program; usage still shows the user what they typed.

GNU also requires that the first line be machine-parseable — "the version number proper starts after the last space" — and that `--version` ignore all other options and not perform the program's normal function.

If the program belongs to a package, name it in parentheses: `emacsserver (GNU Emacs) 19.30`.

## What `--help` must contain

clig.dev, in order of importance:

1. **A usage line.** `Usage: name [OPTION]... [FILE]...`
2. **One line saying what it does.**
3. **Examples. Lead with them.**
4. **Every flag,** short and long together, most common first.
5. **Exit status,** when the codes carry meaning.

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
```

Use a quoted heredoc (`<<'EOF'`) when the text contains `$` you do not want expanded. Use an unquoted one when, as above, you want `$INVOKED_AS` interpolated.

## Called with no arguments

A program that needs arguments and gets none has a usage error like any other: the message and the `--help` pointer, on stderr, exit 64.

```bash
[[ $# -ge 2 ]] || usage_error 'missing SOURCE and DEST'
```

clig.dev asks for concise help here instead: "Display concise help text by default", meaning a description, one or two examples, the flags, and a pointer to `--help`. This package departs from it so that every usage error has one shape.

## Do not emit escape codes when piped

Bold headings are fine on a terminal. `cmd --help | less` must not show `ESC[1m`. The color rules in `lib/color.sh` already handle this: check `[[ -t 1 ]]`, `NO_COLOR`, `TERM=dumb`, and `--no-color`.

## A man page does not replace `--help`

It is an additional layer: [docs.md](docs.md).
