# Basic Formatting Syntax

Source: https://obsidian.md/help/syntax

## Paragraphs

A blank line separates blocks of text into distinct paragraphs. Multiple adjacent blank
spaces within/between paragraphs collapse into a single space in Reading view — use
`&nbsp;` or `<br>` to prevent collapsing.

### Line breaks

Pressing `Enter` once creates a new line but is treated as a *continuation* of the same
paragraph (standard Markdown soft-wrap behavior). To force a real line break within a
paragraph:

- Add **two trailing spaces** before pressing `Enter`, or
- Use `Shift+Enter`.

Obsidian's **Strict Line Breaks** setting (Settings → Editor) changes this: with it on, a
single `Enter` with no trailing spaces merges the two lines into one; two+ trailing spaces
insert an actual `<br>`; a double `Enter` always creates separate `<p>` paragraphs.

## Headings

`#` through `######` for heading levels 1–6 (space required after the hashes).

## Bold, italic, highlights

| Style | Syntax | Example |
| --- | --- | --- |
| Bold | `** **` or `__ __` | `**Bold text**` |
| Italic | `* *` or `_ _` | `*Italic text*` |
| Strikethrough | `~~ ~~` | `~~Striked out~~` |
| Highlight | `== ==` | `==Highlighted==` |
| Bold + nested italic | `**text _text_ text**` | |
| Bold and italic | `*** ***` or `___ ___` | `***Bold and italic***` |

Force plain text display by escaping with a backslash: `\*\*not bold\*\*`.

## Internal & external links

- Wikilink: `[[Note name]]`
- Markdown: `[Note name](Note%20name.md)` — URL-encode spaces as `%20`
- External: `[Text](https://example.com)`
- External via Obsidian URI: `[Note](obsidian://open?vault=MainVault&file=Note.md)`
- Escape a URL containing spaces by wrapping it in `< >`:
  `[My Note](<obsidian://open?vault=MainVault&file=My Note.md>)`

See [links-and-embeds.md](links-and-embeds.md) for the full link/embed reference.

## External images

`![Alt text](https://example.com/image.jpg)` — add `|WIDTHxHEIGHT` or `|WIDTH` (proportional)
to the alt text to resize: `![Alt|100x145](url)`.

## Quotes

Prefix lines with `>`. Add `[!info]` as the first line to turn a quote into a
[callout](callouts.md).

## Lists

- Unordered: `-`, `*`, or `+` before the text.
- Ordered: `1.` or `1)` — numbering doesn't need to be sequential in the source.
- Use `Shift+Enter` inside a list item to insert a line break without breaking the
  numbering/bullet.
- **Task lists**: `- [ ]` incomplete, `- [x]` complete — any character inside the brackets
  is accepted as "complete" styling.
- **Nesting**: indent with `Tab`; ordered/unordered/task lists can be mixed at different
  nesting levels.

## Horizontal rule

Three or more `*`, `-`, or `_` alone on a line (spaces between the symbols are fine):
`***`, `---`, `___`, `* * *`, etc.

## Code

- **Inline**: single backticks. If the code itself contains a backtick, wrap with double
  backticks: `` ``code with a ` backtick`` ``.
- **Blocks**: fence with three or more backticks or tildes; add a language after the
  opening fence for syntax highlighting (Obsidian uses Prism — Source mode/Live Preview
  don't render PrismJS highlighting).
- Indenting text with `Tab` or 4 spaces also creates a code block.

### Nesting code blocks

When a code block must contain another code block (e.g. documenting how to write one), the
**outer fence must use more fence characters than the inner one**, or a different fence
character entirely (backticks vs tildes). Example: outer fence with 4 backticks, inner
fence with 3.

## Footnotes

```md
This is a simple footnote[^1].

[^1]: This is the referenced text.
[^2]: Add 2 spaces at the start of each new line.
  This lets footnotes span multiple lines.
```

Inline footnotes: `You can also use inline footnotes. ^[This is an inline footnote.]` — the
caret goes *outside* the brackets. Inline footnotes only render in Reading view, not Live
Preview.

## Comments

`%%inline comment%%` or a `%% ... %%` block spanning multiple lines. Comments are visible
only in Editing view — they're stripped from Reading view and Publish output.

## Escaping Markdown syntax

Prefix a special character with `\` to display it literally: `\*`, `\_`, `\#`, `` \` ``,
`\|` (tables), `\~`.

For numbered lists, the backslash goes **before the period**, not the number:
`1\. This won't become a list item.`

## Markdown inside raw HTML

Obsidian does **not** render Markdown syntax inside HTML block elements (`<div>`, `<span>`,
`<table>`, etc.) — this is intentional (parser performance), not a bug. `**bold**` inside a
`<div>` stays literal text.
