# Man Pages and READMEs

Three layers, three audiences. Keep them separate.

| Layer | Answers | Where | Required |
|---|---|---|---|
| `--help` | "What are the flags again?" | in the script | **Yes** — GNU mandates it |
| README | "Should I use this? How do I install it?" | repo root | In practice |
| man page | "What exactly does `-n` do?" | `share/man/man1/` | No |

**Write `--help` first; a man page never replaces it.** A tool with a beautiful man page and no `--help` is broken. What `--help` must contain: [help-usage.md](help-usage.md).

## Man pages

### Which section

| § | For |
|---|---|
| 1 | User commands — where a shell script belongs |
| 8 | System management commands — a script only root can usefully run |

The other sections are for system calls, library functions, devices, file formats, games, and overviews.

### Source format: scdoc

Write `scdoc`, not raw roff. It is a small, readable markup that compiles to `man(7)` roff. It reads stdin, writes stdout, and has no options.

```bash
scdoc < pull-all.1.scd > pull-all.1
man --local-file ./pull-all.1        # preview without installing
```

Start from `templates/manpage.scd`: a complete, compiling page for a real tool, with every section-1 section in `man-pages(7)` order. `examples/pull-all.1` is its compiled output. The canonical order, and why there is no `AUTHORS` or `COMMANDS` section: [standards/man-pages.md](standards/man-pages.md).

```
pull-all(1)                          ← first line: name(section). Required.

# NAME                               ← # is a section heading (.SH)

pull-all - pull every git repository under a directory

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

Two scdoc rules that bite, both measured:

- **Indentation must be tabs.** Spaces give `Error at 6:1: Tabs are required for indentation`.
- **The `name(section)` first line is mandatory.** Without it scdoc refuses the input.

Escape a literal `*` or `_` with a backslash.

Alternative: `pandoc -s -t man pull-all.1.md -o pull-all.1`. It needs a YAML header (`title`, `section`), it is a heavier dependency, and the roff it emits is noisier. Prefer scdoc; use pandoc when the README and the man page must share one source.

### Section by section

**NAME** — exactly one line: `name - one-line description`. `man(7)` prescribes `topic \- summary-description`, "for tools like makewhatis(8) or mandb(8) to index them". `lexgrog`, the parser `mandb` uses, also accepts the plain `-` that scdoc emits (measured, man-db 2.13). Write `\-` when hand-writing roff, and check either form with `lexgrog` rather than by eye.

**SYNOPSIS** — the grammar, in POSIX notation: `[]` optional, `|` alternatives, `...` repeatable. Bold what is typed literally, underline what is replaced.

**DESCRIPTION** — what it does and why, in prose. Not a flag list. Subcommands go here as `##` subsections, or each gets its own page (`git-commit(1)`).

**OPTIONS** — every flag. Short and long forms together on the tag line, description indented beneath.

**EXIT STATUS** — every code you return, and what it means. This is the section scripts read.

**ENVIRONMENT** — variables that change behavior. Include `NO_COLOR` if you honor it.

**FILES** — config and data paths. Use the XDG locations.

**EXAMPLES** — the section users actually read. Lead with the single most common invocation.

**SEE ALSO** — comma-separated, ordered by section then name, with no trailing period.

### Verify, don't eyeball

```bash
scdoc < page.1.scd > page.1        # compiles?
groff -man -Tutf8 -ww -z page.1    # all warnings, no output: empty means clean
lexgrog ./page.1                   # NAME line parses, as mandb will parse it
man --local-file ./page.1          # renders?
```

If `lexgrog` cannot read your `NAME` line, `whatis` and `apropos` cannot find the page.

### Installing

```bash
install -Dm644 pull-all.1 "$PREFIX/share/man/man1/pull-all.1"
mandb -q                                  # refresh the whatis database
```

`$PREFIX/share/man` for a user install (`~/.local`), `/usr/share/man` for system. `man` finds the former through `manpath` when `~/.local/bin` is on `PATH`.

## READMEs

A README is for someone who has never seen the tool, deciding whether to spend five minutes on it. Not a reference manual — that is the man page. Put first what the reader wants first:

```markdown
# pull-all

One sentence: pull every git repository under a directory.

## Install

    git clone … && cd pull-all && ./install --prefix ~/.local

## Usage

    pull-all              # pull everything under .
    pull-all --dry-run    # show what would happen
    pull-all ~/src        # pull everything under ~/src

## Why

Two or three sentences on the problem it solves, and when *not* to use it.

## Options

Only the flags a reader needs to get started. Point at `--help` and the
man page for the full list.

## Requirements

bash 4.0+, git.
```

- **Lead with an example, not a paragraph.** clig.dev, of help text: "Users tend to use examples over other forms of documentation."
- **Say what it does not do.** "Only immediate subdirectories; does not recurse" saves more time than another paragraph on what it does.
- **Show real output.** A three-line transcript beats a description.
- **Show the two or three flags that matter.** The full list lives in `--help` and the man page; pasting `--help` output goes stale on the next flag.
- **Open with what the tool is**, before any badges, logo, or table of contents.
- **Install instructions you have run on a clean machine**, and only those.
- **Requirements:** the bash version (`${var,,}`, `mapfile`, and associative arrays need 4.0; macOS ships 3.2) and the external commands behind `require_command`.

For a repository of loose scripts rather than one tool, a table is the right shape. Keep the usage column real: it is the only part anyone reads.

```markdown
| Script | Purpose | Usage |
|---|---|---|
| `pull-all` | `git pull --ff-only` on every repo under a directory | `pull-all [dir]` |
| `concat-files` | Concatenate every file under a directory into one | `concat-files [-v] [dir] [out]` |
```

Add a line saying how to add a new one, and what the conventions are: shebang, `chmod +x`, no `.sh` on executables.

## Keeping the layers in sync

Exit codes a caller branches on are part of the interface: document them in `--help` and in the man page's `EXIT STATUS`, and nowhere else.

`--help` and the man page drift. Check that every flag in one appears in the other:

```bash
# Every -x and --long token on a line, but not the hyphen inside a word like machine-readable.
flags() { grep -oE -- '(^|[^[:alnum:]-])--?[[:alpha:]][[:alnum:]-]*' | grep -oE -- '--?[[:alpha:]][[:alnum:]-]*' | LC_ALL=C sort -u; }
diff <(./tool --help | grep -E '^[[:space:]]+-' | flags) \
     <(grep -E '^\*-' tool.1.scd | flags)
```

It compares every flag on an option line, so `-q, --quiet, --silent` checks all three. Any divergence is a real bug in one of the two. `LC_ALL=C` is required: under a normal locale `sort` ignores punctuation, so `-V` lands in a different position on each side and the check reports a divergence that is not there.

The other way to stop drift is one Markdown source compiled by pandoc. The Markdown is then constrained by what makes a sensible man page, which usually makes it a worse README.
