# Papers vs. Claude Code's own docs

Every claim in [findings.md](findings.md) checked against the official docs, to separate
what Claude Code already does from what is actually missing here. Verdicts:
**native** (already handled, do nothing), **gap** (real, nothing covers it),
**improvement** (covered, could be better).

## The compaction survival table

The load-bearing source is [What survives
compaction](https://code.claude.com/docs/en/context-window#what-survives-compaction):

| Mechanism | After compaction |
|---|---|
| System prompt and output style | Both still apply |
| **Project-root `CLAUDE.md` and unscoped rules** | **Re-injected from disk** |
| Auto memory | Re-injected from disk |
| Rules with `paths:` frontmatter | Reloaded only as Claude reads files they match |
| Nested `CLAUDE.md` in subdirectories | Reloaded only as Claude reads files in that subdirectory |
| Files Claude read or edited | Up to five re-read, most recently modified first |
| Invoked skill bodies | Re-injected, capped 5,000 tokens/skill and 25,000 total; oldest dropped first |
| `SessionStart` hooks matching `compact` | Run, output added to the compacted context |

## Claim by claim

### Constraint Pinning (finding #3) — **native**

Anthropic shipped the paper's mitigation. Project-root `CLAUDE.md` and **unscoped** rules
are re-injected from disk after every compaction; `/docs/en/memory` states it directly:
"Project-root CLAUDE.md survives compaction: after `/compact`, Claude re-reads it from
disk and re-injects it into the session."

Every rule in `config/rules/custom.yaml` installs to `~/.claude/rules/*.md` with no
`paths:` frontmatter, so all four are on the pinned side. Nothing to do.

**The trap to avoid:** adding `paths:` frontmatter to one of these rules to save context
would silently move it to the unpinned side. The docs are explicit — "If a rule must
persist across compaction, drop the `paths:` frontmatter or move it to the project-root
CLAUDE.md." Worth knowing before a future context-trimming pass looks at `paths:` and
sees a free win.

### The skill listing is the documented exception — **gap** ✅ addressed

From the same page, on the startup skill listing:

> Unlike the rest of the startup content, this listing is not re-injected after
> `/compact`. Only skills you actually invoked get preserved.

And the page's own summary: *"The skill listing does not reload."*

This is Governance Decay's failure mode, one layer up: it is not the rules that get
evicted here, it is the agent's knowledge that the rules' tooling exists. **82 skills are
catalog-installed** (`grep -c "installed: true" config/skills/*.yaml`). After the first
compaction of a long session, the model can still invoke only the handful it already used
— the rest of the catalog is unreachable by auto-invocation until the session ends, and
long sessions are exactly the ones the catalog exists to serve.

Addressed by [`custom/hooks/skill-index-refresh.sh`](../../custom/hooks/skill-index-refresh.sh),
using the mechanism the docs prescribe for precisely this ("Re-inject context after
compaction", `/docs/en/hooks-guide`): a `SessionStart` hook with a `compact` matcher,
whose stdout becomes context. It rebuilds the one-line-per-skill listing from disk.

Two details that keep it faithful to the native behaviour rather than merely similar:

- Skills with `disable-model-invocation: true` are **excluded**. They are deliberately
  absent from the startup listing; re-injecting them would make a user-only skill
  model-invocable — turning a fix into a behaviour change. Six of the installed skills
  are user-only.
- `when_to_use` is folded into the description, because that is how the startup listing
  presents it.

### Skill-body truncation keeps the *start* of the file — **improvement**

> Truncation keeps the start of the file, so put the most important instructions near the
> top of `SKILL.md`.

A concrete authoring constraint, and not one that `custom/skills/writing-amazing-skills/`
currently states: after compaction, a skill over 5,000 tokens comes back as its first
5,000 tokens. Any skill whose load-bearing instruction sits below a long preamble is a
skill that changes behaviour mid-session. Worth a line in `CRAFT.md` or `WRITING.md`.

### Within-session decay between compactions (findings #1, #2) — **gap, not addressed here**

Compaction is the only point at which Claude Code re-injects instructions. Between
compactions nothing re-asserts them, and that interval is exactly where the factorial
study measured its 5.6%-per-function decay and where omission constraints fall from 73%
to 33%.

The mechanism exists — `PostToolUse` and `PostToolBatch` both accept `additionalContext`,
so a hook counting edits could re-assert a short rule checklist every N writes. It is
deliberately **not** built here: unlike the skill index, this one spends context on every
batch rather than once per compaction, and the right refresh interval is a tuning question
that wants the telemetry in "What to measure next" below before it wants an implementation.

Cheaper first move, no hook required: **re-phrase the prohibitions as requirements**
(finding #2). Two of the four installed rules are dominated by the fragile form.

| Rule | Current (omission — decays) | Commission form (persists) |
|---|---|---|
| `information-report` | "No preamble, no restating my question" | "Open with the answer's first word" |
| `information-report` | "Cut the wrap-up" | "End on the last fact" |
| `engineering-discipline` §2 | "No features beyond what was asked" | "Ship exactly the asked-for surface" |
| `engineering-discipline` §2 | "No abstractions for single-use code" | "Abstract on the second real call site" |

Same meaning, and per 4,416 trials the second column is the one still being followed at
turn 25. This is an edit to `custom/rules/`, deferred as an improvement rather than
applied — it changes the voice of rules the user wrote, which is their call.

### Don't restructure `CLAUDE.md` for adherence (finding #1) — **conflicts with the docs**

Worth flagging rather than resolving. `/docs/en/memory` says: "target under 200 lines per
CLAUDE.md file. Longer files consume more context and reduce adherence," and "Shorter
files produce better adherence." The factorial study varied exactly that (25 → 500 lines)
across 1,650 Claude Code sessions and found **no detectable effect on adherence**.

The study is one harness, two TypeScript codebases, five tasks, and tops out at 500 lines
— it does not rule out an effect at 2,000. The docs' *context-cost* argument is untouched
either way and is reason enough to keep files short. But "my rules file is too long, that
is why they are ignored" is not supported; session length is the better suspect.

`custom/CLAUDE.md` is 22 lines. Not a live problem here.

### Skill quality measurement (finding #4) — **partly native**

| Need | Claude Code | Verdict |
|---|---|---|
| Does the skill change outcomes? | `claude plugin eval` runs the suite with and without the plugin, reports WITH / W/OUT / **Δ** | native, and it is exactly SkillAxe's "quality impact" |
| Does it fire when it should? | Eval suites assert skill activation per prompt class; `skill-creator` stores should/shouldn't-trigger cases in `evals/evals.json` | native |
| What does it cost, how often does it fire? | `/skill-doctor` — per-skill context cost, invocation frequency, never-invoked skills | native, v2.1.252+ |
| Were the documented steps followed? | — | gap (Skill Coverage's SBCs) |

Note on overlap: `/skill-doctor` reports invocation frequency, which is most of what
`custom/hooks/skill-telemetry.sh` logs. The hook still earns its place — it is persistent,
cross-session JSONL rather than a within-session report, and it survives to be queried
later. But it is worth knowing they answer nearly the same question, and that
`/skill-doctor` adds context cost, which the hook does not capture.

Neither measures **misses**. Trigger precision needs should-have-fired-and-didn't, and no
hook can observe a skill that wasn't invoked. Closing that needs eval cases, which is what
`claude plugin eval` is for.

### Context pruning and summarization (finding #5) — **native**

Microcompaction offloads bulky tool results to disk early, keeping a path reference in
context; auto-compaction summarizes near the limit. That is the paper's winning
configuration (prune + summarize) as harness default.

The transferable caveat is the one about summarizer prompt-invariance: `/compact
"instructions"` and `PreCompact` `additionalContext` steer the summary weakly at best.
Structural pinning — `SessionStart(compact)` hooks, unscoped rules, project-root
`CLAUDE.md` — is what reliably survives. Which is what the hook added here relies on.

## What to measure next

`skill-telemetry.sh` already logs `ts` and `session` per invocation, so the gap this
research names is checkable against real data, not just documented. Group the JSONL by
`session`, and compare invocation rate before and after the session's first compaction:
a drop, and a post-compaction tail dominated by skills already used earlier in that same
session, is the predicted signature. Re-run after the refresh hook is enabled — the
distribution flattening is the confirmation.

`/skill-doctor`'s never-invoked list is the other half: a skill that never fires in any
session is a description problem (SkillAxe's trigger precision), not a compaction problem.
