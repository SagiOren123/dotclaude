// Tests for plugins/remember/store.js — bun test
//
// The headline case here is a reproduced data loss. consolidateStaging used to
// split the model's reply on two markers and write two files, guarding the first
// write and not the second. A reply with no ===ARCHIVE=== section — which the
// prompt explicitly invites, since it only rotates entries older than 3 days and
// on most days none are — left archiveNew at its "" initialiser, and archive.md
// was truncated to zero bytes. archive.md is the terminus of the rotation chain:
// staging compresses into recent.md, recent.md rotates into archive.md, and
// nothing rotates out. There is no other copy.
//
// Before the split, this case was only reachable by booting the whole plugin
// against a stub SDK client and /tmp. That is why it was never tested.

import { test, expect } from "bun:test"
import { rmSync, mkdirSync, writeFileSync, existsSync } from "fs"
import { join } from "path"

import { createStore, parseConsolidation } from "../plugins/remember/store.js"

function freshStore(name) {
  const dir = join("/tmp", name)
  rmSync(dir, { recursive: true, force: true })
  mkdirSync(dir, { recursive: true })
  return createStore(dir)
}

const ARCHIVE = "# Archive\n\n## Week of 2026-06-29\nMonths of memory that exists nowhere else.\n"
const RECENT = "# Recent\n\n## 2026-07-16\nRecent work.\n"

// ── parseConsolidation ───────────────────────────────────────────────────────

test("a reply with no ===ARCHIVE=== section reports the archive as absent, not empty", () => {
  const next = parseConsolidation("===RECENT===\n# Recent\n\n## 2026-07-10\nOld work.")

  expect(next.recent).toContain("## 2026-07-10")
  // The distinction the old code could not make. "" and null both meant "" to it.
  expect(next.archive).toBeNull()
})

test("a reply with both sections reports both", () => {
  const next = parseConsolidation("===RECENT===\n# Recent\n\nr\n===ARCHIVE===\n# Archive\n\na")

  expect(next.recent).toContain("r")
  expect(next.archive).toContain("a")
})

test("missing headers are restored", () => {
  const next = parseConsolidation("===RECENT===\nr\n===ARCHIVE===\na")

  expect(next.recent.startsWith("# Recent")).toBe(true)
  expect(next.archive.startsWith("# Archive")).toBe(true)
})

test("a reply that is not a consolidation is not one", () => {
  expect(parseConsolidation("")).toBeNull()
  expect(parseConsolidation("SKIP")).toBeNull()
  expect(parseConsolidation("I'm afraid I can't do that")).toBeNull()
})

// ── commitConsolidation ──────────────────────────────────────────────────────

test("archive.md survives a reply that says nothing about the archive", () => {
  const store = freshStore("store-test-absent")
  writeFileSync(store.path("archive.md"), ARCHIVE)
  writeFileSync(store.path("recent.md"), RECENT)

  const next = parseConsolidation("===RECENT===\n# Recent\n\n## 2026-07-10\nOld work.")
  const outcome = store.commitConsolidation({ ...next, staged: [] })

  expect(outcome.ok).toBe(true)
  expect(outcome.wrote).toEqual(["recent.md"])
  // The whole point: untouched, not truncated.
  expect(store.read("archive.md")).toBe(ARCHIVE)
  expect(store.read("recent.md")).toContain("## 2026-07-10")
})

test("a commit that would empty a non-empty file is refused whole", () => {
  const store = freshStore("store-test-refuse")
  writeFileSync(store.path("archive.md"), ARCHIVE)
  writeFileSync(store.path("recent.md"), RECENT)

  const outcome = store.commitConsolidation({ recent: "# Recent\n\nnew", archive: "", staged: [] })

  expect(outcome.ok).toBe(false)
  expect(outcome.reason).toContain("archive.md")
  // Refused *whole*: recent.md must not have been written either, even though on
  // its own it was a perfectly good write. A half-applied consolidation is how
  // recent.md and archive.md would disagree about what has been rotated.
  expect(store.read("recent.md")).toBe(RECENT)
  expect(store.read("archive.md")).toBe(ARCHIVE)
})

test("a heading with no entries under it counts as empty", () => {
  const store = freshStore("store-test-bare-heading")
  writeFileSync(store.path("archive.md"), ARCHIVE)

  const outcome = store.commitConsolidation({ recent: null, archive: "# Archive\n\n", staged: [] })

  expect(outcome.ok).toBe(false)
  expect(store.read("archive.md")).toBe(ARCHIVE)
})

test("an empty file may be written when it was already empty", () => {
  const store = freshStore("store-test-empty-ok")
  // Nothing to lose here, so this is not the destructive case.
  const outcome = store.commitConsolidation({ recent: "# Recent\n\nfirst", archive: "", staged: [] })

  expect(outcome.ok).toBe(true)
  expect(store.read("recent.md")).toContain("first")
})

test("staging files are consumed only by a committed write", () => {
  const store = freshStore("store-test-staged")
  writeFileSync(store.path("archive.md"), ARCHIVE)
  writeFileSync(store.path("today-2026-07-10.md"), "## 09:00 | master\nOld work.\n")

  const refused = store.commitConsolidation({
    recent: "# Recent\n\nr", archive: "", staged: ["today-2026-07-10.md"],
  })

  expect(refused.ok).toBe(false)
  // The staging file is the only thing that could rebuild what a bad commit would
  // have destroyed. A refusal must never mark it consumed.
  expect(existsSync(store.path("today-2026-07-10.md"))).toBe(true)
  expect(existsSync(store.path("today-2026-07-10.done.md"))).toBe(false)

  const ok = store.commitConsolidation({
    recent: "# Recent\n\nr", archive: null, staged: ["today-2026-07-10.md"],
  })

  expect(ok.ok).toBe(true)
  expect(existsSync(store.path("today-2026-07-10.done.md"))).toBe(true)
  expect(existsSync(store.path("today-2026-07-10.md"))).toBe(false)
})

// ── listStaging ──────────────────────────────────────────────────────────────

test("staging is today's leftovers, not today's file and not what is already done", () => {
  const store = freshStore("store-test-list")
  writeFileSync(store.path("today-2026-07-10.md"), "old")
  writeFileSync(store.path("today-2026-07-17.md"), "today")
  writeFileSync(store.path("today-2026-07-09.done.md"), "already consolidated")
  writeFileSync(store.path("today-2026-07-08.md"), "   ")
  writeFileSync(store.path("now.md"), "not staging")

  const staging = store.listStaging("2026-07-17")

  expect(Object.keys(staging)).toEqual(["today-2026-07-10.md"])
})

// ── readContext ──────────────────────────────────────────────────────────────

test("context is the files that have content, labelled", () => {
  const store = freshStore("store-test-ctx")
  writeFileSync(store.path("now.md"), "buffer")
  writeFileSync(store.path("archive.md"), ARCHIVE)
  writeFileSync(store.path("recent.md"), "   ")

  const ctx = store.readContext("2026-07-17")

  expect(ctx).toContain("--- now.md ---")
  expect(ctx).toContain("--- archive.md ---")
  expect(ctx).not.toContain("recent.md")
  expect(ctx).not.toContain("identity.md")
})

test("an empty store contributes no context at all", () => {
  expect(freshStore("store-test-ctx-empty").readContext("2026-07-17")).toBe("")
})
