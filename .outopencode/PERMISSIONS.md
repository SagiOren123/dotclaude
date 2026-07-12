# Permissions, agents, and enforcement in opencode

A field guide to locking an opencode agent down so the lock actually holds.

Everything here was verified against opencode `1.17.18` — the docs, the shipped SDK types, and the runtime's own log. Where a claim is surprising, the observed evidence is quoted. The short version:

> **Permission config is necessary but not sufficient.** Four separate things will each quietly hand an agent back the capability you thought you removed. The only unconditional stop is a plugin that throws.

---

## 1. The model in one page

A permission rule resolves to one of three actions:

| Action | Meaning |
|---|---|
| `allow` | runs, no prompt |
| `ask` | prompts you for approval |
| `deny` | **blocked, and the tool is removed from the agent entirely** |

> Throughout this document, `ask` in code voice means **the permission action above**. The package also ships an *agent* named `ask` (`agents/ask.md`), which is a different thing entirely — and, as it happens, one that carries no `ask` action at all: every capability it has is `deny`.

Rules are keyed by tool: `read`, `edit`, `glob`, `grep`, `list`, `bash`, `task`, `webfetch`, `websearch`, `lsp`, `skill`, `question`, plus two guards, `external_directory` and `doom_loop`. `edit` is the one that isn't 1:1 — it gates **`write`, `edit`, and `apply_patch` together**.

Each key takes either a bare action, or a map of `pattern → action`:

```yaml
permission:
  edit: deny                  # bare
  bash:                       # map
    "*": deny                 # catch-all FIRST
    "git diff*": allow        # then the exceptions
```

**The last matching rule wins.** This is the opposite of most firewall configs, and it means the catch-all goes *first*. A `"*": "deny"` at the bottom silently voids every allow above it.

Wildcards are simple glob: `*` matches zero or more of **any** character — including `/`, so it crosses directory boundaries — and `?` matches exactly one. A leading `~` expands to the home directory.

Config lives in `opencode.json` (global or project) or in an agent's markdown frontmatter. Agent rules merge over global ones and win.

---

## 2. The four ways a lockdown leaks

These are not hypothetical. Each one bit this package.

### 2.1 `--auto` turns every `ask` into an `allow`

`opencode --auto`, and the TUI's *"Enable auto-approve permissions"* toggle, approve **every request that is not explicitly denied**. There is no "auto-approve the safe ones" — `ask` simply stops meaning anything.

So `bash: {"*": "ask"}` is not a restriction. It is an unrestricted shell with an extra step, and under auto mode not even that.

> **Rule: nothing that can mutate state may be `ask`. Use `deny` and add explicit allow-exceptions.**
> `ask` is fine for things that are merely expensive or noisy — `webfetch`, `websearch`.

### 2.2 A shell defeats `edit: deny`

`edit: deny` gates the *file-editing tools*. It says nothing about the shell. An agent with bash still has `sed -i`, `tee`, `python -c`, `git checkout --`, and `> file`.

An `edit: deny` agent that also has bash is not read-only. It just has a clumsier way to write.

> **Rule: if the agent must not write, take away the shell too — or restrict bash to a read-only allowlist and treat that allowlist as a security boundary (see 2.4).**

### 2.3 Permissions do **not** propagate to subagents

This is the cleanest bypass and the least obvious. A primary agent's permissions apply to *that agent*. When it spawns a subagent via the `task` tool, the subagent runs in its own child session under **its own** permissions. The built-in `general` subagent has full tool access.

So a `plan++` with `edit: deny` can call `task(general, "apply the plan")` and the edits happen. Nothing in the parent's config prevents it.

The control is `permission.task`, which gates *which subagents this agent may invoke*:

```yaml
task:
  "*": deny
  "explore": allow      # built-in, read-only
  "scout": allow        # built-in, read-only
```

A subagent set to `deny` is **removed from the Task tool's description entirely**, so the model never even learns it exists.

> **Rule: a read-only agent must deny `task` by default and allow only read-only subagents.**

### 2.4 A bash allowlist is prefix-anchored, so operators smuggle past it

`bash: {"git diff*": "allow"}` matches the *start* of the command. Which means this passes:

```bash
git diff && rm -rf /
git log; sed -i s/a/b/ f.ts
git status | tee ../evil.sh
git show HEAD > overwrite.ts
git diff $(rm -rf /tmp/y)
```

Every one of those begins with an approved prefix. The payload rides behind a shell operator.

> **Rule: an allowlisted command must also be rejected if it contains `;`, `&&`, `||`, `|`, `` ` ``, `$(`, `>`, `<`. A read-only inspection command never needs one.** Enforce this in a plugin (§4) — the pattern syntax cannot express it.

---

## 3. Patterns match the string the model typed, not the path it means

This one fails **silently, and in the safe direction** — it breaks the feature rather than the lock, so nothing alerts you.

opencode evaluates a path pattern against the `filePath` argument **exactly as the model wrote it**. Models routinely write relative paths. So this rule:

```yaml
edit:
  "*": deny
  "~/.config/opencode/plans/*.md": allow     # looks right. is wrong.
```

...produced this, from `~/.local/share/opencode/log/opencode.log`:

```
evaluated permission=edit
  pattern=../../../../../.config/opencode/plans/add-license-2026-07-11.md
  action.pattern=*   action.action=deny
```

The `~` expanded to an absolute path, the model had written a relative one, they never matched, and the catch-all denied it. The agent could not save a plan — its entire purpose — and nothing errored anywhere.

The fix is a pattern that matches the path in **any** spelling. Since `*` crosses `/`:

```yaml
edit:
  "*": deny
  "*.config/opencode/plans/*": allow          # matches absolute AND relative
```

```
evaluated permission=edit
  pattern=../../../../../.config/opencode/plans/add-license-2026-07-11.md
  action.pattern=*.config/opencode/plans/*   action.action=allow
```

The same applies to **bash** patterns, which match the parsed command: `"git status"` will **not** match `git status --porcelain`. You need the trailing glob — `"git status*"` — or the rule does nothing.

> **Corollary: never trust a permission pattern you have not seen evaluated in the log.** See §6.

---

## 4. The only hard guarantee: a plugin that throws

Config is declarative and, as above, defeatable. A plugin hook is code, and it runs unconditionally.

```js
"tool.execute.before": async (input, output) => {
  if (badIdea(input, output)) throw new Error("BLOCKED: ...")
}
```

A throw here is **not a permission prompt**. Auto mode cannot approve past it. A persuasive user message cannot argue past it. This is where a guarantee lives, and it is what `plugins/guard.js` in this package does.

Three things you need to know to write one:

**The hook does not know which agent is running.** `tool.execute.before` receives `{tool, sessionID, callID}` — no agent. But `chat.params` receives `{sessionID, agent}` and fires on every request to the model, which is necessarily before any tool that request calls. So record there, read here:

```js
const agentBySession = new Map()
return {
  "chat.params": async ({ sessionID, agent }) => agentBySession.set(sessionID, agent),
  "tool.execute.before": async (input, output) => {
    const agent = agentBySession.get(input.sessionID)
    ...
  },
}
```

**Resolve paths before judging them.** The model's `filePath` may be relative or contain `../`. Resolve it against the project directory (the plugin factory is handed `directory` and `worktree`) and compare the result — never the string. Otherwise `plans/../../src/x.ts` walks straight out of your allowed directory.

**`apply_patch` is shaped differently.** `write` and `edit` name their target in `filePath`; `apply_patch` carries a `patchText` blob with the paths embedded in `*** Update File:` markers, relative to the project root. A guard that only inspects `filePath` will wave `apply_patch` through with `filePath === undefined`. Handle it explicitly.

**The error message is a prompt.** The model reads what you throw. Use it to steer:

> `BLOCKED: plan++ cannot modify files. This is enforced, not advisory — retrying with a different tool, or asking a subagent, will fail the same way. Stop, tell the user what you want to change, and ask them to Tab into build mode.`

That turns a blocked call into the handoff you actually wanted, instead of a retry loop.

---

## 5. Delivery: where enforcement can and cannot live

**Flat plugin files auto-load; nested ones don't.** opencode scans `{plugin,plugins}/*.{ts,js}` — one level, flat files, **no `opencode.json` entry needed**. A plugin in a *subdirectory* is not found and must be registered explicitly, which means hardcoding a path that is wrong on every other machine.

If your implementation needs a directory (prompts, license, config), keep the entry point flat and re-export:

```
plugins/remember.js        ← auto-loaded, one line
plugins/remember/lib.js    ← the actual code, prompts/, LICENSE
```

**Never `await` the SDK in a plugin's factory function.** Plugins load while the opencode server is still coming up. An SDK round-trip there (`client.config.get()`) deadlocks the boot — opencode hangs with *no output at all*, before it prints anything. Defer it to first use and cache.

**An installer must not rely on `opencode.json`.** A sane installer seeds `opencode.json` only when the user doesn't already have one — their models, providers, and MCP servers live there. Which means **anything you put in `opencode.json` will never reach an existing user.** Enforcement belongs in agent files and plugins, which are ordinary installed files. Treat `opencode.json` as a first-run convenience, not a delivery channel.

---

## 6. How to actually verify a rule

Do not reason about whether a pattern matches. Look.

```bash
tail -f ~/.local/share/opencode/log/opencode.log | grep evaluated
```

Every permission decision is logged with the value it matched against, the rule that won, and the verdict:

```
message=evaluated permission=bash
  pattern="git diff --staged"
  action.pattern="git diff*"   action.action=allow
```

That one line tells you the pattern you *wrote* matched the command the model *sent*. Nothing else does. Two of the bugs in this document were invisible until this log was read.

A second, cheaper check: **ask the agent what tools it has.** A `deny`d tool is genuinely gone, and the model will tell you so — `plan++` under `bash: deny` says *"I don't have a Bash tool"* rather than refusing on principle. That distinction is the difference between a capability that is removed and one the model is merely declining to use.

---

## 7. Other levers worth knowing

| Lever | What it's for |
|---|---|
| `steps: N` | Caps agentic iterations, then forces a text-only reply. Good for bounded agents; **bad for planners**, which legitimately need many reads and would get truncated mid-analysis. |
| `hidden: true` | Hides a subagent from `@` autocomplete. It remains callable by the model via `task` — this is cosmetic, not a permission. |
| `doom_loop` | Fires when the same tool call repeats 3× with identical input. Defaults to `ask`. |
| `external_directory` | Gates **any** tool touching a path outside the project worktree. Defaults to `ask`. If your agent reads or writes anything under `~/.config/opencode/` (references, plans), you must allow it here *as well as* under `edit`/`read`, or every access prompts. |
| `skill: {...}` | Same pattern syntax, keyed by skill name. Note opencode also loads skills from `~/.claude/skills/` — so a skill installed in both places logs a `duplicate skill name` warning. |
| `permission: "allow"` | Sets everything at once. Useful for a scratch config; never for a shared one. |

---

## 8. The checklist

For any agent that must not change your code:

- [ ] `edit` is `deny`, or `deny` with an explicit allow-pattern that matches **both** absolute and relative spellings.
- [ ] `bash` is `deny` — or a read-only allowlist whose commands are *also* screened for shell operators by a plugin.
- [ ] `task` denies `*`, allowing only read-only subagents (`explore`, `scout`).
- [ ] **No mutating capability is on `ask`.** Under `--auto` that is an `allow`.
- [ ] Every rule map's catch-all `"*"` is the **first** entry.
- [ ] `external_directory` allows whatever config-dir paths the agent legitimately needs.
- [ ] A plugin enforces the same limits at `tool.execute.before`, resolving paths before comparing.
- [ ] You have watched the log confirm each rule, rather than assuming it.

In this package: `agents/plan++.md`, `agents/review++.md`, and `agents/ask.md` are the config layer, `plugins/guard.js` is the enforcement layer, and `tests/permissions.test.js` + `tests/guard.test.js` pin both — including regression tests for every bug named above. Run them with `bun test tests/`.

One extra rule for a **bounded** agent (one with a `steps: N` cap, as `ask` has): it must also deny `task` outright. A subagent's iterations do not count against its parent's budget, so a single delegation turns a capped agent into an uncapped one. The cap and the delegation cannot both be real.
