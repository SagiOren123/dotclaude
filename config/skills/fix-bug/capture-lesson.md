# Capture the lesson

One bug, at most one lesson. Write it only if someone working from the fixed tree, regression test included, would still be likely to repeat the mistake or redo the digging. Effort spent and diff size do not count. Usually the regression test already holds the lesson: say so and write nothing.

Take the first form that holds:

1. **One owner.** Two ways to do one thing made the mistake possible: report the consolidation. It changes product code, so it is not part of this fix.
2. **A check.** A type, lint rule, or test the repo already runs can catch the bug's shape: add it. Keep it only after it passes on the tree and fails on the bug's shape in a throwaway copy. When it needs a new tool or a product-code change, report it instead.
3. **A rule.** Something an author must follow while writing: one line in the project's `CLAUDE.md`, or the rule file it points to.
4. **A record.** A decision with its rejected alternatives becomes an ADR; a misread term becomes a `GLOSSARY.md` entry. Use the `domain-modeling` skill for both.

Then add the evidence rule's one line on why the bug escaped. Leave the change uncommitted for the user.
