// The memory store — the files under <rememberDir>/ and the rules for changing them.
//
// This exists because parsing a model's reply and overwriting the store used to
// be the same step. consolidateStaging split the reply on two markers and then
// called writeText twice, guarding the first write and not the second: a reply
// with no ===ARCHIVE=== section left archiveNew at its "" initialiser, and
// archive.md - the terminus of the rotation chain, the one file nothing rotates
// out of - was truncated to zero bytes. Silently, in a background pass, with the
// staging files renamed .done.md in the same breath.
//
// So the store owns one rule the callers cannot opt out of: a commit never
// replaces memory with nothing. Absent and empty are different answers, and only
// the store gets to act on either.

import { readFileSync, writeFileSync, mkdirSync, readdirSync, renameSync } from "fs"
import { join, dirname } from "path"

export function readText(path) {
  try {
    return readFileSync(path, "utf-8")
  } catch {
    return ""
  }
}

export function writeText(path, content) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content, "utf-8")
}

export function appendText(path, content) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, readText(path) + content, "utf-8")
}

/**
 * Parse a consolidation reply into a candidate state, or null if it is not one.
 *
 * The distinction this returns is the whole point: `archive: null` means the
 * model said nothing about the archive - which the prompt explicitly invites,
 * since it only rotates entries older than 3 days and on most days none are.
 * That is not the same as the model asking for an empty archive, and the old
 * code could not tell the two apart because both arrived as "".
 */
export function parseConsolidation(text) {
  if (!text || !text.includes("===RECENT===")) return null

  let recent
  let archive = null

  if (text.includes("===ARCHIVE===")) {
    const [before, after] = text.split("===ARCHIVE===")
    recent = before.replace("===RECENT===", "").trim()
    archive = after.trim()
  } else {
    recent = text.replace("===RECENT===", "").trim()
  }

  if (recent && !recent.startsWith("# Recent")) recent = "# Recent\n\n" + recent
  if (archive && !archive.startsWith("# Archive")) archive = "# Archive\n\n" + archive

  return { recent, archive }
}

/** A section is only content if it survives having its heading stripped. */
function isEmptySection(text) {
  return text.replace(/^#\s*(Recent|Archive)\s*$/gim, "").trim().length === 0
}

export function createStore(rememberDir) {
  const path = (name) => join(rememberDir, name)

  return {
    rememberDir,
    path,
    read: (name) => readText(path(name)),

    init() {
      mkdirSync(path("tmp"), { recursive: true })
      mkdirSync(path("logs"), { recursive: true })
    },

    /** The memory injected into the system prompt, newest-relevant first. */
    readContext(today) {
      const files = [
        "identity.md",
        "core-memories.md",
        `today-${today}.md`,
        "now.md",
        "recent.md",
        "archive.md",
      ]
      const sections = []
      for (const name of files) {
        const content = readText(path(name)).trim()
        if (content) sections.push(`--- ${name} ---\n${content}`)
      }
      return sections.join("\n\n")
    },

    /** Past-day staging files with content, as { name: content }. */
    listStaging(today) {
      const staging = {}
      let names
      try {
        names = readdirSync(rememberDir)
      } catch {
        return staging
      }
      for (const name of names) {
        if (!name.startsWith("today-") || !name.endsWith(".md")) continue
        if (name.includes(today) || name.endsWith(".done.md")) continue
        const content = readText(path(name)).trim()
        if (content) staging[name] = content
      }
      return staging
    },

    /**
     * Commit a consolidation, or refuse it whole.
     *
     * Every file is checked before any file is written, so a refusal leaves the
     * store exactly as it was. A null section is left alone - the model said
     * nothing about it. A section that would empty a file that currently has
     * content is a refusal: compression never legitimately produces nothing from
     * something, so that reply is a malformed one, not an instruction.
     *
     * Staging files are renamed .done.md only on a committed write. They are the
     * only source that could rebuild what a bad commit would have destroyed, so
     * they are never consumed by a refusal.
     */
    commitConsolidation({ recent, archive, staged = [] }) {
      const pending = []

      for (const [name, next] of [
        ["recent.md", recent],
        ["archive.md", archive],
      ]) {
        if (next == null) continue
        const current = readText(path(name))
        if (current.trim() && isEmptySection(next)) {
          return {
            ok: false,
            reason: `refused: ${name} would go from ${current.length} bytes to empty`,
          }
        }
        pending.push([name, next])
      }

      if (pending.length === 0) return { ok: false, reason: "refused: reply changed nothing" }

      for (const [name, content] of pending) writeText(path(name), content)

      for (const name of staged) {
        try {
          renameSync(path(name), path(name).replace(/\.md$/, ".done.md"))
        } catch {}
      }

      return { ok: true, wrote: pending.map(([name]) => name) }
    },
  }
}
