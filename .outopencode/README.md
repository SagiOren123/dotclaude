# .outopencode

A minimal, shareable global config package for the [opencode.ai](https://opencode.ai) CLI. Drop it into `~/.config/opencode/` and every session gets domain agents, a handful of workflow skills, and a set of universal rules — no dependency on this monorepo.

## What's inside

```
AGENTS.md        global rules — always loaded, framework-agnostic
opencode.json    minimal config ($schema only)
agents/
  react.md       client-side React 19.2 (subagent)
  css.md         modern CSS (layers, tokens, layout, motion, a11y) (subagent)
  java.md        plain Java 25 LTS (subagent)
  spring.md      Spring Boot 4.1 / Java 25 (subagent)
  k8s.md         Kubernetes, incl. Helm/Kustomize/GitOps (subagent)
  review++.md    generic, cross-language code review (primary — Tab into it)
  plan++.md      implementation planning, no code edits (primary — Tab into it)
skills/
  grill-with-docs, prototype, refactoring-pass, to-spec, to-tickets,
  writing-great-skills, verify, wayfinder, vite-patterns, swarm
references/      deep-dive material each domain agent reads on demand
setup.sh         installer (macOS / Linux / WSL)
setup.ps1        installer (native Windows PowerShell)
```

Each domain agent's prompt is intentionally short — the "non-negotiables" for that stack. When a task needs more depth, the agent is instructed to `Read` its matching `~/.config/opencode/references/<name>-deep-dive.md` file, which holds the fuller reasoning, examples, and edge cases.

`references/` deliberately lives at the top level, not nested under `agents/` or `skills/` — opencode scans those two directories for agent/skill definitions, and a plain reference doc dropped in there gets picked up and shown in the GUI as if it were an agent or command.

`react`/`css`/`java`/`spring`/`k8s` are **subagents** — specialists a primary agent delegates to (or you `@mention` directly) for a bounded, one-shot task; they spin up a child session and report back. `review++` and `plan++` are **primary agents** — `Tab` into either one the same way you'd `Tab` into opencode's built-in `build`/`plan`, and have as long a conversation as you want in that mode (both keep `edit: deny`, so neither can accidentally touch code just by being active).

## Install

### macOS / Linux / WSL

```bash
./setup.sh                  # installs into ~/.config/opencode/
./setup.sh --dry-run        # preview what would happen
./setup.sh --target DIR     # install elsewhere (e.g. a test HOME)
./setup.sh --force          # overwrite without writing .bak backups
```

### Windows (native PowerShell)

opencode's config directory is `~/.config/opencode` on every platform — on native Windows that's `%USERPROFILE%\.config\opencode`, so no path translation is needed:

```powershell
.\setup.ps1                        # installs into $HOME\.config\opencode
.\setup.ps1 -DryRun                # preview what would happen
.\setup.ps1 -Target C:\some\dir    # install elsewhere (e.g. a test HOME)
.\setup.ps1 -Force                 # overwrite without writing .bak backups
Get-Help .\setup.ps1 -Full         # full parameter reference
```

If PowerShell blocks the script with an execution-policy error, either unblock it (`Unblock-File .\setup.ps1`) or run it explicitly bypassed for this invocation: `powershell -ExecutionPolicy Bypass -File .\setup.ps1`.

Both installers respect `OPENCODE_CONFIG_DIR` (`$env:OPENCODE_CONFIG_DIR` on Windows) if you use a non-default config directory.

Re-running either installer is safe: any file it would overwrite is backed up to `<file>.bak` first (unless `--force`/`-Force`), so local edits under your opencode config directory are never silently discarded.

## Extending it

- **New domain agent**: add `agents/<name>.md` with `description` (required) and `mode: subagent` frontmatter for a bounded, delegatable specialist, or `mode: primary` for a full mode you `Tab` into; body = your non-negotiables. Add `references/<name>-deep-dive.md` (top level, not under `agents/`) if the domain has real depth beyond the always-loaded prompt, and point to it with its full `~/.config/opencode/references/...` path.
- **New skill**: add `skills/<name>/SKILL.md` with `name` + `description` frontmatter (must match the directory name, lowercase-hyphenated).
- **New global rule**: edit `AGENTS.md` directly, or add a file and reference it from `opencode.json`'s `instructions` array.

See <https://opencode.ai/docs/agents>, <https://opencode.ai/docs/rules>, and <https://opencode.ai/docs/skills> for the full field reference.
