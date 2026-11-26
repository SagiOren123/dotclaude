# Flow map: the software factory

How a change goes from an idea to a merged PR, and which tool serves each stage. Terms: [`GLOSSARY.md`](../GLOSSARY.md). Installed tools: [`config/index.md`](../config/index.md). Paths under `repos/` are upstream clones (see [`REPOS.md`](../REPOS.md)); sizes are bytes of the main file.

## Run order

You run the chains. A chain cannot call another, so each one ends by naming the next.

```mermaid
flowchart LR
    G["/grill-with-docs"] -. "settled question" .-> S
    S["/spec<br/>spec.md, then plan.md"] -- "approved plan" --> B["/build<br/>one task per commit"]
    B -- "every box ticked" --> C["/ship-check<br/>floor · verifier · review · waste · PR"]
    C -. "fix tasks in plan.md" .-> B
    B -. "spec or plan wrong" .-> S
    F["/fix-bug<br/>diagnose · verify · lesson"]
```

- **State** lives in git: `spec/<slug>/` on the feature branch, where committed and unchanged means approved. `~/.claude/bin/spec-state` reads it for all three chains (`--help` lists the states and format rules).
- **Gates:** /spec stops for each approval, /build at each CHECKPOINT, /ship-check before any push.
- **Commits:** running a chain is the ask for the branch and the commits its steps name.

## Chains

| Chain | What it does |
|---|---|
| [spec](../config/skills/spec/SKILL.md) | Sizes the work, settles the done question, then writes `spec.md` and `plan.md`, each approved and committed |
| [build](../config/skills/build/SKILL.md) | Builds the next open box with the skill it names, ticks it on its green commands, stops at each CHECKPOINT |
| [ship-check](../config/skills/ship-check/SKILL.md) | floor-guard, a fresh-context verifier, review, sniff-detective, then the PR; findings go back to /build as fix tasks |
| [fix-bug](../config/skills/fix-bug/SKILL.md) | diagnosing-bugs through the fix, verify against a baseline, then the lesson |
| [grill-with-docs](../config/skills/grill-with-docs/SKILL.md) | grilling and domain-modeling as one command |

No separate feature chain: /spec sizes the work first, and /build then /ship-check cover the rest.

## Rules of the map

The map adds these constraints to the glossary terms:

- **Specialist:** at most 3 per stage.
- **Chain:** `disable-model-invocation: true`; shared step scripts live in `config/home/bin/` (see Risks). Chains are the front; there is no router.
- **On call:** user-invoked skills, agents, scripts. They take no specialist slot.
- **Agent** only when isolation is the point (fresh context, independent judgment, background wait).
- Tools taken from git history or `repos/` are rewritten in house style: source `own (from …)`. A graft takes the named rules, not the file.

## Stage rosters

| Stage | Specialists (≤3) | Grafts into them | On call | Open or settled |
|---|---|---|---|---|
| 1 Frame | grilling, domain-modeling, research | grilling ← fact-finding subagent reports current state only, no critique or proposal (`humanlayer-skills/plugins/rpi/agents/codebase-analyzer.md`) | grill-with-docs (chain); agent minimalist | — |
| 2 Plan | — (chain steps) | spec ← one fresh-context reader before plan approval: paraphrase, open decisions, reuse (`elephant-goldfish-model/agents/{comprehension,implementation_readiness,zoom_out}.md`); zero-decision task rule; Decisions name the rejected alternative (`elephant-goldfish-model/resources/document_standards/`) | **spec** (chain): `oh-my-claudecode/skills/sdd` (4064) — EARS criteria with one Verify command each, `plan.md` tasks naming their criteria and skill, checkpoints | Settled: base sdd; each criterion adds must-not + verification fields (`everything-claude-code/skills/intent-driven-development`). Grafted from `skills/skills/engineering/{to-spec,to-tickets}`: vertical-slice tasks sized to one fresh context, expand–contract for wide refactors, a named test seam, granularity check at plan approval, prototype snippets in decisions. Not taken: user-story lists, ticket graphs, triage labels, integration branch (they serve unattended parallel builds); a GitHub-issue tracker (no repo used it) |
| 3 Design | codebase-design, contract-first, prototype | contract-first ← cross-process rules: one machine-checkable artifact (`everything-claude-code/pi/core/skills/contract-first`); codebase-design ← record rejected designs and why they lost (`oh-my-claudecode/skills/architect`) | improve-codebase-architecture, if-i-could-start-over | `rollout-plan` stays archived: a Ship candidate |
| 4 Build | tdd, diagnosing-bugs, legacy-code-changes | diagnosing-bugs ← evidence ranking + cheapest discriminating probe (`oh-my-claudecode/skills/trace`); causal-chain gate before any fix (`compound-engineering-plugin/skills/ce-debug`); commit the failing repro first (`cursor-plugins/pstack/.../playbooks/bug-fix.md`) | **build** (chain); lint-edit hook, bash-lsp, pyrefly-lsp | — |
| 5 Verify | verify, blast-radius, static-performance | verify ← baseline vs treatment, verdict VERIFIED / NOT VERIFIED / INCONCLUSIVE (archived `verify-this`, 2805); blast-radius ← `ast-grep` CLI, a pointer to review's blast-radius lens (readers of data), which points back | **ship-check** (chain), with: floor-guard script: flags lowered bars in the diff (ported to bash from `agent-skills/.../constraint-driven-development/references/floor-guard.md`); agent verifier: grades each criterion VERIFIED / PARTIAL / MISSING in a fresh context (`oh-my-claudecode/agents/verifier.md`); change-impact, plan vs real diff (`everything-claude-code/skills/change-impact`, 6216), now a line in ship-check's brief to review | Revisit static-performance at the usage review |
| 6 Review | review (reports), refactoring-pass (applies accepted findings, after the report) | review ← 9 common reviewer false positives, made language-neutral, plus merging findings with one cause (`everything-claude-code/agents/code-reviewer.md`); its Pre-Report Gate skipped: review §5 already covers it | agent sniff-detective (the one independent reviewer); built-in `/code-review` for GitHub PRs, `/security-review` | 1 slot empty. `pr-review` (own) stays archived. Review stays read-only; refactoring-pass is the step that edits |
| 7 Ship | pr | rule git-workflow ← PR summary adds evidence (before/after from verify) and door (one-way / two-way) (`skills/engineering/pr`) | rule git-workflow | 2 slots empty. `rollout-plan` stays archived until a task touches persisted data or a deployed API |
| 8 Hand off | — | handoff ← fixed section list: what worked with evidence, what failed and why, not yet tried, per-file state, decisions, exact next step (`everything-claude-code/commands/save-session.md`) | handoff (user-invoked) | capture-lesson (from `compound-engineering-plugin/skills/ce-compound`) is `capture-lesson.md` in the fix-bug chain |

