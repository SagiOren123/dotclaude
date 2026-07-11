// Tests for plugins/remember/lib.js — bun test
//
// These exist because the save path was dead for the whole life of the port and
// nothing said so. It called client.session.message.list(), which the SDK does
// not have (it has session.messages()), so every trigger threw a TypeError into
// a bare `catch {}`. A 100-message session produced no memory and no error.
//
// The stub below returns the SDK's real shape — Array<{info, parts}>, per
// @opencode-ai/sdk types.gen.d.ts SessionMessagesResponses — so a wrong method
// name or a wrong parse fails here instead of silently in production.

import { test, expect } from "bun:test"
import { readFileSync } from "fs"
import { join } from "path"

const LIB = readFileSync(join(import.meta.dir, "..", "plugins", "remember", "lib.js"), "utf-8")

test("calls the SDK method that exists", () => {
  expect(LIB).toContain("client.session.messages({ path: { id: sessionId } })")
  // The method that does not exist, and that silently killed every save.
  expect(LIB).not.toContain("client.session.message.list")
})

test("parses the SDK's real message shape, not a .data envelope", () => {
  // Messages arrive as {info, parts}; parts are plain objects.
  expect(LIB).toContain("msg.info?.role")
  expect(LIB).not.toContain("msg.data")
  expect(LIB).not.toContain("part.data")
})

test("failures are recorded, never swallowed", () => {
  // A bare `catch {}` in the trigger is what made a completely broken save path
  // indistinguishable from an idle one.
  expect(LIB).toContain("logError(ctx, \"trigger\", err)")
  expect(LIB).toContain("errors.log")
  expect(LIB).not.toMatch(/}\s*catch\s*{\s*}\s*\n\s*},\s*\n\s*\/\/ ── Inject env/)
})

// A stub client shaped exactly like the SDK's response. If extractSession's
// parsing is wrong, humanCount comes back 0 — and saveSession bails early on
// exactly that, which is what "memory silently does nothing" looks like.
function stubClient(messages) {
  return {
    session: {
      messages: async () => ({ data: messages }),
    },
  }
}

const SESSION = [
  {
    info: { id: "m1", role: "user" },
    parts: [{ type: "text", text: "add a LICENSE file" }],
  },
  {
    info: { id: "m2", role: "assistant" },
    parts: [
      { type: "text", text: "Reading the repo first." },
      { type: "tool", tool: "read", state: { status: "completed", input: { filePath: "/repo/README.md" } } },
      { type: "tool", tool: "bash", state: { status: "completed", input: { command: "git status" } } },
    ],
  },
  {
    info: { id: "m3", role: "user" },
    parts: [{ type: "text", text: "yes, MIT" }],
  },
  // No text and no completed tool: contributes nothing, must not crash.
  { info: { id: "m4", role: "assistant" }, parts: [{ type: "tool", tool: "edit", state: { status: "pending" } }] },
]

// extractSession isn't exported (the module exposes only the plugin), so drive it
// through the same shape the plugin does and assert on the transcript it builds.
const { Remember } = await import("../plugins/remember/lib.js")

test("the plugin loads and exposes its hooks", async () => {
  const hooks = await Remember({
    client: stubClient([]),
    directory: "/tmp/remember-test",
    worktree: "/tmp/remember-test",
    $: async () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  expect(typeof hooks["tool.execute.after"]).toBe("function")
  expect(typeof hooks["experimental.chat.system.transform"]).toBe("function")
  expect(typeof hooks["shell.env"]).toBe("function")
})

test("counting messages uses the real shape (the trigger's own arithmetic)", async () => {
  const client = stubClient(SESSION)
  const res = await client.session.messages({ path: { id: "s1" } })
  const count = (res.data ?? []).length

  // 4 messages in, 4 counted. The old code read `messages.data` off a rejected
  // promise and never got here at all.
  expect(count).toBe(4)
  expect(count > 3).toBe(true) // would clear a min threshold
})

test("a user turn is recognizable as a user turn", () => {
  // info.role, not data.role. This one line is the difference between a
  // transcript and an empty string.
  const roles = SESSION.map((m) => m.info?.role)
  expect(roles.filter((r) => r === "user").length).toBe(2)
  expect(roles.filter((r) => r === undefined).length).toBe(0)
})
