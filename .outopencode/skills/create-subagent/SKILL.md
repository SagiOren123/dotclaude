---
name: create-subagent
description: Scaffold a new domain agent for this package — agents/<name>.md plus an optional references/<name>/ deep-dive split. Use when the user wants to add a new specialist (another language, framework, or infra area) to this opencode config package, following the same shape as the existing react/style/java/spring/k8s agents.
---

Every agent in this package follows one shape. This skill produces that shape for a new domain instead of hand-rolling it each time.

## 1. Ask what's needed

- **Domain name** — lowercase, hyphenated if multi-word (`terraform`, `go`, `rust`). This becomes the filename and the `@mention` id — pick it deliberately, it's a public interface.
- **One-line description** — what the agent is for and when to reach for it, in the same voice as the existing `description` frontmatter fields (e.g. `agents/java.md`'s: "Java 25 LTS specialist — types, nulls/errors, collections/streams, concurrency (virtual threads), and modern idioms. Use for any plain-Java work…").
- **Mode:**
  - `mode: subagent` — a bounded specialist, `@mention`ed or delegated to for a one-shot task (this is what react/style/java/spring/k8s all are).
  - `mode: primary` — a full mode you `Tab` into for an extended conversation (what `review++`/`plan++` are). A primary agent that must not touch code needs `edit: deny` **and** a scoped `bash` block — an unrestricted shell walks straight around `edit: deny` via `sed -i`. See `review++.md`'s frontmatter for the pattern.
- **Deep-dive split?** — does this domain have real depth beyond a short non-negotiables list? If yes, it gets a `references/<name>/` directory (see step 3). If the domain is narrow, skip it — not every agent needs one.
- **Boundary against its neighbours** — which existing agent does this one abut, and who owns the overlap? Every domain agent states this in its own words (`java` defers Spring concerns to `spring`; `react` defers styling to `style`). An unstated boundary means two agents each assume the other owns the seam, and nobody does.

Step 1 is done when all five are settled. Do not generate a file with a placeholder in it.

## 2. Generate `agents/<name>.md`

Frontmatter:

```yaml
---
description: <the one-line description from step 1>
mode: subagent   # or: primary
---
```

Body skeleton — mirror the existing agents' structure:

1. One sentence: "Non-negotiables for any `<domain>` work. These apply regardless of which skill or task prompted you."
2. A `## Baseline` section naming the assumed version/toolkit (e.g. "Terraform 1.x, AWS provider 5.x") and any scope boundary against a sibling agent (the way `java.md` defers Spring-specific concerns to `spring.md`, and `spring.md` defers language idioms back to `java.md`).
3. 3-6 more `##` sections, each a short list of non-negotiable rules — not a tutorial. Every rule should be something a specialist would actually get wrong by default, not generic advice ("write clean code").
4. A closing `## Going deeper` section (only if step 1 said yes to a deep-dive split):

   ```
   For the reasoning, examples, and edge cases behind any rule above, `Read` the relevant file
   under `references/<name>/` in your opencode config directory — `~/.config/opencode/references/<name>/`
   on macOS/Linux/WSL, `%USERPROFILE%\.config\opencode\references\<name>\` on native Windows (or
   under `$OPENCODE_CONFIG_DIR`/`%OPENCODE_CONFIG_DIR%` if that's set): <list the section files>.
   ```

## 3. Generate `references/<name>/` (only if requested)

Split the depth into 3-6 topic files by the same convention the existing domains use (e.g. `references/java/api-design.md`, `references/react/hooks.md`) — one file per major concern, not one giant file. Each file:

- Opens with a level-1 heading naming the topic.
- Names its siblings ("Part of the `<name>` deep dive. Siblings: `a.md`, `b.md`, …") so a file opened on its own still orients the reader.
- Holds the "why" and edge cases behind the corresponding `##` section in `agents/<name>.md` — the agent file states the rule, the reference file justifies it.

## 4. Tell the caller what's still manual

This skill does not touch `README.md`. Remind the caller to:

- Add the new agent to `README.md`'s tree (`agents/<name>.md ...`) and, if it has a deep-dive, to `references/`.
- Add one line to the "Extending it" section's roster if the package tracks one.
- If the new agent should participate in `swarm`'s parallel dispatch, add it to `skills/swarm/SKILL.md`'s agent list.

README prose needs a human's judgment about where the new agent fits in the package's narrative — this skill only produces the mechanical parts (the agent file and its reference split).
