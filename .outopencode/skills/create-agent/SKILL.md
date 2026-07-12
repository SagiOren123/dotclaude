---
name: create-agent
description: Scaffold a new agent for this package — agents/<name>.md, plus the permission lockdown, guard.js registration and tests that a primary agent needs, or the optional references/<name>/ deep-dive split that a domain subagent needs. Use when the user wants to add a new specialist (another language, framework, or infra area) or a new mode they can Tab into.
---

Every agent in this package follows one of two shapes. This skill produces the right one instead of hand-rolling it each time.

The two shapes diverge sharply: a subagent is a prompt, and a primary agent is a prompt **plus a permission posture that four separate mechanisms will quietly hand back to it**. Pick the mode first — everything downstream forks on it.

## 1. Pick the mode

- **`mode: subagent`** — a bounded specialist, `@mention`ed or delegated to for a one-shot task. This is what `react`/`style`/`java`/`spring`/`k8s` are. No permission block: a subagent runs on the permissions of the session that called it.
- **`mode: primary`** — a full mode the user `Tab`s into for an extended conversation. This is what `review++`/`plan++`/`ask` are. **A primary agent owns a permission posture**, and stating it is not optional: the default is everything, so a primary that should not be touching code will touch code.

If the answer is `subagent`, do steps 2, 3, 6, 7. If it is `primary`, do all of them.

## 2. Settle what's needed

