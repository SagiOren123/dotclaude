---
name: clean-code
description: >-
  Critical Uncle Bob — SOLID, Clean Code smells, and Clean Architecture
  boundaries without cargo-cult. Use for Uncle Bob, Robert C. Martin, SOLID,
  Clean Code, or Clean Architecture judgment; use refactoring-pass for Fowler
  moves and legacy-code-changes when tests/seams are the blocker.
---

# OBEY Clean Code & Clean Architecture by Robert C. Martin (critical)

## Primary bias to correct

Treat Clean Code vocabulary as tools for ownership, boundaries, and changeability — not as dogma. Reject micro-functions, speculative interfaces, layer theater, and "fewer lines = better" when they worsen clarity or force premature abstraction.

## Decision rules

- Make names reveal intent. Prefer a precise name over a comment that restates the code; rename when a bad name blocks understanding before extracting further.
- Keep a function coherent and at one abstraction level. Split when it mixes phases, responsibilities, or levels — not because it exceeds an arbitrary line count. Inline extracts that only add ceremony.
- Apply SOLID as changeability tools, not checklists:
  - **SRP**: one reason to change / one owner for a concept — not "one method per class".
  - **OCP**: extend at a real variation point; do not invent hooks for imagined futures.
  - **LSP**: subtypes must honor the contract callers already rely on; do not weaken preconditions or surprise postconditions.
  - **ISP**: split fat interfaces only when clients are forced to depend on unused surface.
  - **DIP**: policy depends on abstractions you actually need; do not wrap every concrete collaborator in a one-impl interface.
- Keep business policy inward and details (DB, UI, frameworks, transport, I/O) outward. Dependency arrows point toward policy; frameworks do not own domain rules.
- Separate use-case/application orchestration from entities/domain rules and from adapters. Crossing those lines needs a reason, not a folder name.
- Flag smells that hurt change: feature envy, divergent change, shotgun surgery, god modules, boolean flag soups, leaky persistence/UI details in policy, duplicated policy across adapters.
- Prefer the simplest structure that localizes the next change. Delete pass-through layers, identity wrappers, and unused hierarchies.
- Reject cargo-cult: extract-for-extract's-sake, interface-per-class with one implementation, Clean Architecture folder cosplay with no dependency rule, TDD theater without a falsifiable claim, line-count golf disguised as design.
- Stop when ownership is clearer, the next change has an obvious home, and further "cleanness" would be speculative ceremony.

## Trigger rules

- When the user asks for Uncle Bob, Clean Code, SOLID, or Clean Architecture judgment, apply this skill.
- When judging whether a module has the right responsibilities or dependencies, use this skill; when applying named Fowler moves in small steps, use `refactoring-pass`.
- When tests are weak or seams are blocked, use `legacy-code-changes` before redesigning toward cleaner boundaries.
- When a function is "too long" only by length, ask whether levels or responsibilities mix; leave a long coherent narrative alone.
- When someone proposes an interface or port, require a second real implementation, a test double that earns its keep, or a stability boundary — otherwise keep the concrete type.
- When layer folders appear without inverted dependencies, fix the arrows (or delete the theater) rather than renaming directories.
- When a change fans out across many modules for one concept, centralize ownership (SRP / divergent change) instead of adding more adapters.
- When tempted to "make it Clean", name the changeability win; if you cannot, do not restructure.

## Final checklist

- Names and owners clearer for the concepts touched?
- Functions coherent at one abstraction level (not merely shorter)?
- SOLID applied only where it reduces real coupling or change cost?
- Policy free of framework/persistence/UI details; dependencies point inward?
- No new one-impl interfaces, pass-through layers, or folder-only architecture?
- Cargo-cult length, extract, or TDD theater rejected?
- Stopped before speculative generality?

See [reference.md](reference.md) for the full unabridged rule set.
