---
name: shell-cli-docs
description: Write a man page, a README, or usage documentation for a shell script or CLI tool. Produces a man(1) page via scdoc or pandoc with the canonical man-pages(7) section order (NAME, SYNOPSIS, DESCRIPTION, OPTIONS, EXIT STATUS, ENVIRONMENT, FILES, BUGS, EXAMPLES, SEE ALSO), plus README and usage docs. Use when asked to document a script, write a man page, write a README for a CLI tool, or add usage documentation.
---

# Shell / CLI Documentation

Three layers, three audiences:

| Layer | Answers | Mandatory? |
|---|---|---|
| `--help` | "What are the flags again?" | **Yes** — GNU requires it |
| README | "Should I use this? How do I install it?" | Practically |
| man page | "What exactly does `-n` do?" | No |

**`--help` comes first, and a man page never replaces it.** A tool with a beautiful man page and no `--help` is broken. If the script has no `--help` yet, stop and use `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-authoring/` (see `references/help-usage.md` there).

## Man pages

Write `scdoc`, compile to roff. `scdoc` reads stdin, writes stdout, has no options.

```bash
scdoc < pull-all.1.scd > pull-all.1
man --local-file ./pull-all.1        # preview without installing
```

Start from `templates/manpage.scd`. It is a complete, compiling page for a real tool, with every section in `man-pages(7)` order. `examples/pull-all.1` is its compiled output.

Two scdoc rules that will bite you, both measured:

- **Indentation must be tabs.** Spaces give `Error at 6:1: Tabs are required for indentation`.
- **The `name(section)` first line is mandatory.** Without it scdoc refuses the input.

## Section order

`man-pages(7)` order, for a section 1 command:

```
NAME  SYNOPSIS  DESCRIPTION  OPTIONS  EXIT STATUS
ENVIRONMENT  FILES  NOTES  CAVEATS  BUGS  EXAMPLES  SEE ALSO
```

`EXIT STATUS` before `ENVIRONMENT` before `FILES`. `BUGS` before `EXAMPLES`. Most hand-written pages get both pairs backwards, and so does the build spec this package came from.

No `AUTHORS` — `man-pages(7)` marks it **[Discouraged]**. No `COMMANDS` — it is not a section; put subcommands under `DESCRIPTION` with `##`, or give each its own page.

`SEE ALSO` is comma-separated, ordered by section then name, and **does not end with a period**.

## Verify, don't eyeball

```bash
scdoc < page.1.scd > page.1                  # compiles?
groff -man -Tutf8 -ww -z page.1              # warnings; empty output = clean
lexgrog ./page.1                             # NAME line parses (this is what mandb runs)
man --local-file ./page.1                    # renders?
```

`lexgrog` is the parser `mandb` uses to build `whatis`/`apropos`. If it cannot read your `NAME` line, your page is unfindable.

## Keeping `--help` and the man page in sync

They drift. Check it:

```bash
diff <(./tool --help | grep -oE '^\s+-[a-zA-Z-]+' | tr -d ' ' | LC_ALL=C sort -u) \
     <(grep -oE '^\*-[a-zA-Z-]+\*' tool.1.scd    | tr -d '*'  | LC_ALL=C sort -u)
```

`LC_ALL=C` is required. Without it `sort` ignores punctuation and the two sides order `-V` differently, reporting a divergence that is not there.

## READMEs

Lead with an example. Say what the tool does **not** do. Do not paste `--help` output — it goes stale on the next flag. See `references/readme.md`.

## Files

| Path | What |
|---|---|
| `templates/manpage.scd` | Complete scdoc page, correct section order, compiles clean |
| `examples/pull-all.1` | Its compiled roff output |
| `references/man-page.md` | scdoc syntax, section-by-section requirements, installing |
| `references/readme.md` | README structure, the three layers, sync checking |

The canonical section list and numbering are in `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-reference/references/man-pages.md`, transcribed from the locally installed `man 7 man-pages`.

## Installing

```bash
install -Dm644 pull-all.1 "$PREFIX/share/man/man1/pull-all.1"
mandb -q
```
