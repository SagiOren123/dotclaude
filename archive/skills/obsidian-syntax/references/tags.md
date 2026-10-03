# Tags

Source: https://obsidian.md/help/tags

## Creating tags

- Inline: `#` followed by a keyword, e.g. `#meeting`.
- Frontmatter: `tags` property, always formatted as a YAML list:

  ```yaml
  ---
  tags:
    - recipe
    - cooking
  ---
  ```

## Nested tags

Use `/` to create a hierarchy: `#inbox/to-read`, `#inbox/processing`.

- Searching `tag:inbox` matches `#inbox` *and* all nested children like `#inbox/to-read`.
- The Tags view groups nested tags under their parent.
- In Bases, the `hasTag` function matches nested tags too: `file.hasTag("a")` matches both
  `#a` and `#a/b`.

## Tag format rules

Valid characters: letters, numbers, `_`, `-`, `/` (nesting), and common Unicode
(including emojis).

- **Must contain at least one non-numerical character** — `#1984` is invalid, `#y1984` is
  valid.
- **Case-insensitive** — `#tag` and `#TAG` are the same tag; displayed casing in the Tags
  view is whichever variant was created *first*.
- **No blank spaces** — use `camelCase`, `PascalCase`, `snake_case`, or `kebab-case` to
  join words instead.

## Finding notes by tag

- Search plugin: `tag:#meeting` (or `tag:meeting`, without `#`, for the same match).
- Click a tag inline to search for it.
- Tags view (Command palette → "Tags: Show tags") lists all tags for browsing.
