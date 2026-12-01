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

The canonical list of long-option names — 352 entries — is transcribed in [`gnu-option-table.md`](gnu-option-table.md). **Consult it before inventing a name.** The practical subset for shell scripts is the clig.dev table in [`clig.md`](clig.md).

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

The bash idiom `PROGNAME="$(basename "$0")"` suits usage and error messages, where the user needs to see what they typed, and is wrong for `--version`. The three-constant pattern: [Help and version](../reference/interface.md#help-and-version).

## `getopts` cannot do this

Bash's `getopts` builtin implements POSIX Guideline 3: single alphanumeric option names only. TLCL, ch. 32: "`getopts` does not (easily) support long-format options." Bare `getopts` therefore cannot satisfy the GNU mandate for `--help` and `--version`. The two ways out, with tested code: [Argument parsing](../reference/interface.md#argument-parsing).
