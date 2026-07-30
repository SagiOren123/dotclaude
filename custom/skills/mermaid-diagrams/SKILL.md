---
name: mermaid-diagrams
description: Evidence-traced Mermaid; pick the family by subject shape, not request wording.
disable-model-invocation: true
argument-hint: "What to draw — a path, a subsystem, a defect, or pasted output"
---

**Mandate:** produce Mermaid source traced to reachable evidence. No PNG/SVG/publish.

**Blast radius:** none — fenced Mermaid into chat or working-tree files.

## 1. Read the subject

Open the files, run the command, read the output. Invent nothing that cannot be traced to a file, a line, or a tool result.

**Done when** every node and edge has a source.

## 2. Choose the family

Pick from [reference.md](reference.md) by subject shape, not request wording. Listed families only.

**Checkpoint:** when two families genuinely fit, name your pick and the runner-up, then wait. No answer → draw the pick, label the assumption, offer the other. Do not draw both.

**Done when** the family is stated (or the assumption is labelled after no answer).

## 3. Style for meaning

Colour and shape encode role or state — reference role palette and config fence, on types the reference says support node styling. Prefer a thin outer diagram; add detail only when the ask needs it.

**Done when** every colour and shape answers "what does this mean?", and the diagram is no denser than the ask needs.

## 4. Check

Scan the reference gotchas from memory. Do not install a Mermaid CLI. Label **unrendered** unless the human or host confirms a draw.

**Done when** static check done and diagram confirmed or labelled unrendered.

## 5. Hand over

Mermaid source, the family, and one sentence why. If it needs a paragraph to be understood, redraw first.

## Escape hatch

Abandon when the subject has no reachable source, or is not diagram-shaped — numeric plots want a plotting library; some things are a paragraph.
