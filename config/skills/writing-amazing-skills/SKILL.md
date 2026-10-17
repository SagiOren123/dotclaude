---
name: writing-amazing-skills
description: Write and edit skills that keep the decisions with you — the stance and the write/review steps. Craft is the `writing-for-agents` skill.
disable-model-invocation: true
---

# Writing Amazing Skills

A skill is a **lever**. It borrows the agent's hands; it never borrows the human's judgement. Everything below keeps the decisions, the irreversible actions, and the choice to stop on the human's side of the line.

Two questions decide a skill. **Who is in charge** is the stance, below. **What shape it takes** — invocation cost, information hierarchy, steering, pruning — is craft, owned by the `writing-for-agents` skill. Settle the stance first: craft applied to a skill that took decisions it shouldn't have just makes it more effective at doing so.

## The stance

### The human owns the decisions

A skill encodes judgement already made, and hands back judgement not yet made. Wherever a run reaches a real fork — which approach, whether to proceed, what a thing is named, what counts as done — write a **checkpoint**: the agent states its recommendation, then waits for an answer.

Facts are the agent's job: anything findable in the filesystem, the git history, or a tool gets looked up, never asked. Decisions are the human's. A skill that resolves a fork quietly has taken a decision nobody delegated to it.

Every checkpoint names its AFK path — what the agent does when no answer comes. Offer the pause; say which way it proceeds and under whose assumption if the human is away. A checkpoint with no AFK path is not control, it is a hang.

### Every irreversible action hands back

Name the skill's **blast radius**: what it touches that no undo reverses — pushed commits, deleted branches or files, sent messages, deploys, migrations, spend, anything outside the working tree. Put an explicit ask immediately before each one, inside the step that performs it, not in a preamble the agent read forty lines ago. Reversible work runs free; that contrast is the point.

### Rules come from transcripts

Write each rule from a **transcript** — a run where the agent actually did the wrong thing, which you can point to. A rule with no transcript behind it legislates for a problem you do not have, and charges load for it on every future run.

When you cannot name the transcript, say so and ask whether to write the rule on spec. Speculating silently is the failure; speculating out loud, with the human's yes, is fine.

### A skill is a lever, not a framework

Three sizes keep it a lever: short enough to read in one sitting, cheap enough to rewrite in ten minutes, and narrow enough that the underlying task is still doable without it. A skill you are afraid to delete has stopped being a lever and started being infrastructure.

Its **mandate** is what its name promises, and it stops there. A skill that fixes the bug and also refactors the neighbours, updates the changelog, and opens a PR has widened its own mandate — split the extra work into its own lever the human can decline.

When a job needs both, split by who may start it: a thin **orchestrator** the human types, whose whole body names the skills to run, calling a thick **discipline** skill that holds the reusable loop. The split is the stance made structural — control stays on the typed command.

### Every skill says when to stop

Give it an **escape hatch**: the condition under which the agent abandons the skill and says so out loud. Bugs turn out unreproducible, specs turn out wrong, the chosen branch turns out not to apply. With no hatch written down, the agent grinds forward inside a skill that stopped fitting three steps ago — and grinding forward looks exactly like progress from the outside.

## Pick a branch

- **Writing a new skill** → [WRITING.md](WRITING.md)
- **Reviewing or editing an existing skill** → [REVIEW.md](REVIEW.md)
- **Shaping it — invocation, hierarchy, splitting, pruning, leading words** → call the Skill tool with "writing-for-agents"
- **Drafting the prose either way** → [VOICE.md](VOICE.md)
- **Frontmatter fields** → [Claude Code's skill docs](https://code.claude.com/docs/en/skills) for `disable-model-invocation` and `argument-hint`; the [Agent Skills spec](https://github.com/agentskills/agentskills) for the portable format

The writing and reviewing branches end on the same bar. This skill's own actions are reversible: file edits and the host repo's install step. The exception is step 7 of the writing branch, which dry-runs the skill under construction and therefore inherits whatever blast radius *that* skill has. Gate it there.

**Escape hatch:** if the thing being asked for is not a skill — a one-off instruction, a hook, a settings change, a note in `CLAUDE.md` — say so and stop. Skills are the wrong lever for behaviour the harness can enforce directly.

## Completion criterion — six things you can point at

Locate each of these by quotation: Transcript in its record, the rest in the finished `SKILL.md`, read top to bottom. Anything you cannot quote is not done.

- [ ] **Mandate** — one sentence naming what the skill does, and the file contains no step outside it.
- [ ] **Transcript** — every rule traces to a run you can name, or to a speculation the human approved on the record — a commit message, a session, or your hand-back. A run goes in the file only as the rule's worked example.
- [ ] **Checkpoint** — at least one place the agent stops and the human answers, _or_ an explicit line stating that this skill reaches no fork.
- [ ] **Blast radius** — every irreversible action in the file has an ask in the same step, or the file states that it performs none.
- [ ] **Escape hatch** — a named condition for abandoning the skill.
- [ ] **Criterion** — every step ends on a condition the agent can check itself, and no sentence in the file survives the no-op test only because deleting it felt risky. This is the craft half; the `writing-for-agents` skill is how to settle it.

Then hand the list to the human with your own verdict on each. The ticks are yours to propose; the ship decision is theirs.
