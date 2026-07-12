# How to use .outopencode

Practical usage once the package is installed (`~/.config/opencode/`, via `setup.sh`/`setup.ps1` — see [README.md](README.md) for install and the full inventory).

## Domain agents (subagents): `@mention` them

`react`, `style`, `java`, `spring`, `k8s` are **subagents** — bounded specialists for a single, one-shot task. Invoke one by `@mention`ing it directly, or let a primary agent delegate to it. It spins up a child session, does the task, and reports back; it doesn't hold a running conversation.

Reach for a subagent when the task is scoped to one stack: "`@style` fix the card grid overflow below 768px," "`@spring` add pagination to the orders endpoint." If the task spans more than one stack, see **Swarm** below instead of `@mention`-ing agents one at a time.

## Primary agents: `Tab` into them

`review++`, `plan++`, and `ask` are **primary agents** — full modes you `Tab` into, the same way you'd `Tab` into opencode's built-in `build`/`plan`. Once in one, have as long a conversation as you want.

None of them can change your code — and that is enforced at the tool boundary by `plugins/guard.js`, not merely asked for in a prompt. `plan++` has **no shell** and can write exactly one kind of file: a plan, into `~/.config/opencode/plans/`. `review++` can run read-only `git diff`/`log`/`show`/`status`/`blame` and nothing else. `ask` has no shell either, and cannot even delegate. None of them can hand the job to a subagent that *does* have write access. This holds even under `opencode --auto`.

