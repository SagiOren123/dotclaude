# .outopencode

A minimal, shareable global config package for the [opencode.ai](https://opencode.ai) CLI. Install it into `~/.config/opencode/` with `setup.sh`/`setup.ps1` and every session gets domain agents, a handful of workflow skills, and a set of universal rules — no dependency on this monorepo.

See [HOW-TO-USE.md](HOW-TO-USE.md) for day-to-day usage once it's installed — this file covers what's inside and how to install it.

## What's inside

```
AGENTS.md          global rules — always loaded, framework-agnostic
opencode.json      permission baseline + agent colors — only seeded if you have none
plugins/
  guard.js         enforces the read-only agents' limits at the tool boundary
  remember.js      continuous memory — entry point (auto-loaded)
  remember/        its implementation, prompts, and config example
agents/
  react.md         client-side React (subagent)
  style.md         modern CSS, Less, SCSS — layers, tokens, layout, motion, a11y (subagent)
  java.md          plain Java 25 LTS (subagent)
  spring.md        Spring Boot / Java (subagent)
  k8s.md           Kubernetes, incl. Helm/Kustomize/GitOps (subagent)
  review++.md      generic, cross-language code review (primary)
  plan++.md        implementation planning, no code edits (primary)
  ask.md           short answers to any question, capped at 3 steps (primary)
skills/            one directory per skill, each a SKILL.md (+ any sibling files
                   it discloses depth to):
                     grill-with-docs, prototype, refactoring-pass, to-spec,
                     to-tickets, writing-great-skills, verify, wayfinder,
                     vite-patterns, swarm, create-agent, teach, write-docs,
                     brief
references/        deep-dive material, read on demand — one directory per domain
  style/           (style, java, spring, react, k8s), split into topic files,
  java/            plus a checklist.md (run before calling the work done) and an
  spring/          anti-patterns.md (wrong-code-vs-right-code pairs) per domain.
  react/           references/plan/ holds plan++'s worked example.
  k8s/
  plan/
tests/             bun tests for the guard and the permission config — not installed
setup.sh           installer (macOS / Linux / WSL)
setup.ps1          installer (native Windows PowerShell)
README.md          this file — inventory + install
HOW-TO-USE.md      day-to-day usage
PERMISSIONS.md     field guide: how opencode permissions actually behave
```

The installers copy `AGENTS.md`, `agents/`, `skills/`, `references/`, and `plugins/`. **These two docs and `tests/` are not installed** — they stay in the source checkout, so keep it (or a copy of them) around. (`tests/` is deliberately outside `plugins/`: opencode loads every `plugins/*.js` file, so a test dropped in there would be loaded as a plugin.)

Each domain agent's prompt is deliberately short — the non-negotiables for that stack, nothing more. The depth lives in `references/<domain>/`, which the agent reads on demand; see HOW-TO-USE.md for how that plays out in practice.

`references/` deliberately sits at the top level, not under `agents/` or `skills/` — opencode scans those two directories for definitions, and a plain reference doc dropped in there gets loaded as if it were an agent or skill.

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

## How `plan++`, `review++`, `ask`, and the built-in `plan` are held to read-only

None of them can change your code, and that holds even under `opencode --auto`:

| | may | may not |
|---|---|---|
| `plan++` | write a plan into `~/.config/opencode/plans/` | touch project files, run any shell command, delegate to a writing subagent |
| `review++` | run read-only `git diff`/`log`/`show`/`status`/`blame` | write anything, run any other command, delegate to a writing subagent |
| `ask` | answer from what it knows; read, grep, glob, list — for at most 3 steps | write anything, run any shell command, delegate to **any** subagent, reach the web |
| `plan` (opencode's built-in) | write a plan into `~/.config/opencode/plans/` | touch project files, run any shell command, delegate to a writing subagent |

`ask` is the strict one: it may not delegate even to the read-only `explore`/`scout` subagents that `plan++` and `review++` keep. A subagent's iterations don't count against its parent's `steps` budget, so a single `task` call would turn a 3-step agent into an unbounded one — and the budget is the whole point of the mode.

The last row is the one that surprises people. opencode's stock `plan` agent ships with `edit` and `bash` set to **`ask`**, not `deny` — and auto-approve turns every `ask` into an `allow`. So out of the box, `opencode --auto` in plan mode will happily edit your code. It's called *plan*; this package holds it to that, on the same terms as `plan++`. If you Tab into `plan` and it refuses to edit, that is this package, working as intended — switch to build.

Two layers enforce that. The agents' frontmatter denies the capabilities outright — the action `deny`, never the action `ask`, because under auto-approve an `ask` **is** an `allow`. (That permission action is unrelated to the agent named `ask`, which is itself locked down with `deny` throughout.) Then `plugins/guard.js` hooks `tool.execute.before` and *throws* on a forbidden call, which is not a permission prompt and so cannot be approved past. When blocked, the model is told to stop and ask you to `Tab` into build mode; that handoff is the point.

**Read [PERMISSIONS.md](PERMISSIONS.md) before writing permission rules for an agent of your own.** It is the field guide to what opencode's permission system actually does — the four ways a lockdown leaks, why a rule that looks correct can silently deny the one write an agent exists to perform, and how to verify any rule against opencode's own log instead of guessing. Every claim in it cost a bug here.

Tests: `bun test tests/`.

> **Upgrading an existing install:** the guard and the agent definitions arrive automatically, because plugins and agents are ordinary installed files. **`opencode.json` is not overwritten if you already have one** — so the `permission` baseline in this package's `opencode.json` won't reach you. Merge it by hand if you want it. The enforcement above does not depend on it.
>
> If your `opencode.json` has a `"plugin": ["file:///…/plugins/remember"]` entry from an earlier version, **delete that line**. Plugins here are flat files under `plugins/`, which opencode loads on its own; the entry is now dead config.

## Extending it

- **New agent**: use the `create-agent` skill — it forks on mode and scaffolds the whole shape. For a **subagent** (a bounded, delegatable domain specialist) that's `agents/<name>.md` plus an optional `references/<name>/` deep-dive split, following the convention every existing domain agent uses. For a **primary** (a full mode you `Tab` into) it also walks the permission posture, the `plugins/guard.js` registration a read-only mode needs, and the tests that pin both — the part that is easy to get wrong and that nothing else will catch. Doing it by hand: `description` (required) and `mode: subagent` or `mode: primary` frontmatter; body = your non-negotiables. `references/<name>/` (top level, not under `agents/`) holds the split-by-topic deep dive if the domain has real depth beyond the always-loaded prompt.
- **New skill**: add `skills/<name>/SKILL.md` with `name` + `description` frontmatter (`name` must match the directory, lowercase-hyphenated). The `description` is the skill's only trigger surface — opencode calls skills through a `skill` tool, not as slash commands. Push depth into sibling files the SKILL.md points at, rather than growing one long page; see the `writing-great-skills` skill.
- **New global rule**: edit `AGENTS.md` directly, or add a file and reference it from `opencode.json`'s `instructions` array.
- **Plans**: `plan++` saves agreed plans to `~/.config/opencode/plans/`. These are plain markdown files the build agent can read as implementation specs. The installer doesn't touch this directory — it's purely runtime output.
- **Docs after any of the above**: use the `write-docs` skill — a general doc writer for READMEs, usage guides, reference pages, and index blurbs. Point it at these docs so they don't drift from what's actually on disk.

See <https://opencode.ai/docs/agents>, <https://opencode.ai/docs/rules>, and <https://opencode.ai/docs/skills> for the full field reference.
