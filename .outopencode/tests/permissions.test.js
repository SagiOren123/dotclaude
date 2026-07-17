// Tests for the permission config in agents/*.md and opencode.json — bun test
//
// The guard tests cover plugins/guard.js. These cover the layer in front of it:
// the declarative rules opencode itself evaluates. That layer is where the real
// bug lived — `edit: {"~/.config/opencode/plans/*.md": allow}` looked right and
// silently denied every plan write, because opencode matches the path *as the
// model spelled it* (usually relative), not as it resolves.
//
// So these tests model opencode's matcher and assert the verdicts our rules
// produce. The model is grounded in observed behavior, logged verbatim by
// opencode 1.17.18:
//
//   evaluated permission=edit
//     pattern=../../../../../.config/opencode/plans/add-license-2026-07-11.md
//     action.pattern=*                       action.action=deny    (before fix)
//     action.pattern=*.config/opencode/plans/*  action.action=allow  (after fix)
//
// which pins down the two rules that matter: `*` matches across `/`, and the
// LAST matching rule wins.

import { test, expect } from "bun:test"
import { readFileSync, rmSync } from "fs"
import { homedir } from "os"
import { join } from "path"

const DIR = join(import.meta.dir, "..")
// The repo that ships this package — the case where a data_dir named after the
// package would put memory files in the source tree.
const REPO_ROOT = join(DIR, "..")

// ── opencode's matcher, as documented and as observed ────────────────────────

function globToRegExp(pattern) {
  const expanded = pattern.startsWith("~") ? homedir() + pattern.slice(1) : pattern
  const escaped = expanded.replace(/[.+^${}()|[\]\\]/g, "\\$&")
  // `*` = zero or more of any character (crosses `/`); `?` = exactly one.
  return new RegExp("^" + escaped.replace(/\*/g, ".*").replace(/\?/g, ".") + "$")
}

// Rules are an action string, or a map of pattern -> action where the last
// matching entry wins.
function evaluate(rule, value) {
  if (rule === undefined) return undefined
  if (typeof rule === "string") return rule

  let verdict
  for (const [pattern, action] of Object.entries(rule)) {
    if (globToRegExp(pattern).test(value)) verdict = action
  }
  return verdict
}

// ── Read the permission block straight out of the shipped files ──────────────

// Minimal parser for the frontmatter subset we use: a `permission:` map whose
// values are either a scalar action or a nested map of pattern -> action.
// Hand-rolled rather than pulling in a YAML dep, so the tests stay offline.
function readAgentPermissions(name) {
  const text = readFileSync(join(DIR, "agents", `${name}.md`), "utf-8")
  const frontmatter = text.split("---")[1]

  const permission = {}
  let key = null

  for (const raw of frontmatter.split("\n")) {
    const line = raw.replace(/#.*$/, "").trimEnd()
    if (!line.trim()) continue

    const top = line.match(/^permission:\s*$/)
    if (top) { key = "__root__"; continue }
    if (key === null) continue

    const nested = line.match(/^\s{4}"?([^":]+)"?:\s*(\w+)\s*$/)
    if (nested && key && key !== "__root__") {
      permission[key][nested[1]] = nested[2]
      continue
    }

    const scalar = line.match(/^\s{2}(\w+):\s*(\w+)\s*$/)
    if (scalar) { permission[scalar[1]] = scalar[2]; key = scalar[1]; continue }

    const mapKey = line.match(/^\s{2}(\w+):\s*$/)
    if (mapKey) { key = mapKey[1]; permission[key] = {}; continue }
  }

  return permission
}

// `steps: N` caps agentic iterations. It lives outside the permission block, so
// it needs its own read.
function readAgentSteps(name) {
  const text = readFileSync(join(DIR, "agents", `${name}.md`), "utf-8")
  const match = text.split("---")[1].match(/^steps:\s*(\d+)\s*$/m)
  return match ? Number(match[1]) : undefined
}

const PLANS = join(homedir(), ".config", "opencode", "plans")
const plan = readAgentPermissions("plan++")
const review = readAgentPermissions("review++")
const ask = readAgentPermissions("ask")

// ── The regression that shipped broken once ──────────────────────────────────

// The exact path opencode logged when plan++ tried to save a plan. If this comes
// back "deny", plan++ cannot do the one thing it exists for.
test("plan++ may save a plan written as a project-relative path", () => {
  const asModelSpelledIt = "../../../../../.config/opencode/plans/add-license-2026-07-11.md"
  expect(evaluate(plan.edit, asModelSpelledIt)).toBe("allow")
})