The same limits apply to opencode's **built-in `plan`** agent, which otherwise ships with `edit` and `bash` on `ask` — and under auto-approve an `ask` is an `allow`, so stock plan mode would edit your code. If you Tab into `plan` and it declines to edit, that's this package holding it to planning; switch to build. (See [README.md](README.md#how-plan-review-ask-and-the-built-in-plan-are-held-to-read-only) for why config alone wasn't enough, and **[PERMISSIONS.md](PERMISSIONS.md)** for the full model — read that before writing permission rules for an agent of your own.)

The practical consequence: when one of them wants a change made, it **stops and asks you to `Tab` into build mode**. That's the intended handoff, not a limitation to work around — it's what makes these two safe to let run.

- `Tab` into `plan++` **before** writing code for anything non-trivial — it plans, it doesn't implement.
- `Tab` into `review++` **immediately after** writing or modifying code, or before opening a PR.
- `Tab` into `ask` when you just want to **know something** — "what's a virtual thread?", "what does this flag do?", "where is auth handled in here?". Any subject; it is not a codebase-only mode. It answers general questions straight out (often with **zero** tool calls) and only reaches for `grep`/`read` when the answer actually depends on *this* repo, in which case it cites `file:line`. It is capped at **three steps** (`steps: 3`) and cannot delegate to a subagent, because a subagent's iterations wouldn't count against that cap and the budget would mean nothing. When a question needs a real investigation, it says so and hands you off rather than half-answering.

## Skills: name one, or let the agent reach for it

Skills live in `skills/<name>/SKILL.md`. They are **not** slash commands — opencode exposes them to the agent as a `skill` tool, and the agent decides to call one based on the skill's `description`. To invoke one deliberately, name it in your prompt ("use the `verify` skill", "run `to-tickets` on this"); the agent then calls it, and you approve the call the first time.

This means a skill's `description` is its entire trigger surface. There is no way to mark a skill user-only — if it shouldn't fire on its own, its description has to say so.

| Skill | Reach for it when |
|---|---|
| `swarm` | A task splits into independent lanes across more than one domain agent — dispatch them in parallel instead of one at a time. |
| `grill-with-docs` | Stress-testing a plan or design before building it. |
| `prototype` | Sanity-checking a state model or UI direction with throwaway code. |
| `refactoring-pass` | A structural cleanup pass, separate from a feature or bug fix. |
| `to-spec` / `to-tickets` | Turning a discussion into a spec, then a spec into tickets. |
| `writing-great-skills` | Authoring or reviewing a skill's own `SKILL.md`. |
| `verify` | Confirming a change actually works before calling it done. |
| `wayfinder` | The work is too foggy to plan — chart it as a map of investigation tickets and resolve them one per session. (`to-tickets` is for when the way is already clear and you're slicing execution.) |
| `vite-patterns` | Vite-specific build/config questions. |
| `create-agent` | Adding a whole new agent to this package — a domain subagent (another language, framework, or infra area), or a primary mode you `Tab` into, with the permission lockdown and tests one needs. |
| `teach` | You want something explained (`quick` mode) or want to actually learn a topic across sessions (`deep` mode). |
| `write-docs` | Writing or refreshing docs — a README, a usage guide, a reference page, or the blurb a newly added item needs in an existing index. |
| `brief` | Answers are running long or burying the point — you want the bottom line first, in plain language. Ask for `caveman` to dial it to ultra-compressed. |

## Going deeper into a rule

Every domain agent's prompt is short on purpose — non-negotiables only. When you need the reasoning, the edge cases, or a longer example behind a rule, the agent is instructed to `Read` the matching file under `references/<name>/` (e.g. `references/style/layout.md`, `references/k8s/networking.md`). You can also read these directly yourself; they're plain markdown, not agent-only.

## Checklists and anti-patterns

Each domain's `references/<name>/` directory also has two consolidated files spanning every topic in that domain:

- `checklist.md` — a run-before-done checkbox list. The agent is instructed to run it before calling stack-specific work finished; you can run it yourself too, mid-review.
- `anti-patterns.md` — worked wrong-code-vs-right-code pairs for that stack's most common mistakes, with the "why it breaks" reasoning. Useful when something looks off but you can't immediately name the rule it's violating.

## Global rules

`AGENTS.md` loads on every session regardless of which agent or mode is active — it's the framework-agnostic baseline (prompt defense, simplicity, surgical changes, error handling, security, testing, git workflow). Domain-specific rules live in each agent's own file instead, and code-review criteria live in `review++`, so nothing is stated twice.

## Plans

When you agree on a plan in `plan++`, it's saved to `~/.config/opencode/plans/{slug}-{YYYY-MM-DD}.md`. This gives you a persistent reference the build agent can read.

- **View a plan**: `cat ~/.config/opencode/plans/{filename}.md`
- **Edit a plan**: open the file in any editor, or ask `plan++` to modify specific sections before switching modes
- **List plans**: `ls ~/.config/opencode/plans/`

### Does build know about the plan after you Tab out?

**Tab keeps you in the same session** — switching primary agents swaps the prompt and permissions, not the conversation. So build already has the plan in context and you can just say **"implement it"**. Nothing needs to read the file, and there is no need for a separate "build++" agent.

The file matters for the *other* case: a **new session** (you quit opencode, or come back tomorrow). Build starts cold and has never seen the plan. Point it at the file:

```
Read ~/.config/opencode/plans/{filename}.md and implement it.
```

That's the whole handoff. `plan++` prints both variants when it saves, with the real filename filled in.

## Memory

`plugins/remember.js` gives sessions continuous memory. It periodically summarizes the conversation into a tiered set of markdown files in the project (`now.md` → `today-<date>.md` → `recent.md` → `archive.md`), and injects them back into the system prompt on later sessions, so a new session starts knowing what the last one did.

Summarization runs on opencode's own `small_model` (the cheap model it already uses for session titles), so it needs no extra tool or API key. Set `small_model` in `opencode.json` to choose it.

If you're ever unsure whether it's working, look at `<memory-dir>/logs/save.log`: every save attempt records its outcome — `saved`, or why not (`skip` when the model judged the exchange not worth keeping, `cooldown`, `too-few-turns`). An empty memory folder with `skip` lines is the system working correctly, not a failure. Genuine errors go to `logs/errors.log`.

Nothing is required to turn this on — it loads automatically. Tune or disable it with a `config.json` in the memory directory; see `plugins/remember/config.example.json` for every key. Note the memory directory is currently **separate** from Claude Code's `.remember/`; the config file documents how to point both tools at one shared store.

### One memory per project directory, not per branch

Memory is stored in the project directory (`.opencode-memory/`), so **every session you run from that directory shares one memory** — including sessions on different branches, and several sessions open at once. This is the normal case and it's fine: switch branches, run two or three sessions against the same checkout, and they all read and write the same store. Each entry is stamped with the branch it came from (`## HH:MM | <branch>`), so you can still see which work was on which branch, and each summary is built from its own session's conversation — the sharing is only the file they land in, nothing gets mixed up mid-summary.

You only get *separate* memory stores if you use **git worktrees** — `git worktree add ../feature-x`, which checks a second branch out into its own folder so you can work two branches literally at the same time. Because that second branch lives in a different directory, it gets its own `.opencode-memory/`. If your team doesn't use worktrees, you never hit this: you always have one shared memory for the project, which is exactly what you'd expect. (Worktrees are the *only* way git lets one repo have two branches checked out at once — plain `git checkout` moves the single working directory from one branch to another, so it keeps the one shared store.)
