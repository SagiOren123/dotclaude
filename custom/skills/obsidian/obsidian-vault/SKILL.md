---
name: obsidian-vault
description: Search, create, and manage notes in the Obsidian vault with wikilinks and index notes. Use when user wants to find, create, or organize notes in Obsidian.
---

# Obsidian Vault

## Vault location

`/home/sagi/gitClones/codex/`

Folder layout is documented in the vault's own `README.md` — read it fresh each time rather
than assuming the layout is stable; the vault gets reorganized periodically, and the README
is the source of truth.

## Naming conventions

- **Title case** for all note names
- Use `[[wikilinks]]` for linking between notes
- Index notes aggregate related topics (e.g., `Skills Index.md`)

## Linking

- Use Obsidian `[[wikilinks]]` syntax: `[[Note Title]]`
- Notes link to dependencies/related notes at the bottom
- Index notes are just lists of `[[wikilinks]]`

## Workflows

### Search for notes

```bash
# Search by filename
find "/home/sagi/gitClones/codex/" -name "*.md" | grep -i "keyword"

# Search by content
grep -rl "keyword" "/home/sagi/gitClones/codex/" --include="*.md"
```

Or use Grep/Glob tools directly on the vault path.

### Create a new note

1. Use **Title Case** for filename
2. Write content as a unit of learning
3. Add `[[wikilinks]]` to related notes at the bottom

### Find related notes

Search for `[[Note Title]]` across the vault to find backlinks:

```bash
grep -rl "\\[\\[Note Title\\]\\]" "/home/sagi/gitClones/codex/"
```

### Find index notes

```bash
find "/home/sagi/gitClones/codex/" -name "*Index*"
```
