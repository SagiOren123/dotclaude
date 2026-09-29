# Findings

Six papers, June–September 2026 window (two anchors from April/May 2026 kept because
the later work builds directly on them). Each entry: what it measured, the numbers, and
what it means for a Claude Code setup.

## 1. File structure is not the adherence lever — session length is

**[Instruction Adherence in Coding Agent Configuration Files: A Factorial Study of Four
File-Structure Variables](https://arxiv.org/abs/2605.10039)** — 1,650 Claude Code CLI
sessions, 16,050 function-level observations, two TypeScript codebases, three frontier
models, five tasks.

Varied: file size (25 / 100 / 250 / 500 lines), instruction position (top → 25% → centre
→ 75% → bottom), file architecture (single `CLAUDE.md` / `+ AGENTS.md` / `+ two nested
per-directory `CLAUDE.md``).

> None of the four structural variables or three two-way interactions produces a
> detectable contrast after multiple-testing correction.

The one effect that survived is **within-session**: each additional function the agent
generates carries ≈5.6% lower odds of compliance (OR = 0.944), over the session-length
range tested.

**Reading:** time spent restructuring `CLAUDE.md` for adherence buys nothing measurable.
The decay is in the session, not the file — so the countermeasure has to fire *during*
the session.

## 2. Prohibitions decay; requirements don't

**[Omission Constraints Decay While Commission Constraints Persist in Long-Context LLM
Agents](https://arxiv.org/abs/2604.20911)** — 4,416 trials, three-arm causal design, 12
models across 8 providers, six conversation depths.

Omission-constraint ("never do X") compliance falls **73% at turn 5 → 33% at turn 16 →
20% at turn 25** in the worst case (Mistral Large 3, p < 10⁻³³). Commission-constraint
("always do X") compliance **holds at 100%** throughout. The authors name the split
Security-Recall Divergence.

Mechanism, and the reason this is not just context dilution: obeying a prohibition leaves
no trace in the conversation history, so nothing later in the transcript reinforces the
rule. A followed "always" rule writes itself into the history as evidence; a followed
"never" rule writes nothing. Token-matched padding controls attribute 62–100% of the
dilution effect to schema semantic content rather than length alone.

Mitigation: re-inject the constraint before the per-model Safe Turn Depth. No retraining.

**Reading:** a rule phrased as a list of prohibitions is structurally the fragile kind.
Same content phrased as a requirement survives.

## 3. Compaction silently drops standing policy

**[Governance Decay: How Context Compaction Silently Erases Safety Constraints in
Long-Horizon LLM Agents](https://arxiv.org/abs/2606.22528)** — ConstraintRot benchmark,
1,323 episodes, deterministic tool-call grading.

Violation rate rises **0% with the policy in full context → 30% after compaction**,
reaching **59%** on some models. Conditioned on the summary: when the constraint survives
into it, violation stays **0%**; when it is dropped, violation hits **38%**. Compaction
optimizes for task continuity, which makes a standing policy look like low-salience
boilerplate.

They also demonstrate a Compaction-Eviction Attack — in-context content crafted to bias
the summarizer into omitting a legitimate policy — which defeated every model evaluated.

Mitigation, training-free: **Constraint Pinning** — quarantine governance constraints
from lossy compaction and re-inject after every compaction. Restores violation to 0%.

**Reading:** the right question for any given rule is not "is it written down" but "which
side of the compaction boundary does it live on". See [docs-comparison.md](docs-comparison.md)
— Claude Code already pins most of this, with one documented exception.

## 4. LLM-authored skills start at zero lift; four dimensions close the gap

**[SkillAxe: Sharpening LLM-Authored Agent Skills Through Evaluation-Guided
Self-Refinement](https://arxiv.org/abs/2606.10546)** — on SkillsBench, **human-authored
skills raise pass rate by 16.2 percentage points; LLM-authored skills give no measurable
gain.** Writing a plausible `SKILL.md` and writing one that changes outcomes are different
skills.

SkillAxe decomposes skill quality into four dimensions, unsupervised — no ground-truth
labels, test suites, or environment rewards:

| Dimension | Question it answers |
|---|---|
| Quality impact | Does invoking it change the outcome at all? |
| Trigger precision | Does it fire when it should, and stay quiet when it shouldn't? |
| Instruction compliance (with fault attribution) | Were the documented steps followed — and if not, was that the skill's fault or the agent's? |
| Solution-path coverage | Does it cover the paths the task actually takes? |

Results: +28% relative over unimproved LLM skills, closing 47–67% of the gap to
human-authored. On SpreadsheetBench, a SkillAxe-built library raised pass rate 16.0% →
52.0% with 22 skills.

Complement: **[Skill Coverage: A Test Adequacy Metric for Agent
Skills](https://arxiv.org/abs/2606.20659)** translates a skill's natural-language
instructions into EARS-style skill behavior constraints (applicability condition +
expected behavior), then checks trajectories against them. Its premise is the useful
part: *a passing task tells you nothing about which documented behaviors were exercised.*

**Reading:** "trigger precision" needs both hits and misses. A hit log alone cannot
compute it.

## 5. Pruning plus summarization beats full history

**[Less Context, Better Agents: Efficient Context Engineering for Long-Horizon Tool-Using
LLM Agents](https://arxiv.org/abs/2606.10209)** — 50-task expense-itemization benchmark
over MCP tools with verbose enterprise tool responses, four GPT-5 configurations.

| Configuration | Completion | Tokens |
|---|---|---|
| Pruned to last 5 tool call/response pairs | 79.0% | 535,274 (−63.9%) |
| Pruning + automated summarization | **91.6%** | 553,374 |

Full conversation history lost to both. Related work in the same window
([CompactionRL](https://arxiv.org/abs/2607.05378),
[ARC](https://arxiv.org/html/2607.25066),
[parallel block compaction](https://arxiv.org/abs/2605.23296)) converges on the same
point, and adds one worth knowing: summarizer output is largely input- and
prompt-invariant, so **prompt-engineering the summarizer is an unreliable way to control
what a summary keeps.** Structural control (what you pin, what you evict) works; asking
nicely does not.

## 6. Rule files drift low-level, and updating them pays

**[Rule Taxonomy and Evolution in AI IDEs: A Mining and Survey
Study](https://arxiv.org/abs/2606.12231)** — 83 open-source projects, 7,310 rules, 1,540
evolution events, 99 practitioners surveyed.

- **Configuration mismatch:** repositories favour low-level workflow and formatting rules;
  practitioners rate *architectural constraints* as more important.
- **Rule updates raise average artifact compliance from 49.14% to 72.13%.** Rules are not
  write-once.
- Practitioners mostly **add new negative constraints to correct AI errors** rather than
  editing existing rules — which, per finding #2, is the phrasing that decays fastest.
