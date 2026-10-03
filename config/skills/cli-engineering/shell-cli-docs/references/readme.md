# READMEs and Usage Docs

Three layers, three audiences. Do not merge them.

| Layer | Answers | Where |
|---|---|---|
| `--help` | "What are the flags again?" | in the script, mandatory |
| README | "Should I use this? How do I install it?" | repo root |
| man page | "What exactly does `-n` do?" | `share/man/man1/`, optional |

`--help` is the only one that is mandatory. Write it first.

## What a README is for

Someone who has never seen the tool, deciding whether to spend five minutes on it. Not a reference manual — that is the man page.

Order matters. Most READMEs bury the thing the reader wants.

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

**Lead with an example, not a paragraph.** clig.dev: users read the first example and stop.

**Say what it does not do.** "Only immediate subdirectories; does not recurse" saves more time than another paragraph on what it does.

**Show real output.** A three-line transcript beats a description.

## Do not

- Do not paste `--help` output into the README. It goes stale the moment you add a flag, and it answers a question the reader has not asked yet.
- Do not open with badges, a logo, and a table of contents before the reader knows what the tool is.
- Do not document flags twice. Full detail lives in `--help` and the man page. The README shows the two or three that matter.
- Do not write installation instructions you have not run on a clean machine.

## A script index

For a repository of loose scripts rather than one tool, a table is the right shape. Keep the usage column real — it is the only part anyone reads.

```markdown
| Script | Purpose | Usage |
|---|---|---|
| `pull-all` | `git pull --ff-only` on every repo under a directory | `pull-all [dir]` |
| `concat-files` | Concatenate every file under a directory into one | `concat-files [-v] [dir] [out]` |
```

Add a line saying how to add a new one, and what the conventions are — shebang, `chmod +x`, no `.sh` on executables.

## Keeping README and man page in sync

They drift. Two ways to stop it:

**Single-source with pandoc.** Write Markdown, generate the man page:

```bash
pandoc -s -t man README.1.md -o pull-all.1
```

Needs a YAML header (`title`, `section`). The Markdown is then constrained by what makes a sensible man page, which usually makes it a worse README.

**Or keep them separate and test them.** Simpler, and what this package does. Add a check that every flag in `--help` appears in the man page:

```bash
diff <(./pull-all --help | grep -oE '^\s+-[a-zA-Z-]+' | tr -d ' '   | LC_ALL=C sort -u) \
     <(grep -oE '^\*-[a-zA-Z-]+\*' pull-all.1.scd    | tr -d '*'    | LC_ALL=C sort -u)
```

Any divergence is a real bug in one of the two.

`LC_ALL=C` is not optional here. Under a normal locale `sort` ignores case and punctuation, so `-V` lands in a different position on each side and the check reports a divergence that does not exist. Verified.

## Requirements section

State the bash version. `${var,,}`, `mapfile`, and associative arrays need bash 4.0; macOS ships 3.2. List the external commands the script calls — the ones behind `require_command`.

## Exit status belongs in the docs

If a caller is meant to branch on your exit codes, they are part of the interface. Document them in `--help`, in the man page's `EXIT STATUS`, and nowhere else.
