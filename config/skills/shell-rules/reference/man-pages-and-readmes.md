# Man pages and READMEs

`--help` answers "what are the flags again", the README "should I use this, how do I install it", the man page "what exactly does `-n` do".

## scdoc

`scdoc < tool.1.scd > tool.1` (stdin to stdout, no options). `templates/manpage.scd` is a complete page with every section-1 section in `man-pages(7)` order; `examples/pull-all.1` is its compiled output. Two rules that bite (measured): **indentation must be tabs** (spaces give `Error at 6:1: Tabs are required for indentation`), and **the `name(section)` first line is mandatory**.

| Markup | Renders as |
|---|---|
| `# NAME` / `## Sub` | section (`.SH`) / subsection (`.SS`) |
| `*bold*` | literal text the user types: commands, flags |
| `_underline_` | placeholders the user replaces |
| TAB indent | indented paragraph under the preceding line |
| `++` at line end | line break |
| `; ` (semicolon, space) at line start | comment; a bare `;` is a hard error (`Expected space after ; to begin comment`) |

Escape a literal `*` or `_` with a backslash. pandoc (`pandoc -s -t man tool.1.md`) is the alternative only when the README and the man page must share one source; it needs a YAML header with `title` and `section`, and its roff is noisier.

## Sections

Section 1 order: NAME, SYNOPSIS, DESCRIPTION, OPTIONS, EXIT STATUS, ENVIRONMENT, FILES, NOTES, CAVEATS, BUGS, EXAMPLES, SEE ALSO. Hand-written pages often flip EXIT STATUS with ENVIRONMENT/FILES, and BUGS with EXAMPLES. No AUTHORS (`man-pages(7)` marks it discouraged) and no COMMANDS (not a section): subcommands go under DESCRIPTION as `##` subsections, or get their own page (`git-commit(1)`).

- **NAME** is one line, `name - one-line description`, all lowercase. `lexgrog` (what `mandb` runs) must parse it, or `whatis` and `apropos` cannot find the page. It accepts both `-` and `\-` (scdoc 1.11.5+ emits `\-`); write `\-` when hand-writing roff.
- **SYNOPSIS** uses POSIX notation: `[]` optional, `|` alternatives, `...` repeatable. Bold what is typed, underline what is replaced.
- **ENVIRONMENT** includes `NO_COLOR` if you honor it; **FILES** uses XDG paths; **EXAMPLES** leads with the most common invocation.
- **SEE ALSO** is comma-separated, ordered by section then name, with no trailing period.

## Verify a man page

```bash
scdoc < page.1.scd > page.1        # compiles?
groff -man -Tutf8 -ww -z page.1    # all warnings, no output: empty means clean
lexgrog ./page.1                   # NAME parses as mandb will parse it
man --local-file ./page.1          # renders?
```

Install with `install -Dm644 tool.1 "$PREFIX/share/man/man1/tool.1"`, then `mandb -q`. `~/.local/share/man` is found through `manpath` when `~/.local/bin` is on `PATH`.

## README

Show real output (a three-line transcript beats a paragraph), only install steps you have run on a clean machine, and the requirements: the commands behind `require_command`. A repository of loose scripts gets a table of script, purpose, and a real usage line, plus how to add one (shebang, `chmod +x`, no `.sh`).

## Drift check

```bash
# Every -x and --long token on a line, but not the hyphen inside a word like machine-readable.
flags() { grep -oE -- '(^|[^[:alnum:]-])--?[[:alpha:]][[:alnum:]-]*' | grep -oE -- '--?[[:alpha:]][[:alnum:]-]*' | LC_ALL=C sort -u; }
diff <(./tool --help | grep -E '^[[:space:]]+-' | flags) \
     <(grep -E '^\*-' tool.1.scd | flags)
```

It compares every flag on an option line, so `-q, --quiet, --silent` checks all three; any divergence is a real bug in one of the two. `LC_ALL=C` is required: under a normal locale `sort` ignores punctuation, so `-V` lands in a different place on each side.
