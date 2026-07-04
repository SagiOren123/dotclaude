# Top 11: Product Management

| # | Skill | Why | Source | Path | Status |
|---|---|---|---|---|---|
| 1 | pm-execution | Broadest PM skill — PRDs, OKRs, roadmaps, sprints, prioritization. Load this first | pm-skills | `repos/pm-skills/pm-execution/` | exploring |
| 2 | pm-product-discovery | Ideation, experiments, assumption testing, customer interview synthesis — the part most PMs underinvest in | pm-skills | `repos/pm-skills/pm-product-discovery/` | exploring |
| 3 | to-prd | Turns conversation context directly into a structured PRD — high friction savings vs writing from scratch | skills | `repos/skills/skills/engineering/to-prd/` | active |
| 4 | pm-product-strategy | Vision, lean canvas, SWOT, pricing — required for any strategy or fundraising work | pm-skills | `repos/pm-skills/pm-product-strategy/` | exploring |
| 5 | to-issues | Breaks a PRD into independently-grabbable GitHub issues using tracer-bullet slices — closes the loop from strategy to execution | skills | `repos/skills/skills/engineering/to-issues/` | active |
| 6 | pm-go-to-market | Beachhead segment, battlecards, GTM motions — needed the moment a feature is ready to ship to users | pm-skills | `repos/pm-skills/pm-go-to-market/` | exploring |
| 7 | pm-marketing-growth | North star metric, positioning, product naming — the growth-facing counterpart to pm-execution | pm-skills | `repos/pm-skills/pm-marketing-growth/` | exploring |
| 8 | pm-market-research | Competitor analysis, market sizing, segmentation — grounds decisions before committing to a strategy | pm-skills | `repos/pm-skills/pm-market-research/` | exploring |
| 9 | pm-data-analytics | A/B test analysis, cohort analysis, SQL queries — turns product questions into measurable answers | pm-skills | `repos/pm-skills/pm-data-analytics/` | exploring |
| 10 | pm-toolkit | NDA drafting, grammar check, privacy policy, resume review — the small recurring PM chores | pm-skills | `repos/pm-skills/pm-toolkit/` | exploring |
| 11 | plan-prd | Interactive 4-phase gated PRD interview (Frame→Ground→Decide→Generate) that writes "TBD — needs validation" instead of inventing requirements; deliberately requirements-only, no implementation detail | everything-claude-code | `repos/everything-claude-code/commands/plan-prd.md` | active |

**Known gap (not yet reconciled):** `/prp-prd` and its `prp-*` siblings (`prp-plan`, `prp-implement`,
`prp-commit`, `prp-pr`) are installed in `~/.claude/commands/` but have zero individual entries
here — only this file's absence of any `prp-*` row reflects that gap. Likewise `write-prd` and
`create-prd` are installed as sub-tools of the `pm-execution` plugin (row 1) but aren't tracked
as their own rows — only the umbrella `pm-execution` entry exists. Needs a proper catalog audit
pass, not a quick fix folded into an unrelated task.
