# Summary

Content to harvest into `config/`, not software to run: skill packs, rule sets, config
templates, awesome-lists, specs and internals docs. Each row names the tracker or customRepo
it would feed.

**The one to act on: `anthropics/claude-plugins-official`.** Your `config/claude/plugins.yaml`
is already a wishlist drawn from it, so it should be tracked as a source, not rediscovered each
run. After that, the language packs map straight onto `customRepos/`: two Go packs for
`go-engineering`, and web-quality skills for `css-engineering`. Everything else is reference.

★ locates a repo in the 2026-09-25 sweep. It doesn't rank it.

# Collections

## Tier 1 — sources that should feed the catalog directly

| Repo | ★ | Feeds | Why |
|---|---:|---|---|
| [`anthropics/claude-plugins-official`](https://github.com/anthropics/claude-plugins-official) | 36.8k | `config/claude/plugins.yaml` | The source your plugin wishlist is already drawn from. Clone it into `repos/` so sync can diff against it. |
| [`anthropics/claude-plugins-community`](https://github.com/anthropics/claude-plugins-community) | 4.4k | `config/claude/plugins.yaml` | Community marketplace mirror; second source for the same tracker. |
| [`agentskills/agentskills`](https://github.com/agentskills/agentskills) | 25.7k | `writing-amazing-skills` | The Agent Skills spec. A reference, not rows. |
| [`hesreallyhim/awesome-claude-code`](https://github.com/hesreallyhim/awesome-claude-code) | 54.6k | discovery | The best-maintained index of the space; read it before the next scan. |

## Tier 2 — language and vendor packs, mapped to `customRepos/`

| Repo | ★ | Feeds |
|---|---:|---|
| [`JetBrains/go-modern-guidelines`](https://github.com/JetBrains/go-modern-guidelines) | 3.7k | `go-engineering` (0 of 6 rows installed) — JetBrains' guidance on modern Go |
| [`samber/cc-skills-golang`](https://github.com/samber/cc-skills-golang) | 3.3k | `go-engineering` |
| [`addyosmani/web-quality-skills`](https://github.com/addyosmani/web-quality-skills) | 2.8k | `css-engineering` / `react-engineering` — Lighthouse & Core Web Vitals |
| [`antonbabenko/terraform-skill`](https://github.com/antonbabenko/terraform-skill) | 2.4k | `devops.yaml` |
| [`supabase/agent-skills`](https://github.com/supabase/agent-skills) | 2.7k | `backend.yaml`, if Supabase is in play |
| [`dotnet/skills`](https://github.com/dotnet/skills) · [`microsoft/skills`](https://github.com/microsoft/skills) · [`NVIDIA/skills`](https://github.com/NVIDIA/skills) | 5.5k · 3.1k · 3.4k | only if those stacks come up |
| [`lirantal/nodejs-cli-apps-best-practices`](https://github.com/lirantal/nodejs-cli-apps-best-practices) | 4.1k | `cli-engineering`, if it grows beyond shell |

## Tier 3 — big general skill packs

Most of these overlap the ECC and mattpocock rows you already install. Read them for gaps; don't clone them wholesale.

| Repo | ★ | Note |
|---|---:|---|
| [`garrytan/gstack`](https://github.com/garrytan/gstack) | 134.2k | 23 opinionated role tools (CEO, designer, eng) |
| [`coreyhaines31/marketingskills`](https://github.com/coreyhaines31/marketingskills) | 51.5k | the reference marketing pack; `content-writing.yaml` has marketing rows but none installed |
| [`wshobson/agents`](https://github.com/wshobson/agents) | 39.9k | multi-harness plugin marketplace |
| [`mukul975/Anthropic-Cybersecurity-Skills`](https://github.com/mukul975/Anthropic-Cybersecurity-Skills) | 33.4k | 817 skills mapped to MITRE etc.; `security.yaml` is ECC-only today |
| [`alirezarezvani/claude-skills`](https://github.com/alirezarezvani/claude-skills) | 26.4k | 380 skills |
| [`trailofbits/skills`](https://github.com/trailofbits/skills) | 7.2k | security research from a firm that does it; better signal than size |
| [`antfu/skills`](https://github.com/antfu/skills) | 5.9k | curated by Anthony Fu; small and high-signal for TS/Vue |

## Tier 4 — subagent collections (your `custom/agents/` has two)

| Repo | ★ | Note |
|---|---:|---|
| [`VoltAgent/awesome-claude-code-subagents`](https://github.com/VoltAgent/awesome-claude-code-subagents) | 25.3k | 100+ subagents |
| [`VoltAgent/awesome-codex-subagents`](https://github.com/VoltAgent/awesome-codex-subagents) | 6.2k | Codex equivalents |

Your `sniff-detective` and `minimalist` are sharper than anything generic here. Read these lists
only for *roles* you lack (e.g. a security reviewer), not for replacements.

## Tier 5 — design skill and DESIGN.md collections

| Repo | ★ | Note |
|---|---:|---|
| [`emilkowalski/skills`](https://github.com/emilkowalski/skills) | 41.1k | design-engineer skills |
| [`Dammyjay93/interface-design`](https://github.com/Dammyjay93/interface-design) | 5.7k | "craft, memory and enforcement" for UI |
| [`VoltAgent/awesome-claude-design`](https://github.com/VoltAgent/awesome-claude-design) | 3.9k | 68 DESIGN.md inspirations; sibling of your starred `awesome-design-md` |
| [`bergside/awesome-design-skills`](https://github.com/bergside/awesome-design-skills) | 2.9k | 67 DESIGN.md/SKILL.md files |
| [`Owl-Listener/designer-skills`](https://github.com/Owl-Listener/designer-skills) | 2.8k | designer workflows |

## Tier 6 — config and setup templates

| Repo | ★ | Note |
|---|---:|---|
| [`diet103/claude-code-infrastructure-showcase`](https://github.com/diet103/claude-code-infrastructure-showcase) | 10.0k | skill **auto-activation via hooks**. That's the problem `skill-telemetry` measures, solved from the other side |
| [`ChrisWiles/claude-code-showcase`](https://github.com/ChrisWiles/claude-code-showcase) | 6.1k | full project config example |
| [`trailofbits/claude-code-config`](https://github.com/trailofbits/claude-code-config) | 2.1k | opinionated defaults from a security firm |
| [`centminmod/my-claude-code-setup`](https://github.com/centminmod/my-claude-code-setup) | 2.6k | CLAUDE.md memory-bank pattern |

## Tier 7 — reference and internals

| Repo | ★ | Note |
|---|---:|---|
| [`x1xhlol/system-prompts-and-models-of-ai-tools`](https://github.com/x1xhlol/system-prompts-and-models-of-ai-tools) | 143.9k | system prompts across tools |
| [`dair-ai/Prompt-Engineering-Guide`](https://github.com/dair-ai/Prompt-Engineering-Guide) | 78.6k | standard prompt/context engineering reference |
| [`shareAI-lab/learn-claude-code`](https://github.com/shareAI-lab/learn-claude-code) | 77.6k | build a nano harness from zero |
| [`luongnv89/claude-howto`](https://github.com/luongnv89/claude-howto) | 41.7k | example-driven guide |
| [`anthropics/prompt-eng-interactive-tutorial`](https://github.com/anthropics/prompt-eng-interactive-tutorial) | 38.3k | Anthropic's own tutorial |
| [`humanlayer/12-factor-agents`](https://github.com/humanlayer/12-factor-agents) | 26.4k | principles; pairs with your `engineering-discipline` rule |
| [`Piebald-AI/claude-code-system-prompts`](https://github.com/Piebald-AI/claude-code-system-prompts) | 12.8k | Claude Code's prompt, tool descriptions, subagent prompts |
| [`ai-boost/awesome-harness-engineering`](https://github.com/ai-boost/awesome-harness-engineering) | 4.5k | harness tools, evals, memory, MCP |

## Tier 8 — MCP directories

| Repo | ★ | Note |
|---|---:|---|
| [`punkpeye/awesome-mcp-servers`](https://github.com/punkpeye/awesome-mcp-servers) | 95.5k | the main index |
| [`modelcontextprotocol/servers`](https://github.com/modelcontextprotocol/servers) | 90.6k | reference servers |
| [`modelcontextprotocol/registry`](https://github.com/modelcontextprotocol/registry) | 7.3k | the official registry service |

`config/` has no MCP tracker at all. If MCP rows ever get a tracker, these three are its sources.

## How to read the star counts here

Collections in this band grow by being *listed*, not used. A 100k★ skill pack says more about
its launch than about whether its skills fire. The picks above are chosen on the gap they fill
in a named tracker. Where a small repo beats a big one (`trailofbits/skills` over the
380-skill packs), that's deliberate.

# Final verdict

1. **Track `anthropics/claude-plugins-official` as a source** of `config/claude/plugins.yaml`.
2. **Feed `go-engineering`** from `JetBrains/go-modern-guidelines` and `samber/cc-skills-golang`. Six customRepos have nothing installed (go, java, k8s, spring, css, react), and Go is the only one with two fresh sources, one of them from a vendor.
3. **Read `diet103/claude-code-infrastructure-showcase`** next to your `skill-telemetry` hook. It attacks the same "does the skill fire?" problem.
4. Everything else is reference; skim it when a specific gap shows up.
