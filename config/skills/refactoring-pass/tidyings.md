# Tidyings: full rule set

The smallest structure moves, when to make them, and how to stay safe while making them. `reference.md` carries the Fowler rule set and the refactoring catalog; this file adds the tidying scale below it, timing, and compiler-assisted safety.

Distilled from Beck, *Tidy First?*; Clausen, *Five Lines of Code*. Page-cited evidence: assay `research/2026-10-07-programming-books/digests/`.

## Tidying Catalog

Each move is minutes long, changes no behaviour, and stands alone in its diff.

Tidy only code the current change touches, or code the user asked to tidy. Anything else goes on the Later list (see Timing Rules) and into the hand-back.

1. **Guard clauses.** Move preconditions to the top as early returns; the main path reads without nesting.
2. **Dead code.** Delete it. If unsure it is unused, log its use in production first, then delete a little at a time.
3. **Normalize symmetries.** Where the same thing is done several ways, pick one way and use it everywhere.
4. **New interface, old implementation.** Write the interface you wish you could call, implemented by calling the old one. Migrate callers later.
5. **Reading order.** Reorder the file so a reader meets things in the order they need them.
6. **Cohesion order.** Put elements that change together next to each other.
7. **Declaration with initialization.** Move a variable's declaration to where it gets its value.
8. **Explaining variable.** Name a sub-expression for what it means.
9. **Explaining constant.** Replace a literal with a named constant.
10. **Explicit parameters.** Pass what a routine uses instead of letting it reach into a map, a global or an environment.
11. **Chunk statements.** Separate blocks that do different things with a blank line.
12. **Extract helper.** Pull out a block with a clear purpose and a name.
13. **One pile.** When code is split in a way that hides how it works, inline it into one place, understand it, then re-split along the right lines.
14. **Explaining comment.** When you find a defect or a trap, write the comment that would have warned you ("change ../foo too if you add a case").
15. **Delete redundant comment.** Remove a comment that says exactly what the code says.

## Timing Rules

### First, After, Later, Never
1. **Never:** the code will not change again.
2. **Later:** worth doing, not now. Put it on a list.
3. **After:** you will change this area again soon, and it is cheaper to tidy while it is fresh.
4. **First:** it pays off on the very next change, and you know what to tidy and how.
5. Tidy first when the cost of tidying plus the cost of the change afterwards is less than the cost of the change on untidy code. Otherwise, it is a judgment call.
6. Tidy for the next change, not for an imagined future one. Bias away from speculation.

### Rhythm
1. Tidying before a behaviour change takes minutes, at most an hour. Longer means you have lost track of the minimum structure the change needs.
2. Tidy one thing, then make the change. Save a tidying binge for later.
3. Tidyings cluster where changes cluster; let history choose where to tidy.

### Observe, Don't Predict
1. If the code does not change, leave it.
2. If it changes unpredictably, refactor only to make it less fragile.
3. Otherwise, refactor to make room for the kinds of change that have already happened.
4. Match how solid the code is to how sure you are of its direction.

## Separation Rules

1. Tidyings go in their own commits and PRs, with as few tidyings per PR as possible.
2. A reordering commit holds one kind of tidying only.
3. Each switch between tidying and changing behaviour starts a new commit.
4. Tangled tidying and behaviour work: ship as is, untangle, or discard and redo it tidying first. The sooner you notice, the smaller the untangling.
5. Switch context only from a green state. On an urgent interrupt, reset to the last green state rather than parking half a refactoring.

## Coupling Rules

1. Coupling is relative to a change: two elements are coupled if changing one forces a change to the other.
2. Find coupling in history: files that keep appearing in the same commits are coupled.
3. Increase cohesion one element at a time: move coupled elements into one container, uncoupled ones out.
4. Reducing coupling for one kind of change can raise it for another. Do not try to remove all of it.
5. Before unifying duplicated code, apply the true-duplication test in [reference.md](reference.md#duplicated-code). For new code, unify only once both copies are stable.

## Compiler Safety Rules

When tests are weak, let the compiler carry the safety.
1. Rename temporarily to list every use: append a suffix to an enum, method or class, and the compile errors are the to-do list. Works only from a clean compile.
2. Try delete, then compile: delete a method; if the compiler accepts it, it was unused. Undo on error. Not while implementing a feature.
3. Specialize a method by checking the real call-site arguments; generality nobody uses can go.
4. Prefer constructs the compiler checks for completeness. An `else`, a `default` or a base-class method means the compiler does not remind you when a new case appears.
5. Map third-party types to your own at the edge, so the compiler checks your code against your types.
6. Enforce a required sequence with a type: the first step returns an object, and the second step needs that object. The instance is proof the first step ran.
7. A needed cast is a symptom that the types are misunderstood; fix the types.
8. Commit whenever the compiler is happy and the tests pass.

## Hygiene Rules

1. Zero warnings is the only healthy count. In legacy code, cap the count and lower the cap on a schedule, then make warnings errors.
2. Keep a comment only if it would prevent someone from introducing a bug. Turn other comments into names, or delete them.
3. TODO, FIXME and HACK markers are debt. Keep their count visible and falling.
4. A frozen branch is deleted after a fixed time unless someone acts.
5. When you cannot make code good now, make it look bad: do not polish a hack into something that looks finished. Never destroy correct information or make later refactoring harder.
6. Replacing legacy code: route every call through one gate that logs use, migrate the most-used paths, delete the least-used.

## Review Rules

1. Tidyings are reversible; review them lightly and quickly. Spend review effort on irreversible changes (data, public API, deletes).
2. Make an irreversible step reversible where you can: a flag, a copy, a staged rollout.
3. Rules are tools for the team, not a way to police teammates.

## Review Checklist

Before committing a tidying, verify:
- Does it change no behaviour?
- Is it alone in its commit, with no behaviour change and no second kind of tidying?
- Does it serve the next change, not an imagined one?
- Did it take minutes, not hours?
- Is the tree green before and after?
- If tests are weak, did the compiler check every use?

If any answer is no, split it, shrink it, or leave it for later.