test("plan++ may save a plan written as an absolute path", () => {
  expect(evaluate(plan.edit, join(PLANS, "feature-2026-07-11.md"))).toBe("allow")
})

// ── The denials the mode exists to guarantee ─────────────────────────────────

test("plan++ may not write project files, by any spelling", () => {
  for (const path of ["README.md", "./PLAN.md", "src/a.ts", "/home/sagi/proj/a.ts"]) {
    expect(evaluate(plan.edit, path)).toBe("deny")
  }
})

test("plan++ has no shell", () => {
  expect(evaluate(plan.bash, "ls")).toBe("deny")
  expect(evaluate(plan.bash, "git status")).toBe("deny")
})

test("review++ may inspect history but not mutate through the shell", () => {
  expect(evaluate(review.bash, "git diff --staged")).toBe("allow")
  expect(evaluate(review.bash, "git log --oneline")).toBe("allow")
  expect(evaluate(review.bash, "sed -i s/a/b/ f.ts")).toBe("deny")
  expect(evaluate(review.bash, "npm install")).toBe("deny")
})

test("review++ may not write at all", () => {
  expect(evaluate(review.edit, "src/a.ts")).toBe("deny")
  expect(evaluate(review.edit, join(PLANS, "x.md"))).toBe("deny")
})

test("ask may not write at all", () => {
  expect(evaluate(ask.edit, "src/a.ts")).toBe("deny")
  expect(evaluate(ask.edit, join(PLANS, "x.md"))).toBe("deny")
})

test("ask has no shell", () => {
  expect(evaluate(ask.bash, "ls")).toBe("deny")
  expect(evaluate(ask.bash, "git status")).toBe("deny")
})

// The cap is the whole point of the mode: three iterations, then opencode forces
// a text-only reply. Without it, "answers without exploring much" is a request.
test("ask declares the step cap it exists to honour", () => {
  expect(readAgentSteps("ask")).toBe(3)
})

// ── Invariants that keep the lockdown from silently rotting ──────────────────

// `--auto` approves anything not explicitly denied, so the *action* "ask" on a
// writing tool is an `allow` in disguise. Nothing that can mutate may carry it.
// (The agent named `ask` is a different thing entirely — it is one of the agents
// checked here, and every capability it has is `deny`.)
test("no writing capability is left on the 'ask' action — under --auto that means allow", () => {
  for (const [name, perms] of [["plan++", plan], ["review++", review], ["ask", ask]]) {
    for (const cap of ["edit", "bash", "task"]) {
      const rule = perms[cap]
      const actions = typeof rule === "string" ? [rule] : Object.values(rule ?? {})
      expect(actions, `${name}.${cap} must never be "ask"`).not.toContain("ask")
    }
  }
})

// Parent permissions do not propagate to subagents: a writing subagent is a
// clean way around edit:deny. No read-only agent may reach one, ever.
test("no read-only agent can reach a writing subagent", () => {
  for (const [name, perms] of [["plan++", plan], ["review++", review], ["ask", ask]]) {
    expect(evaluate(perms.task, "general"), `${name} must not reach general`).toBe("deny")
    expect(evaluate(perms.task, "build"), `${name} must not reach build`).toBe("deny")
  }
})

// plan++ and review++ still need to explore to do their jobs.
test("plan++ and review++ keep the read-only built-in subagents", () => {
  for (const perms of [plan, review]) {
    expect(evaluate(perms.task, "explore")).toBe("allow")
    expect(evaluate(perms.task, "scout")).toBe("allow")
  }
})

// ask is stricter than the other two, and deliberately so: a subagent's
// iterations do not count against its parent's `steps`, so a single explore call
// would turn the 3-step budget above into no budget at all.
test("ask delegates to nobody — a subagent's steps escape its cap", () => {
  expect(evaluate(ask.task, "explore")).toBe("deny")
  expect(evaluate(ask.task, "scout")).toBe("deny")
  expect(evaluate(ask.task, "general")).toBe("deny")
})

// Catch-alls must come first, since the last matching rule wins. A trailing
// "*": "deny" would silently override every allow above it.
test("every rule map starts with its catch-all", () => {
  for (const perms of [plan, review, ask]) {
    for (const rule of Object.values(perms)) {
      if (typeof rule === "string") continue
      const patterns = Object.keys(rule)
      if (patterns.includes("*")) {
        expect(patterns[0], `"*" must be first, not at index ${patterns.indexOf("*")}`).toBe("*")
      }
    }
  }
})

