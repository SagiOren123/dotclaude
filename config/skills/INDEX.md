# Skills Catalog

Curated tracker per category — the source of truth for what's worth loading and the desired install state for `~/.claude/skills/` (enforced by sync). Each file is a YAML tracker: a top-level `entries:` list of rows (`name`, optional `description`, `installed`, `source`, `path`), not a full listing of every skill that exists upstream.

## `installed` field

Records desired install state, which sync enforces against `~/.claude/`. What sync does with each
value is specified once, in [`custom/skills/catalog/SKILL.md`](../../custom/skills/catalog/SKILL.md).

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
| Shell / CLI Engineering | [cli-engineering.yaml](cli-engineering.yaml) |
| TypeScript Engineering | [ts-engineering.yaml](ts-engineering.yaml) |
| Python Engineering | [python-engineering.yaml](python-engineering.yaml) |
| Go Engineering | [go-engineering.yaml](go-engineering.yaml) |
| Java Engineering | [java-engineering.yaml](java-engineering.yaml) |
| Spring Engineering | [spring-engineering.yaml](spring-engineering.yaml) |
| React Engineering | [react-engineering.yaml](react-engineering.yaml) |
| CSS Engineering | [css-engineering.yaml](css-engineering.yaml) |
| Kubernetes Engineering | [k8s-engineering.yaml](k8s-engineering.yaml) |
| Productivity | [productivity.yaml](productivity.yaml) |
| Engineering Workflow | [engineering-workflow.yaml](engineering-workflow.yaml) |
| Custom | [custom.yaml](custom.yaml) |
| Agent Orchestration & Self-Improvement | [agent-orchestration.yaml](agent-orchestration.yaml) |

## Workspace Source Projects

Where candidates for these picks are sourced from, if you want to browse beyond the curated list.
`repos/*` rows carry no counts — they are external clones that change on every pull, so count them
when you need one: `ls -1d <path>/*/ | wc -l`.

| Project | Path | What it contains |
|---|---|---|
| ECC | `repos/everything-claude-code/skills/` | Skills across all domains |
| skills | `repos/skills/skills/` | Matt Pocock engineering & productivity skills |
| oh-my-claudecode | `repos/oh-my-claudecode/` | Multi-agent orchestration & workflow skills |
| compound-engineering | `repos/compound-engineering-plugin/skills/` | CE workflow skills |
| CLI-Anything | `repos/CLI-Anything/skills/` | Desktop/CLI tool skills |
| pm-skills | `repos/pm-skills/` | Product management skills |
| impeccable | `repos/impeccable/` | Frontend design skill |
| taste-skill | `repos/taste-skill/` | Visual taste / design direction skills |
| ui-ux-pro-max | `repos/ui-ux-pro-max-skill/` | UI/UX depth skills |
| webgpu | `repos/webgpu-claude-skill/` | WebGPU patterns |
| best-practices | `repos/best-practices/` | Engineering kernel |
| custom | `custom/skills/` | User-authored custom skills |
| cli-engineering | `customRepos/cli-engineering/skills/` | 5 shell/CLI skills — authoring, review, docs, testing, standards reference |
| ts-engineering | `customRepos/ts-engineering/skills/` | 6 TypeScript language & type-system skills — reference, types, generics, assertions, config, testing |
| python-engineering | `customRepos/python-engineering/skills/` | 6 Python language & standards skills — reference, idioms, typing, data-modeling, tooling, testing |
| go-engineering | `customRepos/go-engineering/skills/` | 6 Go language & standards skills — reference, idioms, errors, concurrency, tooling, testing |
| java-engineering | `customRepos/java-engineering/skills/` | 5 Java language-core skills — modern idioms, API design, collections/streams, concurrency, errors/nullability |
| spring-engineering | `customRepos/spring-engineering/skills/` | 5 Spring Boot skills — DI/config, REST API, Data JPA, security, testing |
| react-engineering | `customRepos/react-engineering/skills/` | 5 React skills — components, hooks, state/data, forms, performance |
| css-engineering | `customRepos/css-engineering/skills/` | 5 CSS skills — architecture, design tokens, layout, interaction, performance |
| k8s-engineering | `customRepos/k8s-engineering/skills/` | 5 Kubernetes skills — workloads, networking, security, config/delivery, troubleshooting |

Note: `repos/firecrawl/` is *not* a skill source in this clone — it's the core Firecrawl product monorepo with stub dirs (`firecrawl-cli-skills/`, `firecrawl-skills/`; README only) pointing at separate, uncloned sibling repos. Any `firecrawl:*` skills in use come from an installed plugin elsewhere, unrelated to this checkout.
