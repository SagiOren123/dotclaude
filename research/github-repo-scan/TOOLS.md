# Tools

Software to install or drop, judged against what the dotclaude catalog already runs.
Collections (skill packs, rule sets, lists) are in [`collections.md`](collections.md).

# Summary

**4,272 repos swept, 19 head-to-heads, 7 things worth acting on.** The pattern from 09-17
holds and has sharpened: *you star in the areas where you have gaps, then install nothing
there.* You star seven memory tools and install none of them. You star five more code-intelligence
tools on top of the two you run, yet still have no semantic search. Twenty-one cloned repos feed the
catalog, and none of them has been through a scanner.

None of the five 09-17 recommendations has reached `config/` yet. Three still stand as they were (semantic
search, skill scanner, GitHub MCP), one has a much stronger candidate now (the skill scanner),
and one is unchanged but still small (ruler). Two new ones come out of this run: diff your
Obsidian skill against `kepano/obsidian-skills`, and add a destructive-command guard beside
`ssot-guard`.

## How to read this

Each section opens with **what you run**, meaning rows in `config/`, files in `custom/`, or
routing in `custom/CLAUDE.md`. Then comes a table of competitors and a **verdict**. The ★ column
locates a repo in the sweep; it doesn't rank it. In the agent-tooling band, counts run far out
of line with age and scope (a 3-month-old skill pack at 90k★ is normal here). Picks are chosen
on what the repo does and whether it fills a hole, never on rank.

**Nothing here was installed or run.** These are reading-level judgements from descriptions,
topics and your own files. Install before you believe any of them.

# Before anything else — nine you already clone

Cloned into `repos/` by [`REPOS.md`](../../REPOS.md) and not starred. Seven feed tracker rows; two
are cloned but unused, which is worth deciding on too. Starring costs nothing and is the only
signal your profile has that you use them.

