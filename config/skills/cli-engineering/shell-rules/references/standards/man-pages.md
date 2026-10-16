# Linux man-pages Conventions

**Read the source locally — it is installed:**

```bash
man 7 man-pages          # conventions: section order, formatting, style
```

Prefer the local page over the web copy. It works offline, matches the tooling on this machine, and is what `man` will render when someone reads the page you write. The [man7.org copy](https://man7.org/linux/man-pages/man7/man-pages.7.html) is the same text, useful only for linking.

Quotations below are transcribed from the local `man 7 man-pages` and `man 7 man`. Anything not in quotes is commentary.

## Section numbers

Verbatim from `man 7 man-pages`, "Sections of the manual pages" — "The manual Sections are traditionally defined as follows".

| § | Name |
|---|---|
| 1 | User commands (Programs) |
| 2 | System calls |
| 3 | Library calls |
| 4 | Special files (devices) |
| 5 | File formats and configuration files |
| 6 | Games |
| 7 | Overview, conventions, and miscellaneous |
| 8 | System management commands |

A shell script goes in section 1. A script only root can usefully run goes in section 8.

## Canonical section order

Quoted from `man-pages(7)`: "The list below shows conventional or suggested sections. Most manual pages should include at least the highlighted sections. Arrange a new manual page so that sections are placed in the order shown in the list."

```
NAME
LIBRARY          [Normally only in Sections 2, 3]
SYNOPSIS
CONFIGURATION    [Normally only in Section 4]
DESCRIPTION
OPTIONS          [Normally only in Sections 1, 8]
PARAMETERS
EXIT STATUS      [Normally only in Sections 1, 8]
RETURN VALUE     [Normally only in Sections 2, 3]
ERRORS           [Typically only in Sections 2, 3]
ENVIRONMENT
FILES
ATTRIBUTES       [Normally only in Sections 2, 3]
VERSIONS         [Normally only in Sections 2, 3]
STANDARDS
HISTORY
NOTES
CAVEATS
BUGS
EXAMPLES
AUTHORS          [Discouraged]
REPORTING BUGS   [Not used in man-pages]
COPYRIGHT        [Not used in man-pages]
SEE ALSO
```

"Where a traditional heading would apply, please use it; this kind of consistency can make the information easier to understand."

## The order that applies to a shell script

Filtering the above to a section 1 command, the sections you will actually write, in order:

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

`EXIT STATUS` comes before `ENVIRONMENT` and `FILES`, and `BUGS` before `EXAMPLES`; hand-written pages often flip both pairs.

No `AUTHORS`: it is marked **[Discouraged]**, and authorship belongs in the source and the repository. No `COMMANDS`: it is not a `man-pages(7)` section at all. For a tool with subcommands, document them under `DESCRIPTION` with `.SS` subsections, or give each subcommand its own page (`git-commit(1)`).

## Required content per section

**NAME** — `man-pages(7)` defers here to `man(7)`, which is strict about it: a section "called 'Name' or 'NAME' must exist, must be the first section after the TH call, and must contain only text of the form

```
topic[, another-topic]... \- summary-description
```

for tools like makewhatis(8) or mandb(8) to index them." In practice `lexgrog`, the parser `mandb` runs, also accepts the plain `-` that scdoc emits (measured, man-db 2.13). What matters is that `lexgrog` parses the line: a `NAME` it cannot read leaves the page invisible to `whatis` and `apropos`.

`man-pages(7)` adds: "All words in this line (including the word immediately following the `"\-"`) should be in lowercase, except where English or technical terminological convention dictates otherwise."

**SYNOPSIS** — the command's grammar, using the POSIX notation from [`posix.md`](posix.md). Optional in `[]`, alternatives with `|`, repeatable with `...`.

**DESCRIPTION** — what it does, not how to invoke it. Prose, not a flag list.

**OPTIONS** — every flag, short and long forms together, each with its own paragraph.

**EXIT STATUS** — what each non-zero code means. See [`exit-codes.md`](exit-codes.md).

**EXAMPLES** — the section users actually read. Lead with the common case.

**SEE ALSO** — "A comma-separated list of related man pages, possibly followed by other related pages or documents. The list should be ordered by section number and then alphabetically by name. **Do not terminate this list with a period.**"
