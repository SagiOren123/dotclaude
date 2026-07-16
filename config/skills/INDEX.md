# Skills Catalog

Curated tracker per category — the source of truth for what's worth loading and what's actually installed in `~/.claude/skills/`. Each file is a YAML tracker: a top-level `entries:` list of rows (`name`, `path`, `install`, `source`, `status`, `why`), not a full listing of every skill that exists upstream.

## Status Values

The `status` field records desired install state, which `/catalog sync` enforces against `~/.claude/`.

| Status | Meaning |
|---|---|
| `installed` | Should be present in `~/.claude/skills/` (sync installs it) |
| `not-installed` | Should not be installed (sync leaves it out) |

| Category | File |
|---|---|
| AI Agents | [ai-agents.yaml](ai-agents.yaml) |
| Frontend | [frontend.yaml](frontend.yaml) |
| Backend | [backend.yaml](backend.yaml) |
| Testing | [testing.yaml](testing.yaml) |
| Security | [security.yaml](security.yaml) |
| DevOps | [devops.yaml](devops.yaml) |
| Languages | [languages.yaml](languages.yaml) |
| Content & Writing | [content-writing.yaml](content-writing.yaml) |
| Product Management | [product-management.yaml](product-management.yaml) |
| CLI Tools | [cli-tools.yaml](cli-tools.yaml) |
| Shell Scripting | [shell-scripting.yaml](shell-scripting.yaml) |
| TypeScript | [typescript.yaml](typescript.yaml) |
| Python | [python.yaml](python.yaml) |
| Productivity | [productivity.yaml](productivity.yaml) |
| Engineering Workflow | [engineering-workflow.yaml](engineering-workflow.yaml) |
| Custom | [custom.yaml](custom.yaml) |
| Agent Orchestration & Self-Improvement | [agent-orchestration.yaml](agent-orchestration.yaml) |

## Workspace Source Projects

Where candidates for these picks are sourced from, if you want to browse beyond the curated list:

| Project | Path | What it contains |
|---|---|---|
| ECC | `repos/everything-claude-code/skills/` | 277 skills across all domains |
| skills | `repos/skills/skills/` | Matt Pocock engineering & productivity skills |
| oh-my-claudecode | `repos/oh-my-claudecode/` | 40 multi-agent orchestration & workflow skills |
| compound-engineering | `repos/compound-engineering-plugin/skills/` | 29 CE workflow skills |
| CLI-Anything | `repos/CLI-Anything/skills/` | 50+ desktop/CLI tool skills |
| pm-skills | `repos/pm-skills/` | Product management skills |
| impeccable | `repos/impeccable/` | Frontend design skill |
| taste-skill | `repos/taste-skill/` | 12 visual taste / design direction skills |
| ui-ux-pro-max | `repos/ui-ux-pro-max-skill/` | 7 UI/UX depth skills |
| webgpu | `repos/webgpu-claude-skill/` | WebGPU patterns |
| best-practices | `repos/best-practices/` | Engineering kernel |
| other-skills | `repos/other-skills/` | Karpathy guidelines |
| custom | `custom/skills/` | User-authored custom skills |
| cli-engineering | `customRepos/cli-engineering/skills/` | 5 shell/CLI skills — authoring, review, docs, testing, standards reference |
| ts-engineering | `customRepos/ts-engineering/skills/` | 6 TypeScript language & type-system skills — reference, types, generics, assertions, config, testing |
| python-engineering | `customRepos/python-engineering/skills/` | 6 Python language & standards skills — reference, idioms, typing, data-modeling, tooling, testing |

Note: `repos/firecrawl/` is *not* a skill source in this clone — it's the core Firecrawl product monorepo with empty placeholder stub dirs (`firecrawl-cli-skills/`, `firecrawl-skills/`) pointing at separate, uncloned sibling repos. Any `firecrawl:*` skills in use come from an installed plugin elsewhere, unrelated to this checkout.
