---
name: write-docs
description: Write or refresh this package's own documentation — README.md, HOW-TO-USE.md, and the one-line doc blurb for a newly scaffolded agent or skill. Use when the package's docs have drifted from what's actually installed, or right after create-subagent adds a new agent/skill.
---

Adapted from Matt Pocock's docs-page writing guide (`repos/skills/.agents/writing-docs.md`). That guide targets published, per-skill pages on aihero.dev with their own URL scheme — this package has neither a publishing pipeline nor a per-artifact page, so this skill keeps only the structural discipline that transfers: state the defining constraint first, state invocation mode and trigger boundary, keep the page low-load. Everything aihero.dev-specific (the `npx skills add`/`update` quickstart block, the absolute-link requirement, the `ask-matt` router pointer) is dropped — there is no equivalent surface in this package.

## The one non-negotiable

**Lead with the defining constraint** — the single fact that makes this agent/skill/doc behave differently from the obvious default. For `swarm`, that's "it dispatches independent lanes in parallel instead of working through them one at a time." For `review++`, it's "primary mode, `edit: deny` — it can review and converse but never touch code." Every doc this skill produces states that fact in its first sentence or two. Never write a doc that only restates the frontmatter `description` in longer words — if the description already says it, the doc's job is to say the *next* thing: why it matters, when it doesn't apply, what it's confusable with.

## Writing README.md

`README.md` is the package's single entry point. Keep three things in sync with what's actually on disk:

- The tree diagram under "What's inside" — every `agents/*.md`, every `skills/<name>/`, the `references/<name>/` directories (not flat files anymore — see the split convention already in place).
- The one-line description next to each agent/skill in the tree — same defining-constraint discipline as above, compressed to a phrase.
- The "Extending it" section — keep it pointing at the actual mechanism (`create-subagent` for new agents, this skill for docs) rather than describing manual steps that a skill has since automated.

Don't restate install instructions, licensing, or anything `setup.sh --help` already prints — link to the behavior, don't duplicate it.

## Writing HOW-TO-USE.md

This is the practical, day-to-day usage guide — distinct from `README.md`'s inventory role. For each concept, state:

- **Invocation mode.** Whether the reader types something (`@mention` a subagent, `Tab` into a primary mode, `/skill-name`) or whether it fires automatically. Never leave this implicit — a reader who doesn't know whether they need to invoke something will either under- or over-invoke it.
- **Trigger boundary.** When to reach for this over its nearest sibling — e.g. `@mention` a subagent for a single bounded task vs. `Tab` into `plan++`/`review++` for an extended conversation; `create-subagent` when adding a whole new domain vs. hand-editing an existing agent's non-negotiables for a small tweak.
- **Where the depth lives.** Point to the `references/<name>/` split for "why," not just "what" — the agent file states the rule, the reference file justifies it. Don't duplicate the reference content into `HOW-TO-USE.md`; link to it.

## Writing a new agent/skill's doc blurb

When `create-subagent` (or hand-authoring) adds a new agent or skill, this skill produces the one or two lines that go into `README.md`'s tree and, if relevant, `HOW-TO-USE.md`'s usage guide:

1. State the defining constraint first.
2. State invocation mode + trigger boundary in the same breath if it isn't obvious from the agent's `mode` frontmatter alone (e.g. a `primary` mode with `permission: { edit: deny }` is worth calling out explicitly, since it changes what the reader can expect from `Tab`-ing into it).
3. Stop there. A blurb that explains implementation detail or repeats the SKILL.md/agent body is furniture — the reader can open the file itself for that.

## Keeping it low-load

The documentation is *about* keeping this package minimal and concise — a doc that restates frontmatter, pads with adjectives that aren't operationalized ("robust", "comprehensive", "world-class"), or adds a section nobody will read is working against the package's own stated goal. If a line could be deleted without changing what the reader does next, delete it.
