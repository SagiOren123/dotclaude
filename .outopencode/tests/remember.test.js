// Tests for plugins/remember/lib.js — the opencode adapter — bun test
//
// These exist because the save path was dead for the whole life of the port and
// nothing said so. It called client.session.message.list(), which the SDK does
// not have (it has session.messages()), so every trigger threw a TypeError into
// a bare `catch {}`. A 100-message session produced no memory and no error.
//
// The stub below returns the SDK's real shape — Array<{info, parts}>, per
// @opencode-ai/sdk types.gen.d.ts SessionMessagesResponses — so a wrong method
// name or a wrong parse fails here instead of silently in production.
//
// This file covers what only the adapter can answer: that the hooks exist, that
// session.idle reaches the save path, and that the two triggers do not race. The
// parse those tests used to assert on by grepping this file's *text* now has a
// seam of its own — see transcript.test.js.

import { test, expect } from "bun:test"
import { readFileSync, rmSync, mkdirSync, writeFileSync } from "fs"
import { join } from "path"

// saveSession refuses to run twice inside its cooldown, and the marker for that
// lives on disk. A dir left behind by an earlier run would make these tests pass or
// fail depending on how recently they last ran, so each starts from nothing.
function freshDir(name, config) {
  const dir = join("/tmp", name)
  rmSync(dir, { recursive: true, force: true })
  if (config) {
    // Per-project config lives in the memory dir, not the project root: loadConfig
    // reads <rememberDir>/config.json, and rememberDir is <project>/.opencode-memory.
    const rememberDir = join(dir, ".opencode-memory")
    mkdirSync(rememberDir, { recursive: true })
    writeFileSync(join(rememberDir, "config.json"), JSON.stringify(config))
  }
  return dir
}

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

// SESSION has 2 human turns — under the min_messages floor of 3, so saveSession
// bails on it and never reaches the model. The tests below need a save to actually
// run end to end, so they use a transcript that clears the floor.
const THREE_HUMAN_TURNS = [
  ...SESSION,
  { info: { id: "m5", role: "user" }, parts: [{ type: "text", text: "and add a README" }] },
  { info: { id: "m6", role: "assistant" }, parts: [{ type: "text", text: "Done." }] },
]

const { Remember } = await import("../plugins/remember/lib.js")

// The replacement for `expect(LIB).toContain('logError(ctx, "trigger", err)')`.
// That test asserted the source contained a call; this one breaks the SDK the
// same way the original bug did — a method that throws — and reads errors.log
// back. It fails if the catch is ever re-emptied, which is the actual thing
// worth protecting, and it does not care how the log line is spelled.
test("a throwing SDK lands in errors.log instead of vanishing", async () => {
  const dir = freshDir("remember-test-errlog")
  const client = {
    session: {
      messages: async () => {
        throw new TypeError("client.session.message.list is not a function")
      },
    },
  }

  const hooks = await Remember({
    client, directory: dir, worktree: dir,
    $: () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-err" } } })
  await hooks.dispose()

  const log = readFileSync(join(dir, ".opencode-memory", "logs", "errors.log"), "utf-8")
  expect(log).toContain("[trigger]")
  expect(log).toContain("is not a function")
})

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
  // The trigger that saves a turn ending in discussion, with no tool call.
  expect(typeof hooks.event).toBe("function")
})

