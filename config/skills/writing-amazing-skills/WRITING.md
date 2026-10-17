# Writing a New Skill

Build the smallest **lever** that would have changed the transcript. Work the steps in order; each one ends where it says it ends.

## 1. Find the transcript

Ask what run went wrong, and get specifics: the prompt, what the agent did, what it should have done. Read the session or the diff if it is still reachable. When the current conversation holds the run, extract it first — tools used, step order, the human's corrections, input and output formats — and ask only for the gaps.

If there is no transcript — the skill is for work not yet attempted — say that plainly, propose the rules you would write on spec, and get the human's yes before drafting; if they are away, stop at the proposal. Do not paper over the gap.

**Done when** you can state, in one sentence each: the wrong behaviour, and the behaviour that replaces it.

## 2. Decide who may start it

Default to `disable-model-invocation: true`. The control question is narrow: **does the agent get to start this without being asked?** Most of the time the answer is no, and that answer is free.

Drop the flag only when the agent must reach the skill unprompted, or another skill must reach it. The `writing-for-agents` skill has the cost model for that trade — context load against cognitive load; the decision itself is the human's, so put it to them. If they are away, keep the default and note the assumption.

**Done when** the posture is chosen and the reason is one sentence.

## 3. Write the frontmatter

```yaml
---
name: kebab-case-name # matches the folder name exactly
description: One line. # user-invoked: human-facing summary
# model-invoked: what it is, plus one trigger per branch
disable-model-invocation: true # omit to let the agent fire it
argument-hint: "What the argument is" # only if the skill takes one
---
```

The folder is the skill: `<name>/SKILL.md`, with any reference files beside it, reached by relative markdown link.

**Where to write it:** wherever the host repo's `CLAUDE.md` puts skills, with its catalog and install steps. With no such rule, `~/.claude/skills/<name>/` (personal) or `.claude/skills/<name>/` (project).

**Done when** the frontmatter parses and `name` equals the folder name.

## 4. Draft the shortest body that would have changed the transcript

Write the steps or the reference, and stop at the point where a re-run of the failing session would go differently. Every sentence past that point is speculation you are charging the human for.

Two habits keep the draft honest:

- **Cite what already exists.** Point at the repo's own conventions, docs, and prior art rather than restating them — a copy drifts, a pointer does not.
- **Name the neighbour.** If a sibling skill could match the same prompt, say in the description what this one owns and hand the neighbour its half.

For how the sentences should *sound* — opening on the job, the orchestrator/discipline shape, a generic draft rewritten — see [VOICE.md](VOICE.md). For steering technique — leading words, prompting the positive rather than banning, cutting no-ops — see the `writing-for-agents` skill.

**Done when** you can walk the original failing prompt through the draft, out loud, and name the step where it now diverges.

## 5. Mark the checkpoints and the blast radius

Reread the draft hunting for two things:

- Forks the draft currently resolves on its own. Each becomes a **checkpoint** — recommendation stated, then a wait, then the AFK path. Give the recommendation teeth; a checkpoint that offers no opinion just moves work onto the human.
- Actions no undo reverses. Each gets an ask in the same step that performs it, naming what is about to change.

If the skill genuinely reaches no fork and touches nothing irreversible, write that down in one line. An explicit "no forks here" is a claim the reviewer can falsify; silence is not.

**Done when** every fork and every irreversible action in the draft is either gated or accounted for in writing.

## 6. Write the escape hatch

One condition, stated in the skill, under which the agent abandons it and says so. Usually the load-bearing assumption failing: the bug will not reproduce, the spec contradicts the code, the branch does not apply to this repo.

**Done when** the hatch names a condition an agent mid-run can actually evaluate.

## 7. Dry-run it

Run the skill against the original task, and run the same prompt once as a **baseline** — no skill for a new one, the pre-edit copy for an edit. Read both run logs, not just the outputs: a detour costs time even when the result looks fine. For more than one pair of runs, fix the measurement first with the `measure-design` skill.

This step inherits the new skill's blast radius, not this one's. Before running, name what the dry run could touch that no undo reverses, and ask. If the human is away, run it somewhere the damage is contained — a scratch dir, a worktree, a branch you can throw away — and say which you chose.

Four things to catch:

- Steps that did nothing — the agent behaved that way already. Cut them.
- Steps the agent skipped — the wording is too weak, or the step is buried. Sharpen or promote it.
- The moment it went wrong before — confirm it now goes right.
- Code the agent wrote that the baseline also wrote, or that recurs across runs — bundle it as a script beside `SKILL.md` and point to it.

For a model-invoked skill, also write three or four prompts that share the description's keywords but need a different skill, and confirm it does not fire on them. Obvious negatives test nothing.

**Done when** you have run it once and can report what fired, what did not, and what you cut as a result.

## 8. Hand it over

Show the human the finished file and the [completion criterion](SKILL.md) checklist with your verdict on each of the six. Say which rules rest on an approved speculation rather than a transcript — those are the ones to revisit first when the skill misbehaves.

Ship on their word, not yours.
