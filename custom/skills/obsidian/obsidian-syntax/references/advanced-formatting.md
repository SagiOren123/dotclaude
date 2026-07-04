# Advanced Formatting Syntax

Source: https://obsidian.md/help/advanced-syntax

## Tables

Vertical bars (`|`) separate columns, hyphens (`-`) in the second row define headers. Outer
bars are optional but recommended:

```md
| First name | Last name |
| ---------- | --------- |
| Max        | Planck    |
```

Cells don't need alignment; the header row needs at least two hyphens per column
(`--` minimum). [Basic formatting](basic-formatting.md) syntax works inside cells.

**Escaping**: a literal `|` inside a cell (e.g. a wikilink alias `[[Note|Alias]]` or a
resized embed `![[img.png|200]]`) must be escaped as `\|` or it splits the column.

**Alignment**: add `:` to the header separator — `:--` left, `:--:` center, `--:` right.

In Live Preview, right-click a table to add/delete/sort/move rows and columns via the
context menu, or use the *Insert Table* command.

## Diagrams (Mermaid)

Fence a `mermaid` code block to render flowcharts, sequence diagrams, timelines, etc.:

````md
```mermaid
sequenceDiagram
    Alice->>+John: Hello John, how are you?
    John-->>-Alice: Hi Alice, I can hear you!
```
````

### Linking notes from a diagram

Attach the `internal-link` class to a node to make it a clickable internal link:

```mermaid
graph TD
Biology --> Chemistry
class Biology,Chemistry internal-link;
```

Diagram-based internal links do **not** appear in Graph view. Note names with special
characters must be quoted: `class "⨳ special character" internal-link`.

## Math (MathJax / LaTeX)

- Block: wrap in `$$ ... $$`.
- Inline: wrap in `$ ... $`, e.g. `This is inline math $e^{2i\pi} = 1$.`

Uses MathJax + LaTeX notation; supported package list is at the MathJax docs, not something
Obsidian extends independently.
