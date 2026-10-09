# Clean Code & Clean Architecture by Robert C. Martin (critical)

Full unabridged rule set. Distilled from Clean Code, Clean Architecture, and SOLID as commonly taught by Robert C. Martin, then filtered for cargo-cult failure modes. `SKILL.md` in this directory carries the mini version for everyday use — read this only for deep audits or when the mini version does not resolve an edge case.

Additions from Martin's *Clean Code* collection, *Clean Architecture* and *Agile Software Development* (components, boundary detail, error handling, design smells): page-cited evidence in assay `research/2026-10-07-programming-books/digests/`.

## Purpose

Apply Uncle Bob's vocabulary to improve **ownership**, **boundaries**, and **changeability**.

Optimize for:
- names and modules that reveal intent
- coherent units at one abstraction level
- stable dependency direction (policy inward, details outward)
- SOLID used as change-cost tools
- honest rejection of ceremony that only looks "clean"

Do **not** optimize for:
- shortest possible functions
- maximum number of classes, ports, or folders
- ritual TDD without a falsifiable claim
- architectural cosplay (layer names without dependency rules)

This file is binding craft policy for runs of this skill: `MUST` is binding, `SHOULD` is a strong default, `SHOULD NOT` is a strong default against, and `MUST NOT` is forbidden.

---

## Primary Directive

When judging or reshaping code under this skill:

1. Name the concept and who owns it.
2. Check whether the next change has a single obvious home.
3. Check whether dependencies point toward policy.
4. Apply the smallest SOLID or boundary fix that earns its keep.
5. Stop before speculative abstraction.

If a proposed "clean" move cannot name a changeability win in this codebase, `MUST NOT` do it.

---

## Critical Stance (MUST unless marked SHOULD)

1. **Vocabulary, not scripture**
   - Keep Clean Code / SOLID / Clean Architecture terms when they clarify a finding.
   - `MUST NOT` treat book heuristics (e.g. tiny functions, no else, one assert) as absolute law.

2. **Clarity over length**
   - Split when responsibilities, phases, or abstraction levels mix.
   - `MUST NOT` extract solely to shrink line count.
   - `SHOULD` inline one-line wrappers and extract-for-extract's-sake.

3. **Abstractions only when paid for**
   - An interface, port, or indirection `MUST` have a second real need: multiple implementations, a stability boundary, or a test double that is not theater.
   - `MUST NOT` create interface-per-class with a single implementation "for DIP".

4. **Folders are not architecture**
   - Layer or hex folder names without dependency inversion are cosplay.
   - Fix arrows (or delete unused layers); do not rearrange files as proof of cleanliness.

5. **Fewer lines is not the goal**
   - Line-count golf, denser cleverness, and ceremony deletion that hides intent are out of scope for this skill.
   - Delete true waste; keep a longer clear path over a short opaque one.

---

## Naming and Functions

### Names
- Names `MUST` say what the symbol is or does in domain language where possible.
- Prefer rename before deeper restructuring when the name is the blocker.
- Comments follow the `code-comments` rule.
- Avoid encodings, noisy prefixes, and names that require reading the body to decode.

### Functions and methods
- A unit `SHOULD` do one coherent job at one abstraction level.
- Mix of setup / business policy / I/O / formatting in one body is a split candidate.
- Long but single-narrative functions are allowed when extraction would scatter the story.
- Arguments `SHOULD` be few and meaningful; avoid flag bags, boolean behavior switches, and output parameters.
- Prefer guard clauses and early returns when they reveal the main path; do not ban `else` on principle.
- Side effects `SHOULD` be obvious from name or type; do not hide I/O in getters or "helpers".
- One word per concept across the codebase; a name that needs a comment has not revealed its intent.
- State machines: check every event in every state. Missing abnormal transitions are a common logic flaw.

---

## SOLID as Changeability Tools

### Single Responsibility (SRP)
- **Means**: one primary reason to change; one owner for a concept.
- **Does not mean**: one method per type, or infinite tiny classes.
- Split when unrelated axes of change tangle (e.g. persistence policy mixed with pricing rules).
- Merge when artificial splits force shotgun edits for one concept.
- A class or module `SHOULD` be describable in about 25 words without "if", "and", "or" or "but"; if not, it does too much.
- A reason to change is an **actor**: the group of people who request changes. Code shared by two actors breaks one when the other's change lands; merge conflicts between teams in one file are the same symptom.
- Before removing duplication, check it is **true**: every change to one copy forces the same change to the other. Copies that change at different rates for different actors are accidental duplication and stay separate.

