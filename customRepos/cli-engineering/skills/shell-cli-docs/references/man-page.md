# Man Pages

The canonical section order and numbering live in `../~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-reference/references/man-pages.md`, transcribed from the locally installed `man 7 man-pages`. This file is how to produce one.

## `--help` is not optional, and a man page does not replace it

GNU mandates `--help` and `--version` for every program. The man page is an **additional** layer. A tool with a beautiful man page and no `--help` is broken.

Write `--help` first. The man page is the long form of the same information.

## Which section

| § | For |
|---|---|
| 1 | User commands — where a shell script belongs |
| 8 | System management commands — a script only root can usefully run |

Everything else (2, 3, 4, 5, 6, 7) is for system calls, library functions, devices, file formats, games, and overviews.

## Source format: scdoc

Write `scdoc`, not raw roff. It is a small, readable markup that compiles to `man(7)` roff.

```bash
scdoc < pull-all.1.scd > pull-all.1
man --local-file ./pull-all.1        # preview without installing
```

`scdoc` reads stdin and writes stdout. It has no options and no config.

### Syntax

```
pull-all(1)                          ← first line: name(section). Required.

# NAME                               ← # is a section heading (.SH)

pull-all - pull every git repo under a directory

# SYNOPSIS

*pull-all* [_OPTION_]... [_DIRECTORY_]

## Subheading                        ← ## is a subsection (.SS)

# OPTIONS

*-n*, *--dry-run*
	Indented by a TAB. This becomes an indented paragraph.

	A second TAB-indented paragraph continues the entry.
```

| Markup | Renders as |
|---|---|
| `*bold*` | bold — use for literal text the user types: commands, flags |
| `_underline_` | underline/italic — use for placeholders the user replaces |
| `++` at line end | line break |
| TAB indent | indented paragraph under the preceding line |
| `;` at line start | comment |

**Indentation must be tabs.** scdoc rejects leading spaces: `Error at 6:1: Tabs are required for indentation`.

**The `name(section)` first line is mandatory.** Without it scdoc refuses the input.

Escape a literal `*` or `_` with a backslash.

### Alternative: pandoc from Markdown

```bash
pandoc -s -t man pull-all.1.md -o pull-all.1
```

Requires a YAML header (`title`, `section`). Heavier dependency, and the roff it emits is noisier. Prefer scdoc; use pandoc when the README and the man page must share one source.

## Section order

Follow `man-pages(7)`. For a section 1 command, in this order:

```
NAME
SYNOPSIS
DESCRIPTION
OPTIONS
EXIT STATUS
ENVIRONMENT
FILES
NOTES
CAVEATS
BUGS
EXAMPLES
SEE ALSO
```

Note `EXIT STATUS` comes **before** `ENVIRONMENT` and `FILES`, and `BUGS` comes **before** `EXAMPLES`. Most hand-written pages get both pairs backwards.

There is no `COMMANDS` section. Document subcommands under `DESCRIPTION` with `##` subsections, or give each its own page (`git-commit(1)`).

Do not write `AUTHORS`. `man-pages(7)` marks it **[Discouraged]**; authorship belongs in the source and the repository.

## Section by section

**NAME** — exactly one line, `name - one-line description`.

`man(7)` prescribes the form `topic[, another-topic]... \- summary-description`, "for tools like makewhatis(8) or mandb(8) to index them." In practice, measured on groff 1.23 and `man-pages` 6.18, `lexgrog` (the parser `mandb` uses) accepts a plain `-` as well, and both render as an ASCII hyphen. scdoc emits a plain `-`. Write `\-` when hand-writing roff; do not panic when scdoc does not.

Verify with the parser rather than by eye:

```bash
lexgrog ./pull-all.1        # prints the parsed NAME line, or fails
```

**SYNOPSIS** — the grammar, in POSIX notation: `[]` optional, `|` alternatives, `...` repeatable. Bold what is typed literally, underline what is replaced.

**DESCRIPTION** — what it does and why, in prose. Not a flag list.

**OPTIONS** — every flag. Short and long forms together on the tag line, description indented beneath.

**EXIT STATUS** — every code you return, and what it means. This is the section scripts read.

**ENVIRONMENT** — variables that change behavior. Include `NO_COLOR` if you honor it.

**FILES** — config and data paths. Use the XDG locations.

**EXAMPLES** — the section users actually read. Lead with the single most common invocation.

**SEE ALSO** — "A comma-separated list of related man pages… ordered by section number and then alphabetically by name. **Do not terminate this list with a period.**"

## Installing

```bash
install -Dm644 pull-all.1 "$PREFIX/share/man/man1/pull-all.1"
mandb -q                                  # refresh the whatis database
```

`$PREFIX/share/man` for a user install (`~/.local`), `/usr/share/man` for system. `man` finds the former automatically via `manpath` when `~/.local/bin` is on `PATH`.

## Verify

```bash
scdoc < page.1.scd > page.1 || echo 'scdoc failed'
man --local-file ./page.1                  # renders?
lexgrog ./page.1                           # NAME line parses?
groff -man -Tutf8 -ww -z page.1            # warnings, no output
```

`groff -z` suppresses output and prints only diagnostics. `-ww` turns on all warnings.
