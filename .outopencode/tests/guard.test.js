// Tests for plugins/guard.js — run with: bun test
//
// This file deliberately lives outside plugins/. opencode auto-loads
// plugins/*.{ts,js}, so a test file dropped in there would be loaded as a
// plugin. setup.sh installs the plugins/ tree only, so tests stay in the repo.

import { test, expect, beforeEach } from "bun:test"
import { homedir } from "os"
import { join, relative } from "path"

import { Guard } from "../plugins/guard.js"

const PLANS = join(homedir(), ".config", "opencode", "plans")

// Stand in for the project opencode was launched in; relative tool paths are
// resolved against this, exactly as opencode resolves them.
const PROJECT = "/home/x/proj"

let guard

beforeEach(async () => {
  guard = await Guard({ directory: PROJECT, worktree: PROJECT })
  // opencode hands the agent name to chat.params, not to tool.execute.before.
  await guard["chat.params"]({ sessionID: "plan", agent: "plan++" })
  await guard["chat.params"]({ sessionID: "review", agent: "review++" })
  await guard["chat.params"]({ sessionID: "build", agent: "build" })
  // opencode's built-in plan agent, which ships with edit/bash on "ask".
  await guard["chat.params"]({ sessionID: "builtin", agent: "plan" })
  await guard["chat.params"]({ sessionID: "ask", agent: "ask" })
})

// Returns true if the call was blocked.
async function blocked(sessionID, tool, args) {
  try {
    await guard["tool.execute.before"]({ tool, sessionID, callID: "c" }, { args })
    return false
  } catch {
    return true
  }
}

test("plan++ may write a plan into the plans dir", async () => {
  expect(await blocked("plan", "write", { filePath: join(PLANS, "feature-2026-07-11.md") })).toBe(false)
})

// Regression: the model writes plan paths relative to the project, e.g.
// "../../../../../.config/opencode/plans/x.md". Judging the string rather than
// where it resolves to would deny the one write plan++ exists to perform.
test("plan++ may write a plan given as a project-relative path", async () => {
  const rel = relative(PROJECT, join(PLANS, "add-license-2026-07-11.md"))
  expect(rel.startsWith("..")).toBe(true) // it really is the ../../ form
  expect(await blocked("plan", "write", { filePath: rel })).toBe(false)
})

test("plan++ may not touch project files", async () => {
  expect(await blocked("plan", "edit", { filePath: "/home/x/proj/README.md" })).toBe(true)
  expect(await blocked("plan", "write", { filePath: "/home/x/proj/a.ts" })).toBe(true)
})

test("plan++ may not escape the plans dir by traversal or by prefix", async () => {
  expect(await blocked("plan", "write", { filePath: join(PLANS, "../../../proj/hack.js") })).toBe(true)
  expect(await blocked("plan", "write", { filePath: `${PLANS}-evil/x.md` })).toBe(true)
})

test("plan++ may not patch: apply_patch targets project-relative paths only", async () => {
  expect(await blocked("plan", "apply_patch", { patchText: "*** Update File: src/a.ts" })).toBe(true)
})

test("plan++ has no shell at all", async () => {
  expect(await blocked("plan", "bash", { command: "ls" })).toBe(true)
})

test("read-only tools stay available to plan++", async () => {
  expect(await blocked("plan", "read", { filePath: "/etc/hosts" })).toBe(false)
  expect(await blocked("plan", "grep", { pattern: "foo" })).toBe(false)
})

test("neither agent can launder an edit through a writing subagent", async () => {
  expect(await blocked("plan", "task", { subagent_type: "general" })).toBe(true)
  expect(await blocked("review", "task", { subagent_type: "general" })).toBe(true)
  // The read-only built-ins remain reachable.
  expect(await blocked("plan", "task", { subagent_type: "explore" })).toBe(false)
  expect(await blocked("plan", "task", { subagent_type: "scout" })).toBe(false)
})

test("review++ may inspect history", async () => {
  expect(await blocked("review", "bash", { command: "git diff --staged" })).toBe(false)
  expect(await blocked("review", "bash", { command: "git log --oneline -5" })).toBe(false)
})

