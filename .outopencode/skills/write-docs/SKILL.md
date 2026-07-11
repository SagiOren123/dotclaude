---
name: write-docs
description: Write or refresh a project's documentation — a README, a usage/how-to guide, a reference page, or the one-line blurb a new module needs in an existing index. Use when docs have drifted from the code, when new code needs a doc entry, or when asked to document something. This is about *documents*; for keeping your own replies short, see `brief`.
---

## The one non-negotiable

**Lead with the defining constraint** — the single fact that makes this thing behave differently from the obvious default. "It dispatches lanes in parallel instead of one at a time." "It can review and converse but never touch code." "It's a read-through cache, so a write here doesn't invalidate the upstream."

Every doc produced here states that fact in its first sentence or two, and then says the *next* thing: why it matters, when it doesn't apply, what it's confusable with. A doc that restates its own title in longer words has spent the reader's attention and told them nothing.

## Read the code, not the old docs

Docs drift; the source doesn't. Before writing a line, read what's actually on disk — the files, the exported surface, the flags a `--help` actually prints, the directories a tree diagram claims exist. When the existing doc and the code disagree, the code wins and the doc is the bug. Say so if the gap is interesting; don't silently paper over it.

## Pick the doc type first

Each type has one job, one characteristic failure, and its own rules. Mixing them is what produces the bloated README nobody finishes.

**README** — the entry point and inventory: what this is, what's inside, how to run it. It fails by becoming the manual. Keep every inventory (tree, roster, table) in sync with disk: every file it claims exists, no file it omits. Give each entry the defining-constraint treatment, compressed to a phrase. Point "extending it" at the actual mechanism — the scaffolding script, the generator skill — not at manual steps some tool has since automated.

**Usage guide** — day-to-day operation. It fails by leaving invocation implicit: a reader who can't tell whether something fires automatically will either under- or over-invoke it. So for each concept state three things: how it's invoked, when to reach for it over its nearest sibling, and where the depth lives (point at the reference, don't inline it).

**Reference** — exhaustive and lookup-shaped: every flag, field, endpoint, rule. It fails by becoming prose you must read start-to-finish. State each rule, then justify it — a rule without its reasoning gets ignored the first time it's inconvenient. Split by topic once one file stops being scannable.

**Blurb** — the one or two lines a new item needs in an existing index, tree, table, or changelog. It fails by explaining implementation detail the reader could get by opening the file. Defining constraint, invocation and boundary if they aren't obvious, stop.

Whichever type: don't restate what another surface already prints. Link to the behavior.

## The cut

A line that wouldn't change what the reader does next isn't earning its place. Delete it — including the ones that flatter the project ("robust", "comprehensive", "world-class"), which tell the reader nothing they can act on.
