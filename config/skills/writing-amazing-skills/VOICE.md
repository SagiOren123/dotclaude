# Voice

How a skill *sounds* is part of how it steers. Load this when the stance is settled and the sentences still read generic. Shapes are from Matt Pocock's skill set — copy the shape, not the product names.

Steering technique — leading words, prompting the positive instead of banning, cutting lines that restate the model's defaults — is in the `writing-for-agents` skill. This file is only the shapes.

## Open with the job

One sentence naming what the skill _is_, before any heading. The body then earns it, and the description does not repeat it.

| Shape | Example |
|---|---|
| Identity = loop | "TDD is the red → green loop." |
| Disproportionate core | "This is the skill. Everything else is mechanical." |
| Human situation | "You don't remember every skill, so ask." |
| Mission under uncertainty | "…the way from here to the destination isn't visible yet." |

## Thin orchestrator, thick discipline

```markdown
# grill-with-docs (orchestrator) — entire body
Call the Skill tool twice, for "grilling" and "domain-modeling".
```

```markdown
# grilling (discipline) — the reusable loop
Interview the user relentlessly until you reach a shared understanding…
Finding _facts_ is your job, never the user's…
The _decisions_ are the user's: put each to them and wait.
Act on it only after the user confirms you have reached a shared understanding.
```

Italics on the two words carry the whole decision/fact split. The rest is consequence. The orchestrator names the tool: "Call the Skill tool with…" fires more reliably than a bare `/name` in prose.

## Generic draft → rewrite

The common failure is prose that is correct and inert. Before:

> This skill helps you review code changes. It is important to be thorough and
> consider multiple aspects of the change. You should look at correctness,
> readability, performance, and test coverage. Try not to miss anything
> important, and avoid being superficial in your review.

Four sentences, no identity, a prohibition doing the steering, and a bar nobody can fail. After:

> Review is a grill, not a read-through. Take one changed seam at a time and ask
> what breaks — then go find out. Done when every changed line traces to a stated
> reason, and you can name one case the tests still do not cover.

What moved: identity fronted, the ban replaced by the act it was gesturing at, and a criterion the agent can be marked failed against.
