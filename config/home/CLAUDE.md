# Environment

- Arch Linux, 64-bit.
- Shell is **fish** — env vars go in `~/.config/fish/config.fish`, not `.bashrc`/`.profile`.

# CLI tools

- Prefer `rg` over `grep`, `fd` over `find`, `sd` over `sed`.
- Use `ast-grep` for code-aware search and rewrites, `hyperfine` to benchmark, `scc` for line counts.
- Use `jq` / `yq` for JSON / YAML, not grep, sed, or a Python one-off.
- Also installed: `difft` `jc` `mlr` `xan` `sq` `rga` `xh` `hurl` `htmlq` `mq` `fq` `lychee` `sponge`.
  When to use each: `~/.claude/cli-tools.md` — read it before reaching for awk, curl, or regex on structured data.
- Prefer non-interactive, machine-readable output.
- Files over ~20KB: locate with `rg -n` first, then Read only that range (`offset`/`limit`).

# Code intelligence: codegraph vs graphify

Default to **codegraph** for code questions. Reach for **graphify** only when the
request explicitly names it, the corpus includes non-code (docs, papers, images,
video), or the deliverable is an artifact (vault, HTML viz, report).

<!-- CODEGRAPH_START -->
## CodeGraph

In repositories indexed by CodeGraph (a `.codegraph/` directory exists at the repo root), reach for it BEFORE grep/find or reading files when you need to understand or locate code:

- **MCP tool** (when available): `codegraph_explore` answers most code questions in one call — the relevant symbols' verbatim source plus the call paths between them, including dynamic-dispatch hops grep can't follow. Name a file or symbol in the query to read its current line-numbered source. If it's listed but deferred, load it by name via tool search.
- **Shell** (always works): `codegraph explore "<symbol names or question>"` prints the same output.

If there is no `.codegraph/` directory, skip CodeGraph entirely — indexing is the user's decision.
<!-- CODEGRAPH_END -->

## graphify

`~/.claude/skills/graphify/SKILL.md` — any input to a knowledge graph.
When the user types `/graphify`, load that skill before doing anything else.

@RTK.md
