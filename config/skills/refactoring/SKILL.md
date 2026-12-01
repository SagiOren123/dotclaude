---
name: refactoring
description: Fowler-style refactoring in small behavior-preserving steps, and Feathers-style legacy changes (characterization tests and seams before redesign). Use for a refactoring pass, cleanup around a change, structural friction, or changing code whose behavior is unclear, whose tests are weak or missing, or whose seams are blocked.
---

# Refactoring and legacy changes

Refactoring is behavior-preserving design work in small steps. Code without trustworthy tests is legacy code: gain control of it before improving its design. Do not turn cleanup into a rewrite, a hidden feature change, or speculative architecture.

Pick the loop by the tests around the change:

- **Trustworthy tests:** the [refactoring loop](#refactoring-loop).
- **Behavior unclear, tests weak or missing, or a dependency blocks testing:** the [legacy loop](#legacy-loop) first, then the refactoring loop once tests exist.

## Both loops

- Preserve observable behavior during refactoring. Keep behavior changes, structural refactorings, and cleanup separate, and never disguise a feature, migration, or redesign as cleanup. Group related refactorings. When a patch mixes intents or code motion makes review hard, split it unless context makes that impractical; avoid giant patches that rename, move, redesign, and change logic together.
- Work in small, reversible, buildable, testable, reviewable steps, and verify each. Split a patch when it is too large to reason about locally. Do not check in exploratory restructuring used only for understanding.
- Do not start with a rewrite or module-wide cleanup unless that is explicitly required or clearly safer. When a rewrite or heroic cleanup tempts, choose the smallest next step (sprout, wrap, seam, characterization, or behavior-preserving refactoring) that recovers control and makes today's requested change safer.
- Establish or identify a safety net before risky refactoring: characterization tests for unclear behavior. Keep test updates aligned with intended behavior, and never delete a failing test to finish cleanup.
- When the same edit appears for a third time, or repeated edits cluster across several places, remove the duplication incrementally under tests, through clearer ownership, instead of copying again or launching a broad redesign.
- Before keeping or removing legacy behaviour, collect evidence of who relies on it (callers, logs, stored data, users, docs); behaviour with no evidence either way is a question for the user, not a cleanup.

## Refactoring loop

### Decision rules

- Use preparatory and follow-up refactoring around feature work: identify what makes the requested change awkward, reshape that local structure first when useful, make the behavior change, then clean debt introduced by the change.
- Refactor the current blocking smell, not every smell in sight: duplication, long functions, long parameter lists, globals, divergent change, shotgun surgery, feature envy, primitive obsession, repeated conditionals, temporary fields, middle men, or speculative generality.
- Prefer the simplest named move that helps: rename, extract, inline, move, split meanings, introduce a parameter or value object, encapsulate a field or collection, decompose conditionals, use guard clauses, or substitute a clearer algorithm.
- Make names and functions reveal intent. Rename before deeper work when bad names block understanding; keep functions coherent, at one abstraction level, with tight variable scope and separated phases.
- Put behavior and state with the concept that owns them. Split classes or modules with multiple reasons to change; separate business policy from formatting, transport, persistence, I/O, frameworks, and integration details.
- Keep data, mutation, and call contracts explicit. Avoid behavior-switching boolean flags, confusing argument order, parameter reassignment, exposed mutable collections, unnecessary setters, public fields, and duplicated state-transition logic.
- Simplify conditionals honestly. Use guard clauses, extracted predicates, lookup tables, consolidated duplicate fragments, state, strategy, polymorphism, or null objects only when they reduce repeated branching or clarify variation.
- Use abstraction and generalization only when current evidence justifies them. Remove pass-through layers, vague utilities, middle men, unused hierarchy, and just-in-case interfaces that do not improve changeability.
- Preserve error semantics unless intentionally changing behavior. Refactor error handling to reveal the main path and consolidate duplicate validation, cleanup, recovery, or error structures.
- Stop when the requested change is easy, the blocking smell is gone, readability and local changeability are clearly better, and the next cleanup would be speculative.

### Trigger rules

- When adding behavior, first ask what structural friction blocks the change; refactor before the feature only when it makes the feature safer or simpler.
- When fixing a bug in unclear code, characterize the current failure and refactor only enough to make the fix visible before changing behavior.
- When a function mixes responsibilities, abstraction levels, phases, or hidden side effects, rename, extract, split phases, or isolate side effects before adding more logic.
- When one change forces edits across many files, centralize the knowledge or introduce a clearer boundary.
- When repeated conditionals or type codes grow, decompose intent first; introduce polymorphism, state, strategy, or a table only when the variation is real.
- When UI and domain behavior mix, move rules toward domain objects and verify any required presentation synchronization.
- When the move is smaller than a refactoring, when deciding to tidy first or after, or when types are strong but tests weak, read [tidyings.md](tidyings.md).

## Legacy loop

Understand current behavior, protect what must stay, create the smallest useful seam, break the dependency that blocks feedback, make the requested change, then leave the area more testable.

### Decision rules

- Before editing, state the requested behavior change and the current behavior that must remain; characterize uncertain or suspicious behavior instead of silently fixing it.
- Follow the legacy loop: identify the change point, check existing protection, add characterization where possible, find or create a seam, break the blocking dependency, change behavior, then refactor locally.
- Prefer fast, focused tests around the slice being changed; use broader interception or integration tests only when they are the safest first observation point.
- Choose test points by tracing effects outward from the change point through values, calls, fields, outputs, collaborators, interception points, and pinch points.
- Use the smallest seam that allows substitution, observation, or interception; make clear whether the seam is for sensing, separation, or both.
- Break dependencies deliberately: expose hidden inputs, hard outputs, hard construction, globals, statics, ambient context, and framework callbacks only where they block testing or safe change.
- When direct edits are risky, add behavior with sprout method, sprout class, wrap method, wrap class, or extract-and-override style moves, then fold the temporary structure into better design when tests support it.
- For hard-to-test methods, split construction from use, extract side effects behind collaborators, carve pure computation first, and isolate policy from runtime, persistence, UI, or framework mechanisms.
- Use dependency-breaking techniques according to the actual barrier: adapt narrow parameters, extract interfaces or implementers, parameterize constructors or methods, encapsulate globals, introduce instance delegators, override factories/calls, or use link/preprocessing seams only when ordinary object seams are impractical.
- In large code, sketch effects and group responsibilities before moving behavior; let excessive setup, impossible observation, and repeated changes point to smaller extracted responsibilities.
- During review, treat no tests around modified logic, mixed structural and behavioral edits, broad edits in poorly understood modules, hard-coded collaborators, global/static reach-through, constructor side effects, and business logic trapped in framework entry points as legacy-change risks.
- Reject changes that expand hidden dependencies, mock around untestable structure without improving it, rename or format while leaving the real dependency knots intact, or introduce large architecture before basic seams exist.
- Leave the touched area easier to understand, test, or change; do not mistake test-only seams, wrappers, subclass tricks, or build tricks for design improvement by themselves.

### Trigger rules

- When behavior is uncertain, consumers may rely on ugly behavior, or a branch/path is hard to prove, add characterization or another explicit observation path before changing semantics.
- When tests require too much setup or a class cannot be instantiated cheaply, break the first real barrier: constructor work, hidden allocation, factory call, global state, static construction, framework object, or hard parameter.
- When time, randomness, environment, thread-local state, current user/request, files, network, process exits, database writes, messages, or control-flow logging block repeatable tests, wrap or inject that boundary.
- When a large method or class defeats local reasoning, sketch effects, find interception or pinch points, extract pure computation first, and avoid editing many branches at once.
- When changing database-heavy, UI, framework, or API-boundary code, separate policy from query/mapping/persistence, handlers/callbacks, adapters, and runtime setup; keep real-boundary integration tests where they matter.
- When a seam is magical, temporary, public-for-test, subclass-only, link/preprocessor-based, or probe/sensing-variable-based, add a cleanup obligation and remove it once safer structure exists.

## Final checklist

- Observable behavior preserved?
- Behavior delta and behavior-to-preserve stated?
- Untested or weakly tested area treated as legacy risk, and uncertain current behavior characterized or explicitly observed?
- Safety net, characterization, or verification gap recorded?
- Tests close enough and fast enough to diagnose the change?
- Smallest useful seam chosen, with sensing vs separation clear?
- Blocking dependency reduced without expanding hidden dependencies?
- Structural change, behavior change, cleanup, and test updates separated where practical?
- Temporary seam or dependency-breaking trick has a cleanup path?
- At least one real source of friction removed?
- Names, responsibilities, control flow, data ownership, and interfaces clearer, and the touched area more understandable, testable, or changeable?
- Patch still reviewable and runnable?
- Cleanup stopped before speculative abstraction or rewrite pressure took over?

Full unabridged rule sets: [fowler.md](fowler.md) for refactoring, [feathers.md](feathers.md) for legacy changes.