// ── The shipped opencode.json ────────────────────────────────────────────────

const config = JSON.parse(readFileSync(join(DIR, "opencode.json"), "utf-8"))

test("opencode.json carries no plugin entry — plugins/ auto-loads", () => {
  // A `plugin` entry would hardcode an absolute path that is wrong on every
  // machine but the one that wrote it, and would never reach anyone who already
  // has an opencode.json, since setup.sh only seeds it when absent.
  expect(config.plugin).toBeUndefined()
})

test("opencode.json reaches the plans dir however the path is spelled", () => {
  const ext = config.permission.external_directory
  expect(evaluate(ext, "../../../../../.config/opencode/plans/x.md")).toBe("allow")
  expect(evaluate(ext, join(PLANS, "x.md"))).toBe("allow")
})

test("opencode.json guards the destructive shell defaults", () => {
  const bash = config.permission.bash
  expect(evaluate(bash, "rm -rf /tmp/x")).toBe("deny")
  expect(evaluate(bash, "git push origin main")).toBe("ask")
  expect(evaluate(bash, "ls")).toBe("allow")
})

test("summarization is pinned to an opencode model, not another vendor's CLI", () => {
  expect(config.small_model).toStartWith("opencode/")
})

// ── remember plugin ──────────────────────────────────────────────────────────

// Memory is written to <project>/<data_dir>/. If data_dir were named after the
// package (".outopencode"), then in THIS repo — the one that ships the package —
// the memory directory and the package source directory would be the same path,
// and now.md/recent.md/archive.md would land next to agents/ and plugins/.
test("remember's data_dir cannot collide with the package directory", async () => {
  const cfg = JSON.parse(readFileSync(join(DIR, "plugins", "remember", "config.example.json"), "utf-8"))
  expect(cfg.data_dir).not.toBe(".outopencode")
  expect(cfg.data_dir).not.toBe(".")

  // Asserted by resolving, not by grepping for the constant's spelling: what
  // matters is where memory actually lands for this repo, which is the case the
  // collision would ruin. The bundled config is read for real — it is the thing
  // under test — while the user and project layers are stubbed empty, so this
  // asserts the shipped default rather than whatever is on the machine running it.
  const { resolveConfig } = await import("../plugins/remember/config.js")
  const { rememberDir } = resolveConfig(REPO_ROOT, { user: {}, project: {} })

  expect(rememberDir).not.toBe(DIR)
  expect(rememberDir).not.toBe(REPO_ROOT)
  expect(rememberDir).toBe(join(REPO_ROOT, ".opencode-memory"))
})

// Memory lives inside the project by default, so it must hide itself from git —
// a .gitignore holding "*" ignores the whole directory including itself. Without
// it, every repo shows an untracked .opencode-memory/, and `git add -A` can
// sweep a conversation log into a commit.
test("remember self-ignores when its memory dir is inside the project", async () => {
  const { Remember } = await import("../plugins/remember/lib.js")
  const project = "/tmp/remember-selfignore"
  rmSync(project, { recursive: true, force: true })

  await Remember({
    client: { session: { messages: async () => ({ data: [] }) } },
    directory: project,
    worktree: project,
    $: () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  // Booted for real, so this fails if selfIgnore stops being called at init —
  // which grepping for the call expression could not tell you.
  expect(readFileSync(join(project, ".opencode-memory", ".gitignore"), "utf-8")).toBe("*\n")
})

// The built-in plan agent has no markdown file, so its permissions live in
// opencode.json. Without this block it defaults to "ask" — an allow under --auto.
test("opencode.json locks down the built-in plan agent", () => {
  const plan = config.agent?.plan?.permission
  expect(plan).toBeDefined()

  expect(evaluate(plan.edit, "src/a.ts")).toBe("deny")
  expect(evaluate(plan.edit, "../../../../../.config/opencode/plans/x.md")).toBe("allow")
  expect(evaluate(plan.bash, "sed -i s/a/b/ f.ts")).toBe("deny")
  expect(evaluate(plan.task, "general")).toBe("deny")
  expect(evaluate(plan.task, "explore")).toBe("allow")

  // Nothing that writes may be "ask": under --auto that is an allow.
  for (const cap of ["edit", "bash", "task"]) {
    const rule = plan[cap]
    const actions = typeof rule === "string" ? [rule] : Object.values(rule ?? {})
    expect(actions).not.toContain("ask")
  }
})