// A conversation that ends in discussion never calls a tool, so tool.execute.after
// never fires. session.idle is the trigger that catches it. Prove the idle event
// actually reaches into the session (reads its messages) so a save can follow —
// this is the exact "20 turns and nothing saved" path.
test("session.idle drives a save on a turn with no tool call", async () => {
  const read = []
  const client = {
    session: {
      messages: async ({ path }) => { read.push(path.id); return { data: SESSION } },
    },
  }
  const hooks = await Remember({
    client,
    directory: "/tmp/remember-test-idle",
    worktree: "/tmp/remember-test-idle",
    $: async () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-1" } } })

  expect(read).toContain("live-1")
})

// A non-idle event must not trigger anything — the hook is a firehose of every
// event type, and only session.idle should reach the save path.
test("unrelated events do not trigger a save", async () => {
  const read = []
  const client = {
    session: {
      messages: async ({ path }) => { read.push(path.id); return { data: SESSION } },
    },
  }
  const hooks = await Remember({
    client,
    directory: "/tmp/remember-test-idle2",
    worktree: "/tmp/remember-test-idle2",
    $: async () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  await hooks.event({ event: { type: "message.updated", properties: { sessionID: "live-2" } } })

  expect(read).not.toContain("live-2")
})

// The plugin creates throwaway summarizer sessions, which themselves go idle. If
// the idle trigger did not skip them it would summarize its own bookkeeping,
// recursively. Drive it: let a real save run (which creates a summarizer session
// through the stub), then fire session.idle for *that* session id and assert the
// plugin never reads it back. Asserting on the source text instead would still
// pass if the check were moved somewhere it no longer runs.
test("the idle trigger cannot recurse into the plugin's own summarizer session", async () => {
  const dir = freshDir("remember-test-recurse")
  const read = []
  let summarizerID = ""

  const client = {
    session: {
      messages: async ({ path }) => { read.push(path.id); return { data: THREE_HUMAN_TURNS } },
      create: async () => { summarizerID = "ses_summarizer"; return { data: { id: summarizerID } } },
      prompt: async () => ({ data: { parts: [{ type: "text", text: "## 10:00 | main\nDid a thing." }] } }),
      delete: async () => ({}),
    },
  }

  const hooks = await Remember({
    client,
    directory: dir,
    worktree: dir,
    $: () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  // A real turn: this saves, and creates a summarizer session on the way.
  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-3" } } })
  await hooks.dispose() // let the tracked save (and its compaction) finish

  expect(summarizerID).toBe("ses_summarizer") // the save really ran
  read.length = 0

  // Now the summarizer session goes idle, exactly as opencode would report it.
  await hooks.event({ event: { type: "session.idle", properties: { sessionID: summarizerID } } })

  // It must be recognized as our own and skipped — not read, not summarized.
  expect(read).not.toContain(summarizerID)
  expect(read).toEqual([])
})

// Both triggers fire for a single turn (a tool completes, then the turn ends). Each
// used to read the message count before the other wrote it back, so both passed the
// delta check on the same stale state and the turn was summarized twice — two model
// calls, two identical entries. The in-flight claim is taken before the first await.
test("one turn is saved once, even when both triggers fire for it", async () => {
  // NDC compression off: it is a second model round-trip of its own, so leaving it on
  // would make `creates` count compaction as well as saves and the assertion would be
  // measuring the wrong thing.
  const dir = freshDir("remember-test-race", { features: { ndc_compression: false } })
  let creates = 0
  let counted = 0

  const client = {
    session: {
      // The two triggers must see *different* message counts, which is what really
      // happens: the tool completes, then the assistant's closing message lands, then
      // the turn goes idle. Hand them identical counts and the lastSave bookkeeping
      // absorbs the second trigger by itself (delta 0) — the race is masked and the
      // test proves nothing. So: first read 6 messages, every read after that 7.
      messages: async () => {
        counted += 1
        const extra =
          counted === 1
            ? []
            : [{ info: { id: "m7", role: "assistant" }, parts: [{ type: "text", text: "ok" }] }]
        return { data: [...THREE_HUMAN_TURNS, ...extra] }
      },
      create: async () => { creates++; return { data: { id: `ses_sum_${creates}` } } },
      prompt: async () => ({ data: { parts: [{ type: "text", text: "## 10:00 | main\nDid a thing." }] } }),
      delete: async () => ({}),
    },
  }

  const hooks = await Remember({
    client,
    directory: dir,
    worktree: dir,
    $: () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  // Fire both triggers for the same session without awaiting between them — this is
  // the interleaving that used to double-save.
  await Promise.all([
    hooks["tool.execute.after"]({ sessionID: "live-4" }),
    hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-4" } } }),
  ])
  await hooks.dispose()

  // One summarizer session === one save. Two would mean the turn was summarized twice.
  expect(creates).toBe(1)
})

// saveSession launches NDC compression and consolidation as background passes. Its
// own promise settles the moment they are launched, so if they are not tracked they
// are invisible to dispose() and die with the process — the exact failure track()
// exists to prevent. dispose() must not resolve while they are still in flight.
test("dispose waits for the background compaction passes, not just the save", async () => {
  const dir = freshDir("remember-test-compact")
  let prompts = 0
  let compactionDone = false

  const client = {
    session: {
      messages: async () => ({ data: THREE_HUMAN_TURNS }),
      create: async () => ({ data: { id: "ses_sum" } }),
      prompt: async () => {
        prompts += 1
        // Call 1 is the save itself. Call 2 is the NDC compaction saveSession kicks
        // off in the background — the one that used to be orphaned. Only that one is
        // made slow, so a dispose() which returned after merely the save would resolve
        // with compactionDone still false. (Flagging on *any* prompt would let the
        // save alone satisfy the assertion, and the test would prove nothing.)
        if (prompts > 1) {
          await new Promise((r) => setTimeout(r, 20))
          compactionDone = true
        }
        return { data: { parts: [{ type: "text", text: "## 10:00 | main\nDid a thing." }] } }
      },
      delete: async () => ({}),
    },
  }

  const hooks = await Remember({
    client,
    directory: dir,
    worktree: dir,
    $: () => ({ quiet: () => ({ text: async () => "main" }) }),
  })

  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-5" } } })
  await hooks.dispose()

  expect(compactionDone).toBe(true)
})

// store.test.js proves commitConsolidation refuses to empty a file. This proves
// the adapter actually routes the model's reply through that refusal — the wiring
// is where the original bug lived, not the arithmetic. Driven through the real
// session.idle hook and dispose(), exactly as opencode drives it.
test("a consolidation reply with no ===ARCHIVE=== section cannot wipe archive.md", async () => {
  const dir = freshDir("remember-test-archive")
  const store = join(dir, ".opencode-memory")
  mkdirSync(store, { recursive: true })
  const archive = "# Archive\n\n## Week of 2026-06-29\nMemory that exists nowhere else.\n"
  writeFileSync(join(store, "archive.md"), archive)
  writeFileSync(join(store, "recent.md"), "# Recent\n\n## 2026-07-16\nRecent work.\n")
  // A past-day staging file, so consolidation has work to do.
  writeFileSync(join(store, "today-2026-07-10.md"), "## 09:00 | master\nOld work.\n")

  let prompts = 0
  const client = {
    session: {
      messages: async () => ({ data: THREE_HUMAN_TURNS }),
      create: async () => ({ data: { id: "ses_sum" } }),
      prompt: async () => {
        prompts += 1
        // Call 1 is the save. Later calls are the background compaction passes;
        // the consolidation one gets a reply that rotates nothing — which the
        // prompt invites, since it only rotates entries older than 3 days.
        const text =
          prompts === 1
            ? "## 10:00 | master\nDid a thing."
            : "===RECENT===\n# Recent\n\n## 2026-07-10\nOld work."
        return { data: { parts: [{ type: "text", text }] } }
      },
      delete: async () => ({}),
    },
  }

  const hooks = await Remember({
    client, directory: dir, worktree: dir,
    $: () => ({ quiet: () => ({ text: async () => "master" }) }),
  })

  await hooks.event({ event: { type: "session.idle", properties: { sessionID: "live-arc" } } })
  await hooks.dispose()

  expect(readFileSync(join(store, "archive.md"), "utf-8")).toBe(archive)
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
