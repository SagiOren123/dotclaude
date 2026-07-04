---
name: obsidian-syntax
description: |
  Write and audit Obsidian Flavored Markdown (OFM) syntax correctly — wikilinks, embeds,
  callouts, tags, block references, tables, Mermaid diagrams, MathJax, footnotes, and
  comments. Use when creating or editing notes in an Obsidian vault, converting notes from
  another Markdown flavor into Obsidian's, or reviewing existing vault content for syntax
  errors (invalid tags, broken links, malformed callouts, wrong escaping). Source:
  https://obsidian.md/help/syntax
---

Obsidian Flavored Markdown (OFM) is CommonMark + GitHub Flavored Markdown + a set of
Obsidian-specific extensions. The extensions below are what most often get written wrong
because they aren't part of standard Markdown and won't render outside Obsidian.

## Quick reference — Obsidian-specific extensions

| Syntax | Meaning | Standard Markdown equivalent |
| --- | --- | --- |
| `[[Note name]]` | Wikilink (internal link) | `[Note name](Note%20name.md)` |
| `[[Note name\|Display]]` | Wikilink with custom display text | `[Display](Note%20name.md)` |
| `![[Note name]]` | Embed a note/image/PDF/audio/canvas | no equivalent |
| `[[Note#Heading]]` | Link to a heading | no equivalent |
| `[[Note#^blockid]]` | Link to a block | no equivalent |
| `^blockid` | Define a block reference (end of line/block) | no equivalent |
| `#tag`, `#parent/child` | Tag (nested with `/`) | no equivalent |
| `==highlight==` | Highlighted text | no equivalent (renders as `<mark>`) |
| `%%comment%%` | Comment, hidden outside Editing view | HTML `<!-- comment -->` (always hidden) |
| `> [!type] Title` | Callout | blockquote `>` only |
| `$inline$` / `$$block$$` | MathJax/LaTeX math | no equivalent |
| ` ```mermaid ` code block | Diagram | no equivalent |

Everything else (headings, bold/italic, lists, task lists, tables, code blocks,
footnotes, horizontal rules) follows CommonMark/GFM — see
[references/basic-formatting.md](references/basic-formatting.md) if unsure of exact syntax.

## Where to look

- **Paragraphs, line breaks, headings, bold/italic/strikethrough/highlight, quotes, lists,
  task lists, horizontal rules, code blocks (incl. nesting), footnotes, comments, escaping**
  → [references/basic-formatting.md](references/basic-formatting.md)
- **Tables, Mermaid diagrams, MathJax/LaTeX math** →
  [references/advanced-formatting.md](references/advanced-formatting.md)
- **Wikilinks vs Markdown links, heading/block links, display text, embedding notes/images/
  audio/PDF/canvas/lists/search results** →
  [references/links-and-embeds.md](references/links-and-embeds.md)
- **Callout syntax, all 12 built-in types + aliases, foldable/nested callouts, custom
  callouts via CSS** → [references/callouts.md](references/callouts.md)
- **Tag syntax, nesting, valid characters, case sensitivity** →
  [references/tags.md](references/tags.md)

## Writing new content

1. Prefer wikilinks (`[[Note]]`) over Markdown links for internal links — it's Obsidian's
   default and what most vaults use, unless the vault has "Use [[Wikilinks]]" disabled in
   Settings → Files and Links (check for a heavy presence of `[Text](path.md)` links in
   existing notes as a signal it's disabled).
2. Use `![[...]]` (embed) vs `[[...]]` (link) deliberately — an extra `!` transcludes the
   target's content inline instead of just linking to it.
3. Reach for a callout (`> [!type]`) instead of a plain blockquote when the content is an
   aside, warning, or note that shouldn't break the reading flow.
4. Use the `tags:` YAML list in frontmatter for a note's primary topics; use inline `#tag`
   for in-context/ad-hoc tagging.
5. Wrap prose lines at 100 characters — if a line would exceed that, break it onto a new
   line at a natural point (end of clause/sentence). This is a soft break for source
   readability only: CommonMark joins single newlines within a paragraph as a space when
   rendered, so wrapping doesn't change how the note looks in Obsidian. Don't confuse it
   with a hard line break (trailing two spaces or `\`), which forces a visible line break.

## Auditing existing content — common mistakes to check for

- **Invalid tag**: tags that are purely numeric (`#1984`) are not valid tags — must contain
  at least one non-numerical character. Tags cannot contain blank spaces; expect
  `camelCase`, `PascalCase`, `snake_case`, or `kebab-case` instead.
- **Invalid link characters**: internal link targets containing `# | ^ : [[ ]]` may break —
  flag file/note names containing these.
- **Un-escaped vertical bars in tables**: a `|` inside a table cell (e.g. from a wikilink
  alias `[[Note|Alias]]` or a resized embed `![[img.png|200]]`) must be escaped as `\|` or it
  will be misread as a column separator.
- **Markdown not rendering inside raw HTML blocks**: Obsidian does not process Markdown
  syntax (`**bold**`, code spans, etc.) inside HTML tags like `<div>` or `<table>` — this is
  intentional, not a bug, when auditing notes that mix HTML and Markdown.
  See [references/basic-formatting.md](references/basic-formatting.md) for details.
- **Numbered-list escaping**: to stop `1.` from becoming a list item, the backslash goes
  before the period (`1\.`), not before the number.
- **Nested code fences**: the outer fence must use *more* backticks/tildes than any fence
  nested inside it, or a different fence character — a common source of broken rendering
  when documenting code blocks inside code blocks.
- **Block ID rules**: block references (`^id`) may only contain Latin letters, numbers, and
  dashes — no spaces or other punctuation.
- **Callout type unknown**: an unrecognized `[!type]` silently falls back to the default
  `note` style rather than erroring — check the type against
  [references/callouts.md](references/callouts.md)'s supported list (or its aliases) if a
  callout isn't rendering the expected color/icon.
- **Overlong prose lines**: a paragraph line exceeding 100 characters should be wrapped onto
  a new line (soft break) — flag walls of unwrapped text when auditing existing notes.
