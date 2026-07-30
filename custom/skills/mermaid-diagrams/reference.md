# Mermaid reference

Mermaid **v11.16.0**. Emit only families listed below (ER is upstream-experimental but in scope).

## Choose by subject shape

Default failure: flowcharting everything.

| The subject is… | Reach for | Keyword |
|---|---|---|
| Control or data moving through steps (subgraphs as lanes when ownership matters) | Flowchart | `flowchart LR` |
| Actors exchanging messages over time | Sequence | `sequenceDiagram` |
| One thing's lifecycle / modes | State | `stateDiagram-v2` |
| Data entities and their relations | ER | `erDiagram` |
| Types, fields, inheritance | Class | `classDiagram` |
| Deployed services / cloud topology, or a layout to **place by hand** | Flowchart or Block | `flowchart TB` / `block` |
| Hierarchy of ideas, or cause categories under a defect (effect at root) | Mindmap | `mindmap` |
| Quantities flowing and splitting | Sankey | `sankey` |
| Items scored on two axes | Quadrant | `quadrantChart` |
| Work over calendar time | Gantt | `gantt` |
| Events in chronological order | Timeline | `timeline` |
| Board state, work in progress | Kanban | `kanban` |
| Branch and merge history | Git graph | `gitGraph` |
| A user's path and how it felt | Journey | `journey` |
| Requirements and their verification | Requirement | `requirementDiagram` |
| Byte/bit layout of a protocol | Packet | `packet` |
| Proportions of a whole (≤6 slices) | Pie | `pie` |
| Numeric series that must live inline in markdown | XY chart | `xychart` |

Otherwise numeric series, distributions, correlations → a plotting library (see skill escape hatch).

## Config

Frontmatter `config`, not `%%{init}%%`:

```
---
config:
  theme: base
  themeVariables:
    primaryColor: '#E7EEF0'
    lineColor: '#6E8189'
---
flowchart LR
  A --> B
```

`themeVariables` only affect `theme: base`. Hex only. Host `securityLevel` can block overrides.

## Role palette

Same role → same colour across diagrams in one document. Apply with `classDef` / `style` on flowchart, block, class, and state; sequence uses `rect` bands and actor/note theme variables. Other families: keyword + structure only — do not invent `classDef`.

| Role | Fill | Stroke | Use for |
|---|---|---|---|
| Process | `#E7EEF0` | `#6E8189` | steps, actors, work states |
| Decision / checkpoint | `#F3E8C8` | `#A67C2A` | branches, human waits, irreversible asks |
| Success / source-of-truth | `#D8E8D8` | `#3D6B4F` | shipped, verified, canonical inputs |
| Error / stop | `#E8D4D4` | `#8B4A4A` | failures, escape, delete, unsafe |

## Gotchas that break renders

- **Frontmatter indent** — keys under `config:` / `themeVariables:` must be indented; unindented `theme:` silently no-ops.
- **`end` in flowcharts** — lowercase `end` as node text terminates a subgraph. Capitalize or quote.
- **Edges into `o…` / `x…` nodes** — `A---oB` is a circle-edge. Use `A--- oB`.
- **Punctuation in labels** — quote: `A["config/*.yaml"]`; `&#35;` for `#`.
- **No external CSS** — use `classDef` / `style` / `linkStyle` in the source.
- **`linkStyle` indexes are positional** — prefer `classDef` on nodes.
