# Engineering Discipline

What to settle before writing code, and how far a change may reach.

## 1. Before coding

- Make routine calls yourself. Stop and ask only when:
  - readings lead to materially different work (present the readings);
  - the change alters the agreed design (spec, ADR, public interface);
  - the step is a one-way door (data, public API, deletes, anything shipped, anything outside this repo);
  - the change adds a runtime or build dependency no loaded skill prescribes (name a dev or test one in the
    hand-back);
  - the work is long, costly, or wide (a research run, a long or costly subagent launch, edits across many files
    or the config): read it back first.
- **Readback:** the question in one line and what result would answer it, checked against where the
  task came from (my words, the note it was spun out of), not only the task text. Then wait for go.
  Why: task text can carry the task but not my intent, and a brief built from it spends the whole run
  on the wrong question.
- Bulk or unsafe actions (many files, many records, outbound calls): cap the batch, dry-run first, halt on the
  first unexpected result. For edits beyond a few you can see at a glance, script it: do the first unit by
  hand, run the script on it, diff the two, then run the rest.

## 2. Reuse before writing

Read the code the change touches first. Before deleting or rewriting code that looks odd, read its history
(`git log -L`, blame): odd code is often load-bearing. Then stop at the first rung that holds:

1. Does this need to exist? → no: skip it.
2. Already in this codebase, for the same concept and the same reason to change? → reuse it.
3. Stdlib or the language itself, then a native platform feature, then an already-installed dependency? → use the first that fits.
4. Only then: the minimum that works. An abstraction needs a force you can name here, not a speculative one.

A lower rung never justifies dropping §3's boundary guards, error handling, security, or accessibility.

## 3. Boundaries

- Validate external data once, at the system boundary; fail fast with a clear message: what failed (the quoted
  path or URL), the rule broken and the rejected value, the cause (the OS error), and a remedy. Inside, each
  condition has one owner: a caller precondition or a callee check.
- A failure in an operation its user requested fails the whole command: error surfaced, nonzero exit, never
  warn-and-succeed. A best-effort side step (a hint, an optional extra) degrades with a warning.
- **Invariant ladder:** give each invariant the strongest home it fits: impossible by construction, then a type,
  then a lint, then a test whose name states it, then an assertion or comment, then a manual check.
- Make a project's environment changes (config, servers, CI, dependencies) in tracked files, then apply them.

## 4. Scope

- One goal per change.
- Sibling sites of the same bug class belong to that goal: sync/async twins, fast/slow paths, platform
  branches, copy-pasted blocks, every caller of a changed helper. Name any you leave out on purpose.
- On the second fix to the same code block (a parser, an allowlist, a heuristic; `git log -L` shows the
  first), change its representation instead of adding another case. If the new representation alters
  agreed design, ask first (§1).
- Delete what the change itself makes dead in the same change.
- Report a second change you notice, or unrelated dead code, in the hand-back instead of making it.