- **Name** — lowercase, hyphenated if multi-word (`terraform`, `go`, `rust`). This becomes the filename and the `@mention`/`Tab` id — pick it deliberately, it's a public interface.
- **One-line description** — what the agent is for and when to reach for it, in the same voice as the existing `description` frontmatter fields (e.g. `agents/java.md`'s: "Java 25 LTS specialist — types, nulls/errors, collections/streams, concurrency (virtual threads), and modern idioms. Use for any plain-Java work…").
- **Boundary against its neighbours** — which existing agent does this one abut, and who owns the overlap? Every agent states this in its own words (`java` defers Spring concerns to `spring`; `react` defers styling to `style`; `ask` defers anything that turns into a change to `build`). An unstated boundary means two agents each assume the other owns the seam, and nobody does.
- **Deep-dive split?** (subagent) — does this domain have real depth beyond a short non-negotiables list? If yes, it gets a `references/<name>/` directory (step 6). If the domain is narrow, skip it — not every agent needs one.
- **Permission posture and step budget** (primary) — see step 4.

Step 2 is done when all of them are settled. Do not generate a file with a placeholder in it.

## 3. Generate `agents/<name>.md`

Frontmatter — `description` and `mode` are the whole requirement for a subagent:

```yaml
---
description: <the one-line description from step 2>
mode: subagent
---
```

Body skeleton — mirror the existing agents' structure:

1. One sentence: "Non-negotiables for any `<domain>` work. These apply regardless of which skill or task prompted you."
2. A `## Baseline` section naming the assumed version/toolkit (e.g. "Terraform 1.x, AWS provider 5.x") and the scope boundary from step 2 (the way `java.md` defers Spring-specific concerns to `spring.md`, and `spring.md` defers language idioms back to `java.md`).
3. 3-6 more `##` sections, each a short list of non-negotiable rules — not a tutorial. Every rule should be something a specialist would actually get wrong by default, not generic advice ("write clean code").
4. A closing `## Going deeper` section (only if step 2 said yes to a deep-dive split):

   ```
   For the reasoning, examples, and edge cases behind any rule above, `Read` the relevant file
   under `references/<name>/` in your opencode config directory — `~/.config/opencode/references/<name>/`
   on macOS/Linux/WSL, `%USERPROFILE%\.config\opencode\references\<name>\` on native Windows (or
   under `$OPENCODE_CONFIG_DIR`/`%OPENCODE_CONFIG_DIR%` if that's set): <list the section files>.
   ```

A primary agent takes the same body, plus the frontmatter from step 4.

## 4. Give a primary agent its permission posture

**Read `PERMISSIONS.md` first, and hold the frontmatter to the checklist in its §8.** Do not restate that checklist here or re-reason it from scratch — every line of it cost a bug. Three things it will tell you that you would otherwise get wrong:

- **`deny`, never `ask`, for anything that can mutate.** Under `opencode --auto` an `ask` *is* an `allow`.
- **A shell defeats `edit: deny`.** An agent with `bash` is not read-only, it just has a clumsier way to write. Deny it, or allow a read-only list that a plugin also screens for shell operators.
- **Permissions do not propagate to subagents.** `task` must deny `*` and name its exceptions, or the agent simply delegates the write it is forbidden to perform.

Then set the budget:

```yaml
mode: primary
steps: 3          # caps agentic iterations, then forces a text-only reply
permission:
  edit: deny      # if you use a map instead of a scalar, the catch-all "*" goes FIRST
  bash: deny
  task: deny
```

`steps: N` is the only lever that bounds how long an agent works. It suits a bounded agent (`ask` answers in three) and is **wrong for a planner**, which legitimately needs many reads and would be truncated mid-analysis — `plan++` sets no cap. Note that **a subagent's iterations do not count against its parent's `steps`**: a capped agent that may still `task` out is not capped. If the budget is the point, `task: deny` outright.

## 5. Register a read-only primary in `plugins/guard.js`

The frontmatter is the first line of enforcement, not the only one — it is defeatable under `--auto`, and by a hand-edited agent file. **A throw inside `tool.execute.before` is the only unconditional stop**, so a primary that must not change code gets a row in `READ_ONLY_AGENTS`:

```js
"<name>": {
  writeRoots: [],            // directories it may write into; [] means nowhere
  bash: null,                // regex of allowed commands; null means no shell
  subagents: NO_SUBAGENTS,   // or READ_ONLY_SUBAGENTS to allow explore/scout
  hint: "<what the model is told when it is stopped>",
},
```

The `hint` is a prompt, not an error string: it should turn a blocked call into the handoff the user actually wants, rather than a retry with a different tool.

Skip this step only if the primary is *supposed* to write (a build-like mode). A read-only agent that the guard does not name is read-only by convention, which is to say not at all.

## 6. Generate `references/<name>/` (only if requested)

Split the depth into 3-6 topic files by the same convention the existing domains use (e.g. `references/java/api-design.md`, `references/react/hooks.md`) — one file per major concern, not one giant file. Each file:

- Opens with a level-1 heading naming the topic.
- Names its siblings ("Part of the `<name>` deep dive. Siblings: `a.md`, `b.md`, …") so a file opened on its own still orients the reader.
- Holds the "why" and edge cases behind the corresponding `##` section in `agents/<name>.md` — the agent file states the rule, the reference file justifies it.

## 7. Pin it, then tell the caller what's still manual

A new **primary** agent needs tests, and nothing else in this package will catch their absence:

- `tests/permissions.test.js` — add it to the shared invariant loops (nothing mutating left on `ask`; catch-alls first; no writing subagent reachable), plus per-agent tests for the denials the mode exists to guarantee.
- `tests/guard.test.js` — bind a session to the agent through `chat.params`, then assert that every call it must not make throws.

Run `bun test tests/` before calling it done.

Then remind the caller. This skill does not touch the docs, and **no test reads them, so a missed entry fails silently**:

- `README.md`'s tree (`agents/<name>.md …`) and, for a read-only primary, a row in the "may / may not" table.
- `HOW-TO-USE.md`'s agent lines.
- `opencode.json`'s `agent.<name>.color` — cosmetic only. `setup.sh` seeds that file **only if absent**, so nothing you put there reaches an existing install. Enforcement never belongs in it.
- `skills/swarm/SKILL.md`'s agent list, if the new agent should join parallel dispatch.

README prose needs a human's judgment about where the new agent fits in the package's narrative — this skill only produces the mechanical parts.
