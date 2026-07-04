# Callouts

Source: https://obsidian.md/help/callouts

Callouts wrap content in a styled box without breaking reading flow. Create one by adding
`[!type]` to the first line of a blockquote:

```md
> [!info] Here's a callout title
> Here's a callout block.
> It supports **Markdown**, [[Internal links|Wikilinks]], and ![[Embeds]]!
```

The type identifier is case-insensitive. An unrecognized type silently falls back to the
default `note` styling rather than erroring.

## Custom titles

Text after the type identifier becomes the title (default title is the type in title
case):

```md
> [!tip] Callouts can have custom titles
> Body text.
```

Omit the body entirely for a title-only callout: `> [!tip] Title-only callout`.

## Foldable callouts

Add `+` (default expanded) or `-` (default collapsed) directly after the type identifier:

```md
> [!faq]- Are callouts foldable?
> Yes! Contents hide when collapsed.
```

## Nested callouts

Nest by adding additional `>` levels:

```md
> [!question] Can callouts be nested?
> > [!todo] Yes!, they can.
> > > [!example] Multiple layers work too.
```

## Custom callouts (CSS)

Community plugins/CSS snippets can define new types or override defaults:

```css
.callout[data-callout="custom-question-type"] {
    --callout-color: 0, 0, 0;      /* R, G, B — background color */
    --callout-icon: lucide-alert-circle;  /* icon ID from lucide.dev, or an inline <svg> */
}
```

`data-callout` is the type identifier used as `[!custom-question-type]`.

## Supported types and aliases

Any of these can replace `info` in `[!info]`. Right-click a callout in Live Preview to
change its type interactively.

| Type | Aliases |
| --- | --- |
| `note` | (default fallback for unrecognized types) |
| `abstract` | `summary`, `tldr` |
| `info` | |
| `todo` | |
| `tip` | `hint`, `important` |
| `success` | `check`, `done` |
| `question` | `help`, `faq` |
| `warning` | `caution`, `attention` |
| `failure` | `fail`, `missing` |
| `danger` | `error` |
| `bug` | |
| `example` | |
| `quote` | `cite` |
