# .outopencode

A minimal, shareable global config package for the [opencode.ai](https://opencode.ai) CLI. Drop it into `~/.config/opencode/` and every session gets domain agents, a handful of workflow skills, and a set of universal rules — no dependency on this monorepo.

See [HOW-TO-USE.md](HOW-TO-USE.md) for day-to-day usage once it's installed — this file covers what's inside and how to install it.

## What's inside

```
AGENTS.md        global rules — always loaded, framework-agnostic
opencode.json    minimal config ($schema only) — only seeded if you have none
agents/
  react.md       client-side React 19.2 (subagent)
  style.md       modern CSS, Less, SCSS (layers, tokens, layout, motion, a11y) (subagent)
  java.md        plain Java 25 LTS (subagent)
  spring.md      Spring Boot 4.1 / Java 25 (subagent)
  k8s.md         Kubernetes, incl. Helm/Kustomize/GitOps (subagent)
  review++.md    generic, cross-language code review (primary)
  plan++.md      implementation planning, no code edits (primary)
skills/
  grill-with-docs, prototype, refactoring-pass, to-spec, to-tickets,
  writing-great-skills, verify, wayfinder, vite-patterns, swarm,
  create-subagent, teach, write-docs
references/      deep-dive material each domain agent reads on demand, one
  style/         directory per domain, split into topic files, plus a
  java/          checklist.md (run before calling the work done) and an
  spring/        anti-patterns.md (wrong-code-vs-right-code pairs) per domain
  react/
  k8s/
setup.sh         installer (macOS / Linux / WSL)
setup.ps1        installer (native Windows PowerShell)
```

Each domain agent's prompt is intentionally short — the "non-negotiables" for that stack. When a task needs more depth, the agent is instructed to `Read` the relevant file under its matching `~/.config/opencode/references/<name>/` directory, which holds the fuller reasoning, examples, and edge cases split by topic (e.g. `references/style/layout.md`, `references/java/concurrency.md`). Each domain's `references/<name>/` also holds a `checklist.md` (run before calling the work done) and an `anti-patterns.md` (wrong-code-vs-right-code pairs for that stack's most common mistakes) — the agent is instructed to reach for both.

`references/` deliberately lives at the top level, not nested under `agents/` or `skills/` — opencode scans those two directories for agent/skill definitions, and a plain reference doc dropped in there gets picked up and shown in the GUI as if it were an agent or command.

`react`/`style`/`java`/`spring`/`k8s` are **subagents** — specialists a primary agent delegates to (or you `@mention` directly) for a bounded, one-shot task; they spin up a child session and report back. `review++` and `plan++` are **primary agents** — `Tab` into either one the same way you'd `Tab` into opencode's built-in `build`/`plan`, and have as long a conversation as you want in that mode (both keep `edit: deny`, so neither can accidentally touch code just by being active).

## Install

### macOS / Linux / WSL

```bash
./setup.sh                  # installs into ~/.config/opencode/
./setup.sh --dry-run        # preview what would happen
./setup.sh --target DIR     # install elsewhere (e.g. a test HOME)
./setup.sh --force          # overwrite without backing anything up
```

### Windows (native PowerShell)

opencode's config directory is `~/.config/opencode` on every platform — on native Windows that's `%USERPROFILE%\.config\opencode`, so no path translation is needed:

```powershell
.\setup.ps1                        # installs into $HOME\.config\opencode
.\setup.ps1 -DryRun                # preview what would happen
.\setup.ps1 -Target C:\some\dir    # install elsewhere (e.g. a test HOME)
.\setup.ps1 -Force                 # overwrite without backing anything up
Get-Help .\setup.ps1 -Full         # full parameter reference
```

If PowerShell blocks the script with an execution-policy error, either unblock it (`Unblock-File .\setup.ps1`) or run it explicitly bypassed for this invocation: `powershell -ExecutionPolicy Bypass -File .\setup.ps1`.

Both installers respect `OPENCODE_CONFIG_DIR` (`$env:OPENCODE_CONFIG_DIR` on Windows) if you use a non-default config directory.

### What the installer does to your config directory

Either installer records every file it writes in `<target>/.outopencode-manifest`, and that manifest is what makes re-running it — to upgrade, or after a `git pull` — safe:

- **Files it installed and you haven't touched** are overwritten in place, silently. They're the package's, not yours.
- **Files it didn't install, or that you edited after it installed them**, are copied to `<target>/.outopencode-backup/<timestamp>/` before being replaced. Nothing is overwritten without a copy surviving.
- **Files an older version installed that the current one no longer ships** — a renamed agent, a moved reference — are removed. Without this, the `css` → `style` and `planner`/`reviewer` → `plan++`/`review++` renames would leave you with both names loadable at once, and opencode would show duplicate agents.
- **Pre-manifest leftovers from those renames** (`agents/css.md`, `agents/planner.md`, `agents/reviewer.md`, the old flat deep-dives) are swept, but only on a target with no manifest, and **always with a backup first — even under `--force`**. Those names aren't the package's to claim: if you wrote your own `agents/planner.md`, you get it back from `.outopencode-backup/`.
- **`opencode.json` is only seeded if you don't already have one.** Your model, provider, and MCP settings live there; the installer never overwrites or removes it.

`--force`/`-Force` skips the backups (it still prunes; the legacy sweep above still backs up). `--dry-run`/`-DryRun` prints every backup, install, and removal it would perform and touches nothing.

## Extending it

- **New domain agent**: use the `create-subagent` skill — it scaffolds `agents/<name>.md` and an optional `references/<name>/` deep-dive split following the convention every existing domain agent already uses. Doing it by hand: `description` (required) and `mode: subagent` frontmatter for a bounded, delegatable specialist, or `mode: primary` for a full mode you `Tab` into; body = your non-negotiables. `references/<name>/` (top level, not under `agents/`) holds the split-by-topic deep dive if the domain has real depth beyond the always-loaded prompt.
- **New skill**: add `skills/<name>/SKILL.md` with `name` + `description` frontmatter (must match the directory name, lowercase-hyphenated).
- **New global rule**: edit `AGENTS.md` directly, or add a file and reference it from `opencode.json`'s `instructions` array.
- **Docs after either of the above**: use the `write-docs` skill to refresh this README's tree/roster and `HOW-TO-USE.md` so they don't drift from what's actually installed.

See <https://opencode.ai/docs/agents>, <https://opencode.ai/docs/rules>, and <https://opencode.ai/docs/skills> for the full field reference.