test("review++ may not write, anywhere", async () => {
  expect(await blocked("review", "edit", { filePath: "/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("review", "write", { filePath: join(PLANS, "x.md") })).toBe(true)
})

// The allowlist regex is anchored at the start of the command, so a shell
// operator would smuggle a second command in behind an approved prefix.
test("review++ cannot chain a mutating command onto an allowed git command", async () => {
  expect(await blocked("review", "bash", { command: "git diff && rm -rf /tmp/x" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git log; sed -i s/a/b/ f.ts" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git status | tee ../evil.sh" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git diff $(rm -rf /tmp/y)" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git show HEAD > overwrite.ts" })).toBe(true)
})

test("review++ cannot reach a mutating shell directly", async () => {
  expect(await blocked("review", "bash", { command: "sed -i s/a/b/ f.ts" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git checkout -- ." })).toBe(true)
})

// git writes files by itself, with no shell metacharacter anywhere: `--output=`
// is honoured by diff/log/show/blame, and `--pretty=format:` chooses the bytes.
// Both the prefix allowlist and the shell-operator check wave this through, so
// review++ could write arbitrary content to any path — the one thing it exists
// not to do. Verified against real git before fixing.
test("review++ cannot make git itself write a file (--output)", async () => {
  // Fully attacker-chosen content into an arbitrary path. No operator, no redirect.
  expect(
    await blocked("review", "bash", {
      command: "git log -1 --pretty=format:'export const OWNED = true' --output=/home/x/proj/a.ts",
    }),
  ).toBe(true)

  // Every subcommand git honours --output for, in both spellings.
  expect(await blocked("review", "bash", { command: "git show HEAD --output=/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git diff --output=/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git blame --output=/home/x/proj/a.ts f.ts" })).toBe(true)
  expect(await blocked("review", "bash", { command: "git diff --output /home/x/proj/a.ts" })).toBe(true)
})

// The fix must not cost review++ the reading it exists to do. `--output-indicator-*`
// is cosmetic (it picks the +/- marker characters), not a write, and must survive.
test("review++ keeps the read-only git flags it legitimately needs", async () => {
  expect(await blocked("review", "bash", { command: "git log -1 --pretty=format:'%h %s'" })).toBe(false)
  expect(await blocked("review", "bash", { command: "git diff --output-indicator-new=%" })).toBe(false)
  expect(await blocked("review", "bash", { command: "git diff --stat" })).toBe(false)
})

// ── ask: read-only, and capped at 3 steps ────────────────────────────────────

test("ask may read, but may not write or run anything", async () => {
  expect(await blocked("ask", "read", { filePath: "/home/x/proj/a.ts" })).toBe(false)
  expect(await blocked("ask", "grep", { pattern: "authenticate" })).toBe(false)

  expect(await blocked("ask", "edit", { filePath: "/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("ask", "write", { filePath: "/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("ask", "write", { filePath: join(PLANS, "x.md") })).toBe(true)
  expect(await blocked("ask", "bash", { command: "ls" })).toBe(true)
  expect(await blocked("ask", "bash", { command: "git diff" })).toBe(true)
})

// The difference between ask and the other three. They may explore; ask may not,
// because a subagent's iterations do not count against the parent's `steps` — one
// explore call would turn ask's 3-step budget into no budget at all.
test("ask delegates to nobody, not even the read-only subagents", async () => {
  expect(await blocked("ask", "task", { subagent_type: "general" })).toBe(true)
  expect(await blocked("ask", "task", { subagent_type: "explore" })).toBe(true)
  expect(await blocked("ask", "task", { subagent_type: "scout" })).toBe(true)
})

test("agents the guard does not name are left alone", async () => {
  expect(await blocked("build", "edit", { filePath: "/home/x/proj/a.ts" })).toBe(false)
  expect(await blocked("build", "bash", { command: "rm -rf /tmp/x && echo hi" })).toBe(false)
})

test("an unknown session is not constrained (it is a normal build session)", async () => {
  expect(await blocked("never-seen", "edit", { filePath: "/home/x/proj/a.ts" })).toBe(false)
})

// opencode's built-in `plan` agent ships with edits and bash set to "ask" — and
// `--auto` approves everything not explicitly denied, so out of the box it will
// edit code under auto-approve. It is a planner; hold it to that.
test("the built-in plan agent is held to the same limits as plan++", async () => {
  expect(await blocked("builtin", "edit", { filePath: "/home/x/proj/README.md" })).toBe(true)
  expect(await blocked("builtin", "write", { filePath: "/home/x/proj/a.ts" })).toBe(true)
  expect(await blocked("builtin", "bash", { command: "sed -i s/a/b/ f.ts" })).toBe(true)
  expect(await blocked("builtin", "task", { subagent_type: "general" })).toBe(true)

  // Still a planner: it may save a plan, and it may read.
  expect(await blocked("builtin", "write", { filePath: join(PLANS, "x-2026-07-12.md") })).toBe(false)
  expect(await blocked("builtin", "read", { filePath: "/etc/hosts" })).toBe(false)
})
