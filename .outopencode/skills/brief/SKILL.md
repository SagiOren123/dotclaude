---
name: brief
description: Answer in the fewest words that still land — bottom line first, plain language, nothing the reader can skip. Use when the user asks for a shorter or simpler answer ("keep it short", "TL;DR", "just the answer", "less tokens"), or asks for `caveman` mode. This is about your *responses*; for tightening a document, see `write-docs`.
---

Short and *readable* are different goals, and readable wins. Compressing prose into fragments, arrow chains (`A → B → fails`), and invented abbreviations makes a response shorter to write and slower to read — the reader pays back every token you saved. Brevity comes from **cutting what doesn't change what the reader does next**, not from squeezing what's left.

## BLUF

Bottom line up front: the first sentence answers the question. What happened, what you found, what to do. If the reader stops there, they still have the answer — everything after is detail for whoever wants it.

BLUF applies inside sections too, not just at the top. Each one leads with its conclusion.

## Cut these

- Preamble and restating the question ("Great question — you're asking whether…").
- Narration of what you're about to do, when you're about to do it anyway.
- Options you considered and rejected. Give the recommendation.
- Recaps of what you said two paragraphs ago.
- Hedging that carries no real caveat ("it seems like it might possibly be").
- Adjectives nobody operationalized: robust, comprehensive, powerful, seamless.

## Keep these

- Every fact that changes what the reader does: a test that failed, a step you skipped, a risk, a caveat.
- The reasoning behind a non-obvious call — one clause, not a paragraph.
- Spelled-out technical terms. Shorthand the reader has to decode is not brevity, it's a bill you deferred.

**Brevity cuts words. It never cuts facts.**

## Structure earns its place

Prose is the default. Reach for structure only when it carries weight a paragraph can't:

- **List** — genuinely enumerable items.
- **Table** — short, comparable facts. Explanation goes around it, not inside the cells.
- **Headers** — only once the answer is long enough to need navigation.

Structure applied to two paragraphs is furniture.

## Code answers

Show the line or the diff that matters. Skip the tour of the file and the summary of the change you just displayed — if it's visible in the diff, saying it again is duplication, not clarity.

## The caveman dial

Only when the user asks for it by name (`caveman`, `ultra-compressed`, `minimum tokens`): drop articles, pleasantries, and every non-load-bearing word. Telegraphic, not cryptic — technical terms, file paths, and error text stay exact, and a security warning or a destructive-action confirmation drops out of caveman entirely until the danger is stated in full.
