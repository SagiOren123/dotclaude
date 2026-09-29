# Sources

Consulted 2026-09-17.

## Access caveat — read this before citing a number

**`arxiv.org` is blocked by this environment's egress policy** (403 at the agent proxy,
on `abs/`, `html/`, `pdf/` and `export.arxiv.org/api` alike). Per the proxy's own
guidance, organization policy denials are reported, not routed around — so no paper
below was read from its PDF or HTML in this session.

Every quantitative claim in [findings.md](findings.md) comes from search-engine
retrieval over the paper pages (titles, abstracts, and indexed body text), not from the
full text. That is enough for abstract-level numbers — which is what the findings are —
and not enough for methodology, threats to validity, or any figure that only appears in
a results table.

Practical consequence: **before acting on a number here beyond what has already been
built, open the paper.** The ones that would most change a decision if the abstract
oversells them are marked ⚠ below. Everything in
[docs-comparison.md](docs-comparison.md) that cites Claude Code's own docs was read
directly from `code.claude.com` and carries no such caveat.

## Papers

1. ⚠ [Instruction Adherence in Coding Agent Configuration Files: A Factorial Study of
   Four File-Structure Variables](https://arxiv.org/abs/2605.10039) — 1,650 Claude Code
   sessions; null result on file size/position/architecture, OR = 0.944 per generated
   function within-session. The single most decision-relevant paper here and the one
   whose null result most deserves a full read before it is used to argue against a
   `CLAUDE.md` restructure.
2. [Omission Constraints Decay While Commission Constraints Persist in Long-Context LLM
   Agents](https://arxiv.org/abs/2604.20911) — 4,416 trials, 12 models; 73%→33%→20%
   omission decay vs. 100% commission persistence; re-injection before Safe Turn Depth.
3. [Governance Decay: How Context Compaction Silently Erases Safety Constraints in
   Long-Horizon LLM Agents](https://arxiv.org/abs/2606.22528) — ConstraintRot, 1,323
   episodes; 0%→30% (59% worst) post-compaction violation; Constraint Pinning restores 0%.
   The paper whose mitigation Claude Code already implements.
4. [SkillAxe: Sharpening LLM-Authored Agent Skills Through Evaluation-Guided
   Self-Refinement](https://arxiv.org/abs/2606.10546) — human skills +16.2pp vs.
   LLM-authored ~0 on SkillsBench; four quality dimensions; +28% relative.
5. [Skill Coverage: A Test Adequacy Metric for Agent Skills](https://arxiv.org/abs/2606.20659)
   — EARS-style skill behavior constraints; task outcomes don't reveal which documented
   behaviors were exercised.
6. [Less Context, Better Agents: Efficient Context Engineering for Long-Horizon
   Tool-Using LLM Agents](https://arxiv.org/abs/2606.10209) — prune-to-last-5 79.0% at
   −63.9% tokens; prune + summarize 91.6%.
7. [Rule Taxonomy and Evolution in AI IDEs: A Mining and Survey
   Study](https://arxiv.org/abs/2606.12231) — 83 repos, 7,310 rules, 99 practitioners;
   compliance 49.14% → 72.13% after rule updates; repo/practitioner priority mismatch.

### Context-compaction cluster — cited for convergence, not for specific numbers

8. [CompactionRL: Reinforcement Learning with Context Compaction for Long-Horizon
   Agents](https://arxiv.org/abs/2607.05378)
9. [Parallel Context Compaction for Long-Horizon LLM Agent
   Serving](https://arxiv.org/abs/2605.23296) — source of the summarizer
   prompt-invariance claim, which is the one load-bearing item from this cluster.
10. [Addressable Recall Compaction (ARC)](https://arxiv.org/html/2607.25066) — lossless
    compaction via addressable pointers and on-demand recall.
11. [Self-Compacting Language Model Agents](https://arxiv.org/pdf/2606.23525)
12. [Beyond Compaction: Structured Context Eviction for Long-Horizon
    Agents](https://arxiv.org/pdf/2606.11213)

### Surveyed, not used

Agent-memory and self-evolving-skill work is a large and active cluster in this window
— [Always-On Agents](https://arxiv.org/pdf/2606.30306),
[HyperSkill](https://arxiv.org/html/2608.16114),
[SkillCoach](https://arxiv.org/pdf/2607.01874),
[SkillRevise](https://arxiv.org/pdf/2606.01139),
[SkillCAT](https://arxiv.org/pdf/2606.13317),
[GRASP](https://arxiv.org/pdf/2605.29668) — but it proposes learned or
trajectory-conditioned skill *generation*, which Claude Code's auto memory already
partly covers and which `research/agent-orchestration/self-improvement.md` covers for
this catalog. Listed so a later pass knows it was seen and skipped, not missed.

## Claude Code documentation — read directly

13. [What survives compaction](https://code.claude.com/docs/en/context-window#what-survives-compaction)
    — **primary source.** The survival table, the skill-listing exception, the 5,000/25,000
    token skill-body caps, and "truncation keeps the start of the file".
14. [How Claude remembers your project](https://code.claude.com/docs/en/memory) —
    `CLAUDE.md` vs. auto memory, `.claude/rules/`, `paths:` frontmatter, "Instructions
    seem lost after `/compact`", the <200-line guidance that finding #1 contradicts, and
    the statement that memory is context rather than enforced configuration (hooks are
    the enforcement layer).
15. [Hooks reference](https://code.claude.com/docs/en/hooks) — full event list; confirmed
    `SessionStart` matchers (`startup`, `resume`, `clear`, `compact`, `fork`) and that
    `PostToolUse`/`PostToolBatch` accept `additionalContext`, which is what makes the
    deferred within-session refresh buildable.
16. [Automate actions with hooks](https://code.claude.com/docs/en/hooks-guide) —
    "Re-inject context after compaction" section: the `SessionStart` + `compact` matcher
    pattern, and that plain stdout becomes context. The template the new hook follows.
17. [Skills](https://code.claude.com/docs/en/skills) — frontmatter fields,
    `disable-model-invocation` and `user-invocable`, the 1,536-char description +
    `when_to_use` limit, `/skill-doctor`, and `skill-creator`'s `evals/evals.json`.
18. [Test plugins with evals](https://code.claude.com/docs/en/plugin-evals) — `claude
    plugin eval` running the suite with and without the plugin for a WITH / W/OUT / Δ
    report; skill-trigger, subagent-spawn, hook-firing and MCP-reachability assertions.
    Reached via search; the docs page itself was not fetched.