Seen upstream, not proposed now: multi-ticket worktree fan-out (`skills/skills/engineering/implement-spec`), `lfg` (75 KB), humanlayer rpi phase files, doubt-driven review (16.7 KB).

## Lanes outside the stages

| Lane | Specialists | On call | Open or settled |
|---|---|---|---|
| Language | — | py-rules, rust-rules, ts-rules, shell-rules | Placement: lint config + path-scoped rule + a reference file the Review chain reads? Review-time defect lists with false-positive guards: `open-code-review/internal/config/rules/rule_docs/{python,rust,ts_js_tsx_jsx}.md` |
| Cross-cutting | humanizer, technical-writing | teach; agent onboarding-audit; rules: single-source-of-truth, code-comments, delegation, information-report, engineering-discipline | `teach` keep or archive |
| Toolkit lifecycle | writing-for-agents | writing-amazing-skills, sharpen, retro, measure-design; hook skill-telemetry; `sync.sh` | retro mines session transcripts for your corrections, so the old `retro` stays archived. skill-telemetry logs typed `/name` (source user), so chains are counted. Skipped: `workflow-from-chats` (Cursor chats), `loop-design-check` (for unattended loops; chains stop for you, the evidence rule caps retries). Candidate check and `rules-distill`: deferred |

## Toolkit lifecycle

```mermaid
flowchart LR
    U["find upstream<br/>REPOS.md"] --> V["vendor<br/>repos/"] --> W["write / edit<br/>writing-amazing-skills · writing-for-agents · sharpen"]
    W --> T["check<br/>reading check; candidate check (open)"] --> I["install<br/>config/ + sync.sh"]
    I --> M["measure<br/>skill-telemetry"] --> C["fix repeats<br/>retro, session transcripts included"] --> A["archive<br/>delete; git history keeps it"]
    C --> W
```

## Risks to the design

- **No user-only chain steps.** `disable-model-invocation: true` means only the user can invoke the skill, so neither a chain nor another skill can call it (`repos/claude-code-system-prompts/system-prompts/skill-init-claude-md-and-skill-setup-new-version.md`). "Chain-only" is therefore not a skill setting: a step that must not be model-picked lives as a file inside the chain's folder, or as a script in `config/home/bin/` when several chains share it; a step other skills call stays model-invocable. `measure-design` is called by rust-rules, prototype, static-performance and writing-amazing-skills, so it stays model-invocable.
- **Specialist size.** A specialist body over ~5,000 tokens (~20 KB) is cut after compaction, keeping the start of `SKILL.md`. Keep each specialist's core at the top and well under that cap. Skill descriptions themselves are re-injected after compaction ([context-window](https://code.claude.com/docs/en/context-window.md), "What survives compaction"), so the `skill-index-refresh.sh` hook stays archived.
- **User-level rules after compaction: undocumented.** The docs name project-root `CLAUDE.md` and unscoped rules; they say nothing about `~/.claude/CLAUDE.md` or `~/.claude/rules`.

## Deferred

- CI watch after Ship (low priority). Candidates: Monitor on `gh pr checks` (native), `cursor-plugins/cursor-team-kit/agents/ci-watcher.md` (984), `oh-my-claudecode/skills/fix-ci` (3030); `SubscribePR` (documented in `repos/claude-code-system-prompts`, not yet seen among session tools).
- Second reviewer (archived `cold-warm-review`, `open-code-review` review filter): not now; sniff-detective is the one independent review.
- Specialists: how much they share, and whether each stays self-contained or a front directs several of them. Input: `everything-claude-code/skills/rules-distill` (repeated skill text into rules); capture-lesson and retro each restate the invariant ladder.
- How to test a candidate cheaply: not decided (candidates in the Toolkit lifecycle lane).
- Stage tag in each tool's frontmatter (`metadata.stage`), with stage lists generated from it.
- Hook wiring (`skill-telemetry`, `lint-edit`) lives only in the untracked `~/.claude/settings.json`, beside orca's hooks; track it in the repo.
- skill-telemetry `UserPromptSubmit` rows: unconfirmed until one real typed `/name` shows up in the log.
