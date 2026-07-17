// Tests for plugins/remember/transcript.js — bun test
//
// These replace three tests that read lib.js as a *string* and asserted on its
// text: expect(LIB).toContain("client.session.messages({ path: { id: sessionId } })"),
// expect(LIB).toContain("msg.info?.role"), and a regex pinning a catch block to a
// comment's position. They were the best test available when the plugin factory
// was the module's only export — but they verified spelling, not behaviour: they
// passed if the string appeared in a comment, and failed on a correct rename.
//
// The bug they were guarding was real. The port called
// client.session.message.list(), which the SDK does not have (it has
// session.messages()), so every save threw a TypeError into a bare `catch {}`.
// A 100-message session produced no memory and no error. Now that the parse has
// a seam, that bug fails a test that calls the code instead of grepping it.

import { test, expect } from "bun:test"

import {
  buildTranscript,
  extractSession,
  listMessages,
  truncateToBytes,
} from "../plugins/remember/transcript.js"

// The SDK's real shape, per @opencode-ai/sdk types.gen.d.ts SessionMessagesResponses:
// Array<{info, parts}>, no .data envelope on either.
const SESSION = [
  { info: { id: "m1", role: "user" }, parts: [{ type: "text", text: "add a LICENSE file" }] },
  {
    info: { id: "m2", role: "assistant" },
    parts: [
      { type: "text", text: "Reading the repo first." },
      { type: "tool", tool: "read", state: { status: "completed", input: { filePath: "/repo/README.md" } } },
      { type: "tool", tool: "bash", state: { status: "completed", input: { command: "git status" } } },
    ],
  },
  { info: { id: "m3", role: "user" }, parts: [{ type: "text", text: "yes, MIT" }] },
  // No text and no completed tool: contributes nothing, must not crash.
  { info: { id: "m4", role: "assistant" }, parts: [{ type: "tool", tool: "edit", state: { status: "pending" } }] },
]

const stubClient = (messages) => ({ session: { messages: async () => ({ data: messages }) } })

// ── The shape ────────────────────────────────────────────────────────────────

test("the SDK's message shape is read, not a .data envelope", () => {
  const t = buildTranscript("s1", SESSION)

  // If the parse reaches for msg.data.role or part.data.text, these come back 0 —
  // and saveSession bails on humanCount === 0, which is exactly what "memory
  // silently does nothing" looked like.
  expect(t.humanCount).toBe(2)
  expect(t.agentCount).toBe(1)
  expect(t.exchanges).toContain("add a LICENSE file")
  expect(t.exchanges).toContain("[HUMAN]")
  expect(t.exchanges).toContain("[AGENT]")
})

test("the method the SDK actually has is the one called", async () => {
  const calls = []
  const client = {
    session: {
      messages: async ({ path }) => { calls.push(path.id); return { data: SESSION } },
    },
  }

  const messages = await listMessages(client, "s1")

  expect(calls).toEqual(["s1"])
  expect(messages).toHaveLength(4)
})

test("the method the SDK does not have fails loudly", async () => {
  // The original bug, reconstructed: a client without session.messages. This must
  // surface as an error on the result, never as a quietly empty transcript.
  const broken = { session: { message: { list: async () => ({ data: SESSION }) } } }

  const t = await extractSession(broken, "s1")

  expect(t.error).toBeTruthy()
  expect(t.humanCount).toBe(0)
})

// ── Rendering ────────────────────────────────────────────────────────────────

test("completed tool calls are rendered; pending ones are not", () => {
  const t = buildTranscript("s1", SESSION)

  expect(t.exchanges).toContain("[TOOL: Read README.md]")
  expect(t.exchanges).toContain("[TOOL: Bash `git status`]")
  expect(t.exchanges).not.toContain("[TOOL: edit]")
})

test("an unknown tool still renders by name", () => {
  const t = buildTranscript("s1", [
    { info: { role: "assistant" }, parts: [{ type: "tool", tool: "webfetch", state: { status: "completed" } }] },
  ])

  expect(t.exchanges).toContain("[TOOL: webfetch]")
})

test("a long bash command is clipped", () => {
  const t = buildTranscript("s1", [
    {
      info: { role: "assistant" },
      parts: [{ type: "tool", tool: "bash", state: { status: "completed", input: { command: "x".repeat(200) } } }],
    },
  ])

  expect(t.exchanges).toContain("x".repeat(80))
  expect(t.exchanges).not.toContain("x".repeat(81))
})

test("a message with no role is skipped rather than thrown on", () => {
  const t = buildTranscript("s1", [{ parts: [{ type: "text", text: "orphan" }] }, ...SESSION])

  expect(t.humanCount).toBe(2)
  expect(t.exchanges).not.toContain("orphan")
})

test("an empty session is a transcript with no exchanges", () => {
  const t = buildTranscript("s1", [])

  expect(t.humanCount).toBe(0)
  expect(t.total).toBe(0)
  expect(t.exchanges).toContain("Session: s1")
})

test("extractSession composes the call and the parse", async () => {
  const t = await extractSession(stubClient(SESSION), "s1")

  expect(t.error).toBeUndefined()
  expect(t.humanCount).toBe(2)
  expect(t.total).toBe(4)
})

// ── Truncation ───────────────────────────────────────────────────────────────

test("a transcript under budget is untouched", () => {
  expect(truncateToBytes("short", 1000)).toBe("short")
})

test("an oversized transcript keeps its newest end and says so", () => {
  const out = truncateToBytes("a".repeat(500) + "NEWEST", 100)

  expect(out).toContain("NEWEST")
  expect(out).toContain("truncated")
  expect(out).not.toContain("a".repeat(200))
})

test("a budget of zero disables truncation", () => {
  const long = "a".repeat(500)

  expect(truncateToBytes(long, 0)).toBe(long)
})