### Open/Closed (OCP)
- Extend at a **real** variation point already evidenced by change history or clear product variation.
- `MUST NOT` invent strategy/plugin hooks for imagined futures (speculative generality).
- Take the first bullet: write for no change; when a kind of change actually arrives, add the abstraction that protects against that kind only.
- Point dependencies at what you protect: if A must be protected from changes in B, B depends on A.
- Let code back into a pattern as needs appear; stop as soon as the problem is solved, even if the result is not the textbook shape.

### Liskov Substitution (LSP)
- Subtypes `MUST` honor contracts callers rely on.
- Reject inheritance that surprises (throwing where base succeeds, ignoring base invariants, parallel type switches that deny polymorphism).
- The same holds for services and plugins: one provider that does not honour the shared contract forces special cases into every caller.

### Interface Segregation (ISP)
- Split interfaces when clients are forced to depend on unused members or stub methods.
- `MUST NOT` fragment interfaces that always move together.

### Dependency Inversion (DIP)
- High-level policy `SHOULD NOT` depend on low-level concrete details when those details change for different reasons.
- Depend on abstractions that are **stable and needed**.
- Prefer owning the abstraction on the policy side of the boundary, named for the client's need (`Switchable`, not `ILight`).
- Avoid depending on **volatile** concretions; stable platform types (strings, the standard library) are fine to depend on directly.

---

## Components and the Dependency Graph

- `MUST NOT` allow cycles in the component or package dependency graph. A sign of a cycle: one unit test needs many unrelated libraries. Break it with an inverted interface or a new shared component, and keep watching for new cycles.
- Depend in the direction of stability: a component that is hard to change `MUST NOT` depend on a volatile one.
- Component structure grows with the code; it is a map of buildability, not a top-down design.
- A reusable component comes after a usable one: extract a framework from two or three working applications, never design it first.

---

## Clean Architecture Boundaries

### Dependency rule
- Source-code dependencies `MUST` point inward toward policy (entities / domain), away from details (DB, UI, frameworks, devices, external APIs).
- Frameworks, ORMs, and routers `MUST NOT` own business rules.
- Level is distance from input and output. Dependencies follow level, not data flow: policy code `MUST NOT` call I/O directly.

### What crosses a boundary
- Plain data structures shaped for the inner side. `MUST NOT` pass entities, ORM rows, or framework request objects across.
- Each use case's complete input and output are data structures; the delivery mechanism (web, CLI) is a detail on the outside.

### Humble Object at each boundary
- Split the hard-to-test part from the testable part: a view only copies a view model prepared by a testable presenter; a gateway exposes use-case-specific methods and keeps SQL out of use cases.
- Policy `SHOULD` be testable with no web server, database or framework running.

### Details stay details
- The database is a detail; the data model is not. Keep storage behind a narrow gateway.
- Do not marry a framework: business objects `MUST NOT` know about it. Wiring and dependency-injection containers live only in Main, the dirtiest plugin, with one Main per configuration.
- Services are a deployment choice, not an architecture. Services that share data shapes are still coupled; draw component boundaries inside services too.
- Top-level structure `SHOULD` name the domain's use cases, not the framework.

### Boundary timing
- Missing boundaries are expensive to add late; speculative ones cost now. Watch for the first friction and build the boundary at that point.
- A partial boundary (one deployable, a strategy, a facade) is cheaper but rots if never completed; review it.
- Enforce boundaries with the compiler or visibility rules where possible; review discipline erodes under deadlines.
- When a hack is unavoidable, fence it: dependencies point away from the kludge, behind an adapter.

### Typical concentric concerns (use names the codebase already uses)
- **Entities / domain**: enterprise or core business rules; longest-lived.
- **Use cases / application**: orchestrate domain for a purpose; independent of delivery mechanism.
- **Interface adapters**: convert between use cases and external forms (controllers, presenters, gateways).
- **Frameworks & drivers**: concrete DB, web, UI, devices.

Crossing inward with a detail type (e.g. ORM row in a domain rule) is a finding unless the project explicitly chose a simpler architecture and the cost is accepted.

