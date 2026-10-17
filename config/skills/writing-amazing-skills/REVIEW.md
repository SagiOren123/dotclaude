# Reviewing an Existing Skill

Read the whole skill first — `SKILL.md` and every file it links — then work the checks below. Each check ends in a **quotation from the file** or a finding. A check you cannot settle by quotation is a finding.

Deletion is a live option throughout. A skill removed is load returned to the human.

Two checks below — Transcript and Framework capture — start with lookups and end in questions only the human can answer. Ask those together, early, so the review is not serialised on a reply. If no answer comes, run every file-settleable check to completion and report the human-gated ones as **open**, with your own guess marked as a guess. Never stall the whole review on them.

## The checks

### Mandate

Quote the one sentence that says what the skill does. Then list every step or rule that falls outside it.

A skill whose name promises one job and whose body does three has widened its own **mandate**. The extra jobs become their own levers, or they go.

### Transcript

Source each rule from the record first: `git log -S '<phrase>'` finds the commit that added it, and `~/.claude/skills/retro/scripts/skill-activations --skill <name>` finds the sessions that ran or discussed the skill. Ask the human only about rules the record leaves unsourced: what run made you write this? Rules nobody can source are the cheapest thing in the file to cut and the most expensive to keep — they run every time and fix nothing.

Sort the file's rules into three piles and report them that way: **sourced**, **approved speculation**, **unsourced**.

### Checkpoint

Walk the skill as if running it and mark every fork — a choice of approach, a judgement about scope, a naming decision, a "if X then Y" where X is not mechanically checkable. For each, quote where the skill hands the fork to the human, or record that it decides alone.

Check both inverses. A **checkpoint** on a question the agent could have answered from the filesystem, git, or a tool is friction, not control — make it a lookup. A checkpoint with no AFK path is a hang: quote the line saying what happens when no answer comes, or record its absence.

### Blast radius

Grep the skill for irreversible verbs — push, force, delete, remove, drop, deploy, migrate, send, publish, reset, merge, install. For each hit, quote the ask that gates it in the same step.

An irreversible action gated only by a general instruction near the top of the file is ungated in practice.

### Escape hatch

Quote the condition under which the agent abandons the skill. Absent, propose one: name the assumption that, if false, makes the rest of the skill wrong.

### Duplication against neighbours

Diff the skill's headings and defined terms against every skill deployed beside it. A definition that exists in two skills has no owner and drifts silently — each copy is edited to fit its own file until they disagree.

Quote the neighbour that already owns each shared meaning, and propose the pointer that replaces the copy.

### Craft

Two questions the stance cannot see:

1. Does every step end on a condition the agent can check itself, or does at least one end on a judgement it has to guess at?
2. Which sentences survive the no-op test — changing behaviour versus the model's default — and which are only still there because deleting felt risky?

Report the failures as quotations. The `writing-for-agents` skill has the full set — hierarchy, splitting, leading words, the failure modes — when a finding needs more than a cut.

### Framework capture

Look up its runs first: `~/.claude/skills/retro/scripts/skill-activations --skill <name>`. Then two questions to the human:

1. Can this task still be done without the skill?
2. Did you read what it did the last time it ran?

A no to the first is **framework capture** — the lever became infrastructure; propose the split that shrinks it back. A skill unread and unremembered is an orphan; propose deleting it and see whether anyone objects. Nobody usually does.

## The report

One table, worst first:

| Check | Finding | Quote or absence | Proposed edit |
| ----- | ------- | ---------------- | ------------- |

Then a single verdict from four: **keep**, **shrink**, **split**, **delete** — with the one-line reason.

If the skill stays (keep / shrink / split), close on the same bar as writing: the [completion criterion](SKILL.md#completion-criterion--six-things-you-can-point-at) checklist in `SKILL.md`.

Stop there. Present the findings and wait. Applying edits to a skill is a decision about how the human's own tools behave, and it stays theirs; do the edits they pick, in the order they pick them, and leave the rest in the report.
