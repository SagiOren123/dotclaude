# Context Decay — Research

What recent agent research says about instructions and tooling going quiet as a session
gets long, checked against Claude Code's own documented behaviour, and what of it is
missing from this workspace.

Window: papers from roughly June–September 2026, plus two April/May anchors the later
work builds on.

**Status: one gap closed 2026-09-17.** `custom/hooks/skill-index-refresh.sh` is new and
tracked in `config/claude/hooks.yaml` (`installed: false` — the catalog copies the script
but never wires the `settings.json` hooks block, so enabling it is a separate manual
edit). Everything else is either already native or deferred as an improvement.

## Contents

- [findings.md](findings.md) — the six papers, what each measured, the numbers.
- [docs-comparison.md](docs-comparison.md) — claim by claim against the Claude Code docs;
  native / gap / improvement, and what to measure next from existing telemetry.
- [sources.md](sources.md) — every source, what it contributed, and the access caveat
  that governs how far these numbers can be trusted.

## Headline findings

1. **The one thing you can do about instruction adherence is re-assert instructions
   mid-session.** A factorial study over 1,650 Claude Code sessions found *no* detectable
   effect from `CLAUDE.md` size, instruction position, or single-vs-nested file
   architecture — and one significant effect: compliance decays about 5.6% in odds per
   function generated, within the session.

2. **Prohibitions are the fragile kind of rule.** Across 4,416 trials and 12 models,
   "never do X" compliance fell 73% → 33% between turn 5 and turn 16 while "always do X"
   held at 100%, because following a prohibition leaves no trace in the history to
   reinforce it. Two of the four rules installed here are written mostly as prohibitions.

3. **Claude Code already ships the fix for the scariest paper.** Governance Decay measured
   standing policy being dropped by compaction (0% → 30% violation, 59% worst case) and
   proposed Constraint Pinning. Claude Code re-injects project-root `CLAUDE.md` and
   unscoped rules from disk after every compaction — and all four installed rules are
   unscoped. Adding `paths:` frontmatter to one would quietly opt it out.

4. **The gap is the skill listing, and it is documented as such.** The one piece of
   startup content Claude Code does *not* re-inject after compaction is the list of skills
   available to invoke; only skills already used are preserved. With 82 skills installed,
   the first compaction of a long session makes most of the catalog unreachable by
   auto-invocation. Closed by the new hook, using the `SessionStart` + `compact` pattern
   the docs prescribe.

5. **Skill quality is measurable, and "LLM wrote a plausible SKILL.md" is not the same as
   "the skill helps."** On SkillsBench, human-authored skills lifted pass rates 16.2
   points; LLM-authored skills gave no measurable gain. `claude plugin eval` already
   reports the with/without delta that settles this per skill — a stronger signal than
   invocation counts, which is all `skill-telemetry.sh` and `/skill-doctor` can give.
