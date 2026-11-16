# Repos

Upstream clones live in `repos/`, which is gitignored. Nothing in `repos/` is installed. They are the source to refresh vendored items from, plus reference reading.

```bash
mkdir -p repos && cd repos
```

## Vendored upstreams

`config/` and `archive/` hold copies from these repos. Each copy's index row records its upstream path and commit. To refresh one, `git -C repos/<repo> pull`, copy the path again over the vendored copy, and update the commit in its `index.md` row.

```bash
git clone --depth=1 https://github.com/affaan-m/everything-claude-code.git
git clone --depth=1 https://github.com/mattpocock/skills.git
git clone --depth=1 https://github.com/Yeachan-Heo/oh-my-claudecode.git
git clone --depth=1 https://github.com/EveryInc/compound-engineering-plugin.git
git clone --depth=1 https://github.com/openprose/prose.git
git clone --depth=1 https://github.com/blader/humanizer.git
git clone --depth=1 https://github.com/humanlayer/skills.git humanlayer-skills
git clone --depth=1 https://github.com/cursor/plugins.git cursor-plugins
```

## External tools

These are installed with each project's own setup guide, not by `sync.sh`. The clones are for reading the docs and source.

```bash
git clone --depth=1 https://github.com/colbymchenry/codegraph.git
git clone --depth=1 https://github.com/Graphify-Labs/graphify.git
git clone --depth=1 https://github.com/tt-a1i/archify.git
```

## Reference only

Reading material; nothing is copied from these.

```bash
git clone --depth=1 https://github.com/ciembor/agent-rules-books.git   # sources for refactoring-pass and legacy-code-changes (config/)
git clone --depth=1 https://github.com/miqdadbadjuber/anti-slop.git     # source for the code-comments rule (config/)
git clone --depth=1 https://github.com/addyosmani/agent-skills.git       # floor-guard and eval ideas
git clone --depth=1 https://github.com/agentskills/agentskills          # Agent Skills spec
git clone --depth=1 https://github.com/karpathy/autoresearch.git
git clone --depth=1 https://github.com/danyuchn/asd-ste100-skill.git    # evaluated, not adopted: the one-line prompt ties it
git clone --depth=1 https://github.com/alibaba/open-code-review.git
git clone --depth=1 https://github.com/The-PR-Agent/pr-agent.git
git clone --depth=1 https://github.com/repowise-dev/repowise.git
git clone --depth=1 https://github.com/sentrux/sentrux.git
git clone --depth=1 https://github.com/duriantaco/skylos.git
git clone --depth=1 https://github.com/trimstray/the-book-of-secret-knowledge.git   # cli-tools.md candidates, read 2026-11-16 at 7d37069
# Rust: reference reading for rust-rules (config/); Cargo.toml template precedent read 2026-10-13 at ripgrep@3fce3b5 fd@14dcd92 uv@59e5912 ruff@350c634 bun@f66ed6fa serde@6693a89 clap@ccc89b8 rustls@8fa0dc5 helix@ba40e54 deno@a18ce337 polars@cd2e67a
git clone --depth=1 https://github.com/microsoft/RustTraining.git
git clone --depth=1 https://github.com/BurntSushi/ripgrep.git
git clone --depth=1 https://github.com/sharkdp/fd.git
git clone --depth=1 https://github.com/astral-sh/uv.git
git clone --depth=1 https://github.com/astral-sh/ruff.git
git clone --depth=1 https://github.com/oven-sh/bun.git
git clone --depth=1 https://github.com/serde-rs/serde.git
git clone --depth=1 https://github.com/clap-rs/clap.git
git clone --depth=1 https://github.com/rustls/rustls.git
git clone --depth=1 https://github.com/helix-editor/helix.git
git clone --depth=1 https://github.com/denoland/deno.git
git clone --depth=1 https://github.com/pola-rs/polars.git
git clone --depth=1 https://github.com/aardappel/goose.git            # bench/rust rows: a rust-rules measured case
```

## Looked at, not cloned

- https://github.com/VoltAgent/awesome-design-md
- https://github.com/HKUDS/CLI-Anything
- https://github.com/firecrawl/firecrawl
- https://github.com/pbakaus/impeccable
- https://github.com/phuryn/pm-skills
- https://github.com/Leonxlnx/taste-skill
- https://github.com/nextlevelbuilder/ui-ux-pro-max-skill
- https://github.com/dgreenheck/webgpu-claude-skill
- https://github.com/tjboudreaux/cc-thinking-skills