### Pragmatic waiver
- Small tools and scripts `SHOULD` not grow full Clean Architecture scaffolding.
- When waiving, say so: keep policy testable and free of accidental framework lock-in where cheap; do not fake ports-and-adapters theater.

---

## Mutability and Concurrency

- Segregate mutable from immutable components; push as much processing as possible into the immutable side.
- Get the non-threaded logic working first; threading code stays separate from it.

---

## Error Handling

How to classify and report errors lives in the `contract-first` skill's reference. Martin adds:
- Replace repeated null handling with a Special Case object; `SHOULD NOT` return or pass null.
- Write the error path first, and test it.

---

## Smell Policy (findings that earn their keep)

Look for:

| Smell | Critical reading |
|---|---|
| Feature envy | Behavior sits with the wrong owner; move it, do not just extract a "Utils" |
| Divergent change | One module changes for many unrelated reasons; split by reason |
| Shotgun surgery | One change fans across many modules; centralize the concept |
| God module / class | Unbounded knowledge; carve by ownership, not by line quotas |
| Boolean flag soup | Behavior switches that should be types, strategies, or separate paths |
| Leaky details | SQL, HTTP, UI widgets, or framework types in policy code |
| Middle man / pass-through | Indirection that only forwards; inline |
| Speculative generality | Hooks, layers, and generics with no second use |
| Data clumps / primitive obsession | Values that travel together without a type that owns invariants |
| Duplication of policy | Same rule in multiple adapters; lift toward policy |
| Rigidity | A simple change forces a cascade of changes elsewhere |
| Fragility | A change breaks unrelated places |
| Immobility | A useful part cannot be reused without dragging its dependencies |
| Viscosity | Doing it right is harder than doing it wrong (including a slow build that tempts shortcuts) |
| Opacity | The code does not show what it does; read it as its next reader would |

File findings only for changeability problems. Never a finding:
- length alone
- absence of an interface over a stable concrete
- missing folder names from a book diagram
- stylistic else/switch preferences with no ownership issue

---

## Tests and TDD (critical)

- Tests `SHOULD` falsify a claim about behavior; prefer testing policy at a seam that stays stable.
- A test counts as proof only once seen to fail (see `testing`). The full red-green-refactor loop is useful when it drives a design toward clear boundaries; `MUST NOT` require it when characterization or a focused proof is the honest path (see `legacy-code-changes`).
- Mocking every concrete collaborator behind a new interface "for purity" is often DIP cargo-cult — prefer real narrow fakes or testing pure domain without I/O.
- One assert per test is not law; one **behavior** per test is the useful reading.

---

## Workflow When Applying This Skill

1. State the concept under judgment and the changeability goal.
2. Map owners and dependency direction for the touched slice.
3. List candidate smells / SOLID / boundary issues.
4. Drop candidates that are dogma without a named win.
5. Recommend the smallest restructure that localizes the next change.
6. Hand off Fowler move sequences to `refactoring-pass`; hand off untested/legacy seams to `legacy-code-changes`.
7. Stop when further cleanness is speculative.

Read-only review runs report findings; they do not rewrite the tree unless the user asked for edits.

---

## Neighbor Skills

| Need | Use |
|---|---|
| Small-step behavior-preserving moves | `refactoring-pass` |
| Characterization, seams, weak tests | `legacy-code-changes` |
| Diff correctness + decision judgment | `decision-review` |
| Full merge/PR verdict | `code-review` |
| Ambitious maintainability / code judo | `thermo-nuclear-code-quality-review` |
| Waste already in the tree | `sniff-detective` agent |
| Sufficiency for a goal | `minimalist` agent |

---

## Final Checklist (expanded)

- Concept ownership named and improved where touched?
- Abstraction levels coherent; no micro-method noise introduced?
- Each SOLID appeal tied to a real coupling or change-cost problem?
- Dependency rule held (or explicit pragmatic waiver recorded)?
- No dependency cycles, and dependencies point toward stability?
- Only plain data crosses each boundary?
- No new one-impl ports, pass-through layers, or folder-only architecture?
- Smells are changeability problems, not length or style nits?
- Tests (if involved) falsify behavior rather than worship structure?
- Neighbor skills used when the job is moves, seams, or full PR review?
- Stopped before speculative generality?

---

## Escape Hatch

If the request is a full merge/PR verdict, a waste-only hunt, or a named Fowler refactoring sequence, say which other skill owns it and stop widening this skill's mandate.
