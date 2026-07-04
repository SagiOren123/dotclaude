# Links and Embeds

Source: https://obsidian.md/help/links, https://obsidian.md/help/embeds

## Supported internal link formats

- Wikilink: `[[Three laws of motion]]` or `[[Three laws of motion.md]]`
- Markdown: `[Three laws of motion](Three%20laws%20of%20motion.md)` — must be URL-encoded
  (spaces → `%20`)

Both forms are equivalent and resolve to the same note. Obsidian generates wikilinks by
default; disable "Use \[\[Wikilinks\]\]" under Settings → Files and Links to switch the
default to Markdown links (autocomplete via `[[` still works either way).

**Invalid characters in link targets**: `# | ^ : %% [[ ]]` may break a link — avoid them in
filenames.

Non-Markdown file links (images, PDFs, etc.) need the extension in the link:
`[[Figure 1.png]]`. Prefixing with `!` turns any link into an embed.

## Link to a heading

- Same note: `[[#Heading text]]`
- Another note: `[[Note name#Heading text]]`
- Subheading (nested): `[[Note#Heading#Subheading]]`
- Vault-wide heading search: `[[## search term]]`

## Link to a block

A block = a paragraph, quote, list item, etc. Append `#^blockid` to the link target:
`[[2023-01-01#^37066d]]`.

- **Simple paragraph**: block ID goes at the end of the line, preceded by a space:
  `...end of paragraph. ^37066d`
- **Structured blocks** (lists, quotes, callouts, tables): block ID goes on its own line,
  with a blank line before and after. Links to specific parts *within* quotes, callouts,
  and tables are not supported — only whole-block.
- **List items**: the block ID can sit directly under a bullet.
- Human-readable IDs are allowed: `^quote-of-the-day`. IDs may only contain **Latin
  letters, numbers, and dashes** — no spaces.
- Vault-wide block search: `[[^^block]]`.
- Block references are Obsidian-specific and won't resolve outside Obsidian (not portable
  Markdown).

## Custom display text

- Wikilink: `[[Note|Custom name]]`, `[[Note#Heading|Section name]]`
- Markdown: `[Custom name](Note.md)`

Use display text for one-off renaming in a specific place; use an
[alias](https://obsidian.md/help/aliases) if you want to refer to the same note by a
different name consistently throughout the vault.

## Preview a linked file

Requires the Page Preview plugin enabled. Hold `Ctrl`/`Cmd` while hovering a link in
Editing mode to preview its content.

## Embeds (`![[...]]`)

Prefixing any internal link with `!` embeds (transcludes) the target instead of just
linking to it.

| Target | Syntax |
| --- | --- |
| Note (whole) | `![[Note name]]` |
| Note (heading or block) | `![[Note name#Heading]]`, `![[Note#^blockid]]` |
| Image | `![[image.jpg]]`, resize with `![[image.jpg|WIDTHxHEIGHT]]` or `![[image.jpg|WIDTH]]` |
| Externally-hosted image | `![WIDTH](https://.../image.jpg)` |
| Audio | `![[recording.ogg]]` |
| PDF | `![[Document.pdf]]`, open at page N with `![[Document.pdf#page=N]]`, set viewer height with `![[Document.pdf#height=400]]` |
| Canvas | `![[My canvas.canvas]]` — renders shapes only, not card text |
| List (from another note) | give the list a block ID (`^my-list-id` on its own line), then `![[Note#^my-list-id]]` |
| Search results | fenced ` ```query ` code block containing the search string — not supported on Obsidian Publish |