| Repo | ★ | Feeds |
|---|---:|---|
| [`nextlevelbuilder/ui-ux-pro-max-skill`](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) | 130.5k | `frontend.yaml` |
| [`karpathy/autoresearch`](https://github.com/karpathy/autoresearch) | 96.8k | cloned, no tracker rows (the installed `autoresearch` comes from omc) |
| [`pbakaus/impeccable`](https://github.com/pbakaus/impeccable) | 70.9k | `frontend.yaml` |
| [`HKUDS/CLI-Anything`](https://github.com/HKUDS/CLI-Anything) | 50.5k | cloned, listed in `INDEX.md`, no tracker rows |
| [`Yeachan-Heo/oh-my-claudecode`](https://github.com/Yeachan-Heo/oh-my-claudecode) | 39.4k | 5 trackers, 11 rows |
| [`phuryn/pm-skills`](https://github.com/phuryn/pm-skills) | 26.6k | `product-management.yaml` |
| [`EveryInc/compound-engineering-plugin`](https://github.com/EveryInc/compound-engineering-plugin) | 25.3k | `engineering-workflow.yaml` |
| [`AgriciDaniel/best-practices`](https://github.com/AgriciDaniel/best-practices) | <2k | `engineering-workflow.yaml` |
| [`dgreenheck/webgpu-claude-skill`](https://github.com/dgreenheck/webgpu-claude-skill) | <2k | `rules/domain-specific.yaml` |

`affaan-m/everything-claude-code` is starred under its new name, `affaan-m/ECC`. `REPOS.md` still
clones the old URL. GitHub redirects renamed repos, but the URL is worth updating.

# Part 1 — Head to head with what you already run

## 1. Code intelligence

**You run:** `codegraph` (default) and `graphify` (fallback), routed in `custom/CLAUDE.md`.
**You also star:** `codebase-memory-mcp`, `serena`, `Understand-Anything`, `zvec-grep`, `deepwiki-rs`.

| Repo | ★ | Kind | Against yours |
|---|---:|---|---|
| [`Graphify-Labs/graphify`](https://github.com/Graphify-Labs/graphify) | 121.3k | graph (code + docs + schemas) | **yours** |
| [`Egonex-AI/Understand-Anything`](https://github.com/Egonex-AI/Understand-Anything) | 84.2k | graph, teaching-oriented | starred; overlaps graphify |
| [`colbymchenry/codegraph`](https://github.com/colbymchenry/codegraph) | 72.1k | graph, auto-sync | **yours** |
| [`abhigyanpatwari/GitNexus`](https://github.com/abhigyanpatwari/GitNexus) | 47.6k | graph, zero-server | same shape as codegraph |
| [`DeusData/codebase-memory-mcp`](https://github.com/DeusData/codebase-memory-mcp) | 44.9k | graph, single binary | starred; same shape as codegraph |
| [`tirth8205/code-review-graph`](https://github.com/tirth8205/code-review-graph) | 31.8k | graph for review | same shape |
| [`oraios/serena`](https://github.com/oraios/serena) | 29.8k | LSP symbol retrieval + edit | starred; *different* shape — LSP, not graph |
| [`zilliztech/claude-context`](https://github.com/zilliztech/claude-context) | 12.6k | **semantic** code search MCP | the missing layer |
| [`MinishLab/semble`](https://github.com/MinishLab/semble) | 6.1k | **semantic** code search | the missing layer, lighter |
| [`zvec-ai/zvec-grep`](https://github.com/zvec-ai/zvec-grep) | 3.8k | local semantic grep | starred; young |

**Verdict.** Stop collecting graph tools: six in this table answer the same "who calls
what" question. The gap is still *meaning* search ("where do we handle retries?"), which a
graph can't answer. Add **`claude-context`**; it's an MCP server, so it slots in beside codegraph
without touching the routing. `semble` is the lighter fallback. Of the stars, only `serena` is
a different shape (LSP-backed edits), and it's the one worth keeping in mind.

## 2. Memory and learning from corrections

**You run:** `continuous-learning-v2` (ECC), `remember` (omc), and your own `save-session`.
**You also star:** `claude-mem`, `agentmemory`, `mem0`, `agentic-context-engine`, `semantica`,
`second-brain-os`, `smart-second-brain`, `claude-reflect`. That's eight, four of them new since 09-17.

| Repo | ★ | Kind | Against yours |
|---|---:|---|---|
| [`thedotmack/claude-mem`](https://github.com/thedotmack/claude-mem) | 94.7k | session capture → searchable store | starred; Claude-native |
| [`mem0ai/mem0`](https://github.com/mem0ai/mem0) | 66.0k | memory *library* for apps | starred; infra, not session memory |
| [`MemPalace/mempalace`](https://github.com/MemPalace/mempalace) | 59.3k | benchmarked memory system | unstarred |
| [`getzep/graphiti`](https://github.com/getzep/graphiti) / [`topoteretes/cognee`](https://github.com/topoteretes/cognee) | 31.2k / 31.0k | knowledge-graph memory | infra |
| [`rohitg00/agentmemory`](https://github.com/rohitg00/agentmemory) | 28.8k | coding-agent memory | starred |
| [`vectorize-io/hindsight`](https://github.com/vectorize-io/hindsight) | 28.6k | memory that learns | unstarred |
| [`gastownhall/beads`](https://github.com/gastownhall/beads) | 27.4k | issue-graph memory for agents | different shape: task memory |
| [`rohitg00/pro-workflow`](https://github.com/rohitg00/pro-workflow) | 2.9k | corrections → memory | same idea as claude-reflect |
| [`BayramAnnakov/claude-reflect`](https://github.com/BayramAnnakov/claude-reflect) | 1.7k | corrections → CLAUDE.md | starred |

**Verdict.** Pick one and install it; don't star a ninth. **`claude-mem`** fits best, because it
keeps its own store. `claude-reflect` and `pro-workflow` sync what they learn into `CLAUDE.md`. If that lands in
`~/.claude/CLAUDE.md`, it edits a *deployed copy* of `custom/CLAUDE.md`, which is exactly what
your `single-source-of-truth` rule forbids and `ssot-guard` exists to catch. `mem0`, `graphiti` and `cognee` are
libraries for building products, not session memory for you.

## 3. Token and context compression

**You run:** `caveman` (custom skill, also starred), which compresses *output*.
**You also star:** `headroom` (compress tool output) and `pxpipe` (render context as images).

| Repo | ★ | Compresses | Against yours |
|---|---:|---|---|
| [`JuliusBrussee/caveman`](https://github.com/JuliusBrussee/caveman) | 107.8k | agent output | **yours** |
| [`rtk-ai/rtk`](https://github.com/rtk-ai/rtk) | 81.7k | shell command output, via CLI proxy | complements caveman |
| [`headroomlabs-ai/headroom`](https://github.com/headroomlabs-ai/headroom) | 73.8k | tool output, logs, RAG chunks | starred; overlaps rtk |
| [`toon-format/toon`](https://github.com/toon-format/toon) | 25.4k | JSON → compact notation | for your own tool payloads |
| [`mksglu/context-mode`](https://github.com/mksglu/context-mode) | 24.1k | sandboxes tool output | overlaps rtk |
| [`teamchong/pxpipe`](https://github.com/teamchong/pxpipe) | 7.4k | text → images | starred; experimental |

**Verdict.** caveman handles what the model *says*; nothing handles what the tools *feed it*.
Try **`rtk`** first (single binary, no config change), and pick it *or* `headroom`, not both.

## 4. Statusline and usage

**You run:** `custom/statusline/statusline.sh`, showing model, directory, context % with
colour thresholds, and duration.

| Repo | ★ | Against yours |
|---|---:|---|
| [`jarrodwatts/claude-hud`](https://github.com/jarrodwatts/claude-hud) | 28.2k | plugin: context, active tools, running agents |
| [`sirmalloc/ccstatusline`](https://github.com/sirmalloc/ccstatusline) | 13.0k | configurable powerline statusline |
| [`Haleclipse/CCometixLine`](https://github.com/Haleclipse/CCometixLine) | 3.5k | Rust statusline |

**Verdict.** Keep yours. It's 85 lines of bash you fully own, and the alternatives mostly add
widgets. The one thing worth taking from `claude-hud` is showing *active subagents*, if you
start running the orchestration skills in `agent-orchestration.yaml` more.

## 5. Skill catalog and distribution

**You run:** the `catalog` skill with YAML trackers plus `catalog.test.ts`, which enforces the filing rules.

| Repo | ★ | Kind |
|---|---:|---|
| [`tech-leads-club/agent-skills`](https://github.com/tech-leads-club/agent-skills) | 6.8k | validated skill registry |
| [`xingkongliang/skills-manager`](https://github.com/xingkongliang/skills-manager) | 5.0k | desktop app, syncs skills across 50+ tools |
| [`microsoft/apm`](https://github.com/microsoft/apm) | 3.9k | "agent package manager" |
| [`Observal/Observal`](https://github.com/Observal/Observal) | 3.4k | self-hosted registry with inspection |
| [`runkids/skillshare`](https://github.com/runkids/skillshare) | 2.7k | one-command sync across CLIs |
| [`Leon-Drq/openagentskill`](https://github.com/Leon-Drq/openagentskill) | 0.4k | "npm for skills" — starred |

**Verdict.** Keep the catalog. None of these does what yours does: curate *which* rows from 20
upstream repos are installed, with tests that hold the filing rules. `microsoft/apm` is the one
to watch. If a manifest standard emerges, it's the likeliest source, and the catalog could
emit it.

## 6. Rules across harnesses

**You run:** six rule trackers in `config/rules/` plus a separate `config/cursor/`.

| Repo | ★ | Note |
|---|---:|---|
| [`intellectronica/ruler`](https://github.com/intellectronica/ruler) | 2.9k | one rules source → every agent's format |
| [`steipete/agent-rules`](https://github.com/steipete/agent-rules) | 5.7k | **archived** since 09-17 — drop it from consideration |

**Verdict.** Unchanged from 09-17. `ruler` is still the only tool aimed squarely at the
`config/rules/` ↔ `config/cursor/` duplication. It's small, so treat it as an experiment on one
tracker first.

## 7. Skill security — the gap

**You run:** nothing. The catalog installs from 21 cloned repos, and nothing reads a skill before it's installed.

| Repo | ★ | Kind |
|---|---:|---|
| [`NVIDIA/SkillSpector`](https://github.com/NVIDIA/SkillSpector) | 18.3k | security scanner for agent skills |
| [`Tencent/AI-Infra-Guard`](https://github.com/Tencent/AI-Infra-Guard) | 6.6k | red-team platform incl. skills scan |
| [`snyk/agent-scan`](https://github.com/snyk/agent-scan) | 3.1k | scans agents, MCP servers and skills |
| [`cisco-ai-defense/skill-scanner`](https://github.com/cisco-ai-defense/skill-scanner) | 2.6k | skill scanner |

**Verdict.** This was item 3 on 09-17, and it now has a clear winner: **`SkillSpector`**. It's
purpose-built for skills and has vendor backing. Run it over `repos/` before `catalog sync`,
or as a step inside the catalog skill.

## 8. Skill authoring and quality

**You run:** `writing-amazing-skills` (with CRAFT/REVIEW/VOICE/WRITING references) and the
`skill-telemetry` hook. `skill-creator` sits in the plugin wishlist, uninstalled.

| Repo | ★ | Kind |
|---|---:|---|
| [`agentskills/agentskills`](https://github.com/agentskills/agentskills) | 25.7k | the Agent Skills **spec** |
| [`yusufkaraaslan/Skill_Seekers`](https://github.com/yusufkaraaslan/Skill_Seekers) | 15.0k | docs/repos/PDFs → skills |
| [`alchaincyf/darwin-skill`](https://github.com/alchaincyf/darwin-skill) | 6.1k | evaluate → improve loop |
| [`rebelytics/one-skill-to-rule-them-all`](https://github.com/rebelytics/one-skill-to-rule-them-all) | 2.9k | meta-skill that edits skills |
| [`yaojingang/yao-meta-skill`](https://github.com/yaojingang/yao-meta-skill) | 2.6k | engineering + eval + governance |
| [`microsoft/SkillOpt`](https://github.com/microsoft/SkillOpt) | 17.5k | text-space skill optimizer — starred |

**Verdict.** Keep yours. It's a stance and a craft guide, and these are generators and loops.
Add the **`agentskills` spec** as a reference inside `writing-amazing-skills`, since it's the
contract your skills are measured against. `SkillOpt` (starred) and `darwin-skill` are the two
to try if telemetry ever shows a skill that never fires.

## 9. Guard hooks

**You run:** `skill-telemetry.sh` (installed), `ssot-guard.sh` (not installed), and the Biome
PostToolUse hooks from `biome-hooks`. **You also star:** `no-vibes`, `llm-dark-patterns`, `govctl`.

| Repo | ★ | Guards against |
|---|---:|---|
| [`Dicklesworthstone/destructive_command_guard`](https://github.com/Dicklesworthstone/destructive_command_guard) | 6.0k | destructive git/shell commands |
| [`disler/claude-code-hooks-mastery`](https://github.com/disler/claude-code-hooks-mastery) | 3.9k | reference hooks for every event |
| [`sheeki03/tirith`](https://github.com/sheeki03/tirith) | 2.7k | homograph URLs, pipe-to-shell |
| [`nizos/tdd-guard`](https://github.com/nizos/tdd-guard) | 2.4k | skipping TDD |
| [`waitdeadai/no-vibes`](https://github.com/waitdeadai/no-vibes) · [`llm-dark-patterns`](https://github.com/waitdeadai/llm-dark-patterns) | <0.1k | false-success closeouts — starred |

**Verdict.** Two actions. First, **install your own `ssot-guard`**: it's written, tracked and
set to `installed: false`. Second, add **`destructive_command_guard`**, since it's the one
guard every autonomous skill in `ai-agents.yaml` (`autopilot`, `autonomous-loops`) assumes
exists. `tdd-guard` is only worth adding if `tdd-workflow` becomes a habit.

## 10. Code review and waste

**You run:** `cold-warm-review`, `refactoring-pass`, the `sniff-detective` and `minimalist`
agents, and `code-review` (mattpocock). **You also star:** `open-code-review`, `fallow`, `skylos`.

| Repo | ★ | Kind |
|---|---:|---|
| [`alibaba/open-code-review`](https://github.com/alibaba/open-code-review) | 41.1k | hybrid review system — starred |
| [`The-PR-Agent/pr-agent`](https://github.com/The-PR-Agent/pr-agent) | 13.1k | PR reviewer |
| [`repowise-dev/repowise`](https://github.com/repowise-dev/repowise) | 7.0k | code-health scores |
| [`kucherenko/jscpd`](https://github.com/kucherenko/jscpd) | 6.3k | copy/paste detector, 220+ languages |
| [`fallow-rs/fallow`](https://github.com/fallow-rs/fallow) | 4.9k | TS/JS static analysis — starred |
| [`sentrux/sentrux`](https://github.com/sentrux/sentrux) | 3.3k | architectural sensor for agents |

**Verdict.** Your review stack is judgement; it has no *measurement* under it. Give
`sniff-detective` one deterministic input: **`jscpd`**, which finds duplication, a waste signal
no prompt finds reliably. `fallow` does the same job for TS and is already starred.

## 11. Spec-driven planning

**You run:** `to-spec`, `to-tickets`, `grill-with-docs` and `wayfinder` (mattpocock), and `architecture-decision-records` (ECC).

| Repo | ★ | Note |
|---|---:|---|
| [`github/spec-kit`](https://github.com/github/spec-kit) | 138.8k | GitHub's SDD toolkit |
| [`Fission-AI/OpenSpec`](https://github.com/Fission-AI/OpenSpec) | 70.3k | SDD for AI assistants |
| [`gsd-build/get-shit-done`](https://github.com/gsd-build/get-shit-done) | 64.5k | **archived** |
| [`bmad-code-org/BMAD-METHOD`](https://github.com/bmad-code-org/BMAD-METHOD) | 53.4k | agile-with-agents method |

**Verdict.** No change needed. The mattpocock skills are lighter and already installed. If you
ever want a heavier process, `spec-kit` is the one with an owner that will outlast the trend.

## 12. Orchestration

**You run:** `team-agent-orchestration`, `claude-devfleet`, `council`, `parallel-execution-optimizer` (ECC), and `autopilot` (omc). **You also star:** `orca`, `herdr`.

| Repo | ★ | Kind |
|---|---:|---|
| [`stablyai/orca`](https://github.com/stablyai/orca) | 77.9k | ADE for a fleet of agents — starred |
| [`code-yeongyu/oh-my-openagent`](https://github.com/code-yeongyu/oh-my-openagent) | 69.4k | OpenCode orchestration layer |
| [`herdrdev/herdr`](https://github.com/herdrdev/herdr) | 40.7k | terminal runtime for agents — starred |
| [`wshobson/agents`](https://github.com/wshobson/agents) | 39.9k | multi-harness plugin marketplace |
| [`BloopAI/vibe-kanban`](https://github.com/BloopAI/vibe-kanban) | 28.2k | kanban over coding agents |
| [`smtg-ai/claude-squad`](https://github.com/smtg-ai/claude-squad) | 8.5k | manage many terminal agents |

**Verdict.** `agent-orchestration.yaml` has eight rows installed and you star two orchestration
*apps*. That's enough surface. Before adding any, use `skill-telemetry` to see which of the
eight actually fire.

## 13. Deep research

**You run:** `autoresearch` (omc, via `karpathy/autoresearch`), `research` (mattpocock), and
`research-ops` (ECC). **You also star:** `hyperresearch`, `claude-deep-research-skill`.

| Repo | ★ | Kind |
|---|---:|---|
| [`mvanhorn/last30days-skill`](https://github.com/mvanhorn/last30days-skill) | 62.8k | recent-signal research across Reddit/X/HN |
| [`assafelovic/gpt-researcher`](https://github.com/assafelovic/gpt-researcher) | 29.6k | autonomous research agent |
| [`jordan-gibbs/hyperresearch`](https://github.com/jordan-gibbs/hyperresearch) | 3.5k | Claude Code deep-research — starred |

**Verdict.** Three installed and two starred already cover this. `last30days-skill` is
the one with a distinct angle (recency and social sources), if that's a need.

## 14. Diagrams

**You run:** `mermaid-diagrams` (custom, evidence-traced Mermaid) and `archify` (cloned, starred).

| Repo | ★ | Output |
|---|---:|---|
| [`cathrynlavery/diagram-design`](https://github.com/cathrynlavery/diagram-design) | 42.4k | editorial HTML + SVG ("no Mermaid slop") |
| [`d2lang/d2`](https://github.com/d2lang/d2) | 25.5k | D2 diagram language |
| [`yizhiyanhua-ai/fireworks-tech-graph`](https://github.com/yizhiyanhua-ai/fireworks-tech-graph) | 11.5k | SVG/PNG tech diagrams |
| [`Agents365-ai/drawio-skill`](https://github.com/Agents365-ai/drawio-skill) | 9.7k | draw.io from code/IaC/SQL |
| [`likec4/likec4`](https://github.com/likec4/likec4) | 5.7k | architecture-as-code (C4) |
| [`coleam00/excalidraw-diagram-skill`](https://github.com/coleam00/excalidraw-diagram-skill) | 4.9k | Excalidraw |

**Verdict.** Keep `mermaid-diagrams`. Its evidence-tracing is the part no competitor has. If you
want a second renderer for polished output, **`diagram-design`** is the natural pair: Mermaid
for truth, diagram-design for presentation.

## 15. Obsidian

**You run:** `custom/skills/obsidian/`, with `obsidian-syntax`, `obsidian-todo`, `obsidian-vault` and
`save-session`. **You also star:** `axton-obsidian-visual-skills`, `claude-canvas`, `second-brain-os`, `smart-second-brain`.

| Repo | ★ | Kind |
|---|---:|---|
| [`kepano/obsidian-skills`](https://github.com/kepano/obsidian-skills) | 48.9k | agent skills for Obsidian CLI + open formats, from Obsidian's CEO |
| [`YishenTu/claudian`](https://github.com/YishenTu/claudian) | 15.5k | Claude Code inside the vault |
| [`AgriciDaniel/claude-obsidian`](https://github.com/AgriciDaniel/claude-obsidian) | 15.2k | self-organizing second brain |
| [`logancyang/obsidian-copilot`](https://github.com/logancyang/obsidian-copilot) | 7.8k | agents in Obsidian |

**Verdict. New, and the highest-leverage diff in this list.** `kepano/obsidian-skills` covers the
same ground as your `obsidian-syntax` and `obsidian-vault`, and comes from the person who
defines the formats. Diff them file by file. Where kepano's is correct and yours only restates
it, **adopt his** and keep your `obsidian-todo` and `save-session`, which are yours alone.

## 16. Writing and anti-slop

**You run:** `sharpening-wording`, `receipts`, the `information-report` rule, and `humanizer` (cloned). **You also star:** `no-ai-slop`.

| Repo | ★ | Kind |
|---|---:|---|
| [`blader/humanizer`](https://github.com/blader/humanizer) | 52.0k | **yours** |
| [`petergyang/no-ai-slop`](https://github.com/petergyang/no-ai-slop) | 11.2k | 20+ slop patterns — starred |
| [`conorbronsdon/avoid-ai-writing`](https://github.com/conorbronsdon/avoid-ai-writing) | 4.7k | audit + rewrite |
| [`Nanako0129/sepia`](https://github.com/Nanako0129/sepia) | 2.8k | de-AI writing skill |

**Verdict.** Covered. `sharpening-wording` and `receipts` do something none of these do: they
check claims, not just tone. Leave it.

## 17. Frontend design skills

**You run** (cloned): `taste-skill`, `impeccable`, `ui-ux-pro-max`, and `awesome-design-md` (starred).

| Repo | ★ | Kind |
|---|---:|---|
| [`emilkowalski/skills`](https://github.com/emilkowalski/skills) | 41.1k | design-engineer skills |
| [`Nutlope/hallmark`](https://github.com/Nutlope/hallmark) | 29.1k | anti-slop design skill |
| [`alchaincyf/huashu-design`](https://github.com/alchaincyf/huashu-design) | 24.4k | HTML-native design skill |
| [`shadcn-ui/lint`](https://github.com/shadcn-ui/lint) | 2.8k | **agent-first linter** for Tailwind design systems |

**Verdict.** You have three taste skills. What's missing is enforcement: **`shadcn-ui/lint`**
turns design rules into a linter the agent must pass. It's brand new (September) and small, but
it's the only deterministic check in this band. It pairs with `css-engineering`.

## 18. Documents to Markdown

**You star (none installed):** `docling`, `markpdfdown`, `anydoc`, `Stirling-PDF`.

| Repo | ★ | Kind |
|---|---:|---|
| [`microsoft/markitdown`](https://github.com/microsoft/markitdown) | 187.0k | Office/PDF → Markdown, Python |
| [`opendatalab/MinerU`](https://github.com/opendatalab/MinerU) | 80.6k | complex PDFs → Markdown/JSON |
| [`docling-project/docling`](https://github.com/docling-project/docling) | 67.9k | starred |
| [`datalab-to/marker`](https://github.com/datalab-to/marker) | 40.0k | PDF → Markdown |
| [`firecrawl/anydoc`](https://github.com/firecrawl/anydoc) | 22.0k | Rust, many formats — starred |

**Verdict.** Four stars, none in the catalog. It's fine as a toolbox, but if one goes into a
skill, make it **`markitdown`** (widest format coverage, simplest install). Reach for `MinerU`
only for layout-heavy PDFs.

## 19. MCP servers — the other gap

**You run:** no MCP rows anywhere in `config/`. `context7` and `github` sit in the plugin wishlist with `installed: false`.

| Repo | ★ | Why |
|---|---:|---|
| [`upstash/context7`](https://github.com/upstash/context7) | 62.4k | current library docs; already in your wishlist |
| [`ChromeDevTools/chrome-devtools-mcp`](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 52.6k | browser debugging for frontend work |
| [`microsoft/playwright-mcp`](https://github.com/microsoft/playwright-mcp) | 37.6k | already in your wishlist as a plugin |
| [`github/github-mcp-server`](https://github.com/github/github-mcp-server) | 33.2k | official GitHub server |

**Verdict.** Flip `context7` and `github` to `installed: true` in `config/claude/plugins.yaml`.
They're already curated; they just never got switched on.

# Part 2 — Terminal and CLI

Your stack from the stars: **kitty** and **warp** (terminals), a **ghostty** config generator, **NvChad**,
**fzf**, **lazygit**, **yazi** *and* **superfile**, and **thefuck**. TUI frameworks: **bubbletea**,
**ratatui**, **ink**. The `cli-engineering` customRepo already covers **shellcheck**, **bats**
and **shfmt**.

| Area | You have | Top-starred alternatives | Verdict |
|---|---|---|---|
| Terminal | kitty 35.1k, warp 65.2k | [`ghostty`](https://github.com/ghostty-org/ghostty) 61.5k, [`wezterm`](https://github.com/wezterm/wezterm) 29.0k | You star a *Ghostty config generator* but not Ghostty. Pick one daily terminal; three is the smell. |
| Editor distro | NvChad 28.5k | [`LazyVim`](https://github.com/LazyVim/LazyVim) 27.5k | Equivalent; stay. |
| File manager | yazi 42.4k, superfile 23.4k | — | Two starred for one job. yazi is the stronger project; drop one. |
| Git TUI | lazygit 82.7k | [`gitui`](https://github.com/gitui-org/gitui) 22.5k | lazygit wins. |
| Navigation / history / prompt | — | [`zoxide`](https://github.com/ajeetdsouza/zoxide) 39.7k, [`atuin`](https://github.com/atuinsh/atuin) 31.8k, [`starship`](https://github.com/starship/starship) 60.0k | **The real gap.** None starred; these are the three most-adopted shell upgrades after fzf. |
| Multiplexer | — (herdr for agents) | [`zellij`](https://github.com/zellij-org/zellij) 35.5k | Optional; herdr covers the agent case. |
| Reviewing agent diffs | — | [`modem-dev/hunk`](https://github.com/modem-dev/hunk) 9.4k, [`agavra/tuicr`](https://github.com/agavra/tuicr) 3.2k | New category: terminal diff viewers built for reviewing agent output. `hunk` fits `cold-warm-review`. |
| Shell script authoring | cli-engineering (shellcheck, bats, shfmt) | [`gum`](https://github.com/charmbracelet/gum) 24.4k, [`vhs`](https://github.com/charmbracelet/vhs) 21.0k, [`bashly`](https://github.com/bashly-framework/bashly) 2.5k | Add **gum** to `shell-cli-authoring` (interactive prompts) and **vhs** to `shell-cli-docs` (recorded demos). Neither is referenced today. |
| TUI frameworks | bubbletea, ratatui, ink | [`textual`](https://github.com/Textualize/textual) 37.3k, [`opentui`](https://github.com/anomalyco/opentui) 13.4k | Covered for Go/Rust/TS; add textual only if Python TUIs come up. |
| Dotfiles | — | [`chezmoi`](https://github.com/twpayne/chezmoi) 21.7k, [`omacom/omarchy`](https://github.com/omacom/omarchy) 43.1k | You star six Hyprland dotfile repos and manage none. `chezmoi` is the tool; `omarchy` is the opinionated Hyprland/Arch setup your ricing stars orbit. |

# Part 3 — Design, diagrams and docs beyond agents

| Area | You have | Worth knowing | Verdict |
|---|---|---|---|
| Whiteboards | excalidraw 132.9k, tldraw 50.6k | [`drawio`](https://github.com/jgraph/drawio) 8.3k | Covered. |
| Text-to-diagram | mermaid 90.4k | [`d2`](https://github.com/d2lang/d2) 25.5k, [`plantuml`](https://github.com/plantuml/plantuml) 13.3k, [`kroki`](https://github.com/yuzutech/kroki) 4.3k | Mermaid is right for GitHub-rendered docs. `kroki` is the escape hatch if you need several formats behind one API. |
| Slides from Markdown | — | [`slidev`](https://github.com/slidevjs/slidev) 48.8k, [`marp`](https://github.com/marp-team/marp) 12.6k | Only if you present; nothing in the catalog needs it. |
| Docs sites | blume 1.7k (starred) | [`docusaurus`](https://github.com/facebook/docusaurus) 66.3k, [`starlight`](https://github.com/withastro/starlight) 9.3k | `blume` is new and "for humans and agents"; `starlight` is the safe pick. |
| Markdown lint | — | [`markdownlint`](https://github.com/DavidAnson/markdownlint) 6.4k, [`textlint`](https://github.com/textlint/textlint) 3.2k | This repo is mostly Markdown. `markdownlint` in pre-commit is cheap insurance. |
| ADRs | `architecture-decision-records` (ECC) | [`adr/madr`](https://github.com/adr/madr), [`adr-tools`](https://github.com/npryce/adr-tools) 5.7k | Covered by the skill. |

# Final verdict

**Act on seven things, in order of cost:**

1. **Star the nine repos you already clone.** Zero cost, and it fixes the profile signal.
2. **Install your own `ssot-guard`** and flip `context7` and `github` on in `config/claude/plugins.yaml`. All three are already curated.
3. **Add `NVIDIA/SkillSpector`** before `catalog sync`. It was the skill-scanner gap on 09-17; it now has a clear candidate.
4. **Add `claude-context`** beside codegraph and graphify for semantic search, and stop starring graph tools.
5. **Diff `custom/skills/obsidian` against `kepano/obsidian-skills`.** Adopt his format skills and keep your todo and session skills.
6. **Pick one memory tool (`claude-mem`)** and one input compressor (`rtk`), and stop starring more in either area.
7. **Add `destructive_command_guard`** before leaning on `autopilot` or `autonomous-loops`.

**Carried over, smaller:** `ruler` for the rules duplication; `gum` and `vhs` into
cli-engineering; `jscpd` under `sniff-detective`; `shadcn-ui/lint` for design enforcement.

**What to trust.** The head-to-heads, because both halves are checkable: the competitor's
README, and your own `config/` and `custom/`. Trust star counts far less. **Nothing was
installed.**
