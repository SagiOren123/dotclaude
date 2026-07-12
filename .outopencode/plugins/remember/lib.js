// opencode-remember — Continuous memory for OpenCode
// Ported from claude-remember v0.8.3 by Digital Process Tools
//
// Hooks implemented:
//   experimental.chat.system.transform — inject memory into system prompt
//   tool.execute.after — auto-save when a tool call advances the conversation
//   event (session.idle) — auto-save when a turn ends with no tool call
//   shell.env — inject REMEMBER_DIR and PROJECT_DIR for shell scripts
//
// The entry point is ../remember.js: opencode auto-loads plugins/*.{ts,js} but
// does not descend into subdirectories, so the flat file re-exports this module.

import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, renameSync } from "fs"
import { join, dirname, resolve, sep } from "path"
import { fileURLToPath } from "url"
import { homedir } from "os"

// fileURLToPath, not url.pathname: on Windows the latter yields "/C:/..." with a
// leading slash, and every prompt template read below would silently come back
// empty (readText swallows the error), disabling summarization altogether.
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))

// ── Path resolution ──────────────────────────────────────────────────────────

// Memory lands in <project>/<DEFAULT_DATA_DIR>/. It must not be named after the
// config package (".outopencode"): in the repo that *ships* that package, the two
// are the same directory, and memory files would be written straight into the
// source tree alongside agents/ and plugins/.
//
// FOOTNOTE: this is deliberately separate from Claude Code's `.remember/`, so the
// two tools keep their own memory. Set data_dir to ".remember" to share one store.
const DEFAULT_DATA_DIR = ".opencode-memory"

// Where a user-global override lives. Under the opencode config dir, not a
// bespoke ~/.outopencode/ that nothing else would ever create.
const USER_CONFIG = join(homedir(), ".config", "opencode", "remember.json")

function sessionDirSlug(projectDir) {
  return projectDir.replace(/[^a-zA-Z0-9]/g, "-")
}

function resolveRememberDir(projectDir) {
  let dataDir = DEFAULT_DATA_DIR

  // Read user-global config for data_dir
  if (existsSync(USER_CONFIG)) {
    try {
      const userCfg = JSON.parse(readFileSync(USER_CONFIG, "utf-8"))
      if (userCfg.data_dir) dataDir = userCfg.data_dir
    } catch {}
  }

  // Read plugin-bundled config for data_dir
  const bundledCfgPath = join(PLUGIN_DIR, "config.example.json")
  if (dataDir === DEFAULT_DATA_DIR && existsSync(bundledCfgPath)) {
    try {
      const bundledCfg = JSON.parse(readFileSync(bundledCfgPath, "utf-8"))
      if (bundledCfg.data_dir) dataDir = bundledCfg.data_dir
    } catch {}
  }

  // Resolve absolute/external paths
  if (dataDir.startsWith("/") || dataDir.startsWith("~")) {
    const slug = sessionDirSlug(projectDir)
    const expanded = dataDir.replace(/^~/, homedir())
    return expanded.replace(/\{slug\}/g, slug)
  }

  // Relative path: resolve against project dir
  return join(projectDir, dataDir)
}

// ── Config merge ─────────────────────────────────────────────────────────────

function loadConfig(rememberDir) {
  const defaults = {
    cooldowns: { save_seconds: 120, ndc_seconds: 3600 },
    thresholds: { min_messages: 3, extract_max_bytes: 300000, consolidate_max_bytes: 600000 },
    features: { ndc_compression: true },
    timezone: "",
    time_format: "24h",
    debug: false,
  }

  const sources = []

  // Plugin-bundled
  const bundledPath = join(PLUGIN_DIR, "config.example.json")
  if (existsSync(bundledPath)) {
    try { sources.push(JSON.parse(readFileSync(bundledPath, "utf-8"))) } catch {}
  }

  // User-global
  if (existsSync(USER_CONFIG)) {
    try { sources.push(JSON.parse(readFileSync(USER_CONFIG, "utf-8"))) } catch {}
  }

  // Per-project
  const projectPath = join(rememberDir, "config.json")
  if (existsSync(projectPath)) {
    try { sources.push(JSON.parse(readFileSync(projectPath, "utf-8"))) } catch {}
  }

  // Deep merge (later wins)
  return sources.reduce((acc, s) => deepMerge(acc, s), defaults)
}

function deepMerge(target, source) {
  const result = { ...target }
  for (const key of Object.keys(source)) {
    if (key.startsWith("_")) continue
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key])
    } else {
      result[key] = source[key]
    }
  }
  return result
}

// ── Time helpers ─────────────────────────────────────────────────────────────

function getTimezone(config) {
  if (config.timezone) return config.timezone
  return Intl.DateTimeFormat().resolvedOptions().timeZone
}

function nowDate(tz) {
  return new Date().toLocaleDateString("en-CA", { timeZone: tz })
}

function nowTime(tz, format) {
  if (format === "12h") {
    return new Date().toLocaleTimeString("en-US", { timeZone: tz, hour: "numeric", minute: "2-digit", hour12: true })
  }
  return new Date().toLocaleTimeString("en-GB", { timeZone: tz, hour: "2-digit", minute: "2-digit", hour12: false })
}

// ── File I/O helpers ─────────────────────────────────────────────────────────

function readText(path) {
  try { return readFileSync(path, "utf-8") } catch { return "" }
}

function writeText(path, content) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, content, "utf-8")
}

function appendText(path, content) {
  mkdirSync(dirname(path), { recursive: true })
  const existing = readText(path)
  writeFileSync(path, existing + content, "utf-8")
}

// ── Errors ───────────────────────────────────────────────────────────────────

// Memory is a background feature: it must never break a session, so every failure
// is caught. But caught must not mean invisible - the whole save path was dead for
// its entire life behind a bare `catch {}`, and the symptom was simply that nothing
// ever appeared. Failures now always land in <rememberDir>/logs/errors.log.
function logError(ctx, stage, err) {
  const line = `${new Date().toISOString()} [${stage}] ${err?.stack || err?.message || err}\n`
  try { appendText(join(ctx.rememberDir, "logs", "errors.log"), line) } catch {}
  if (ctx.config?.debug) console.error(`[remember] ${stage}:`, err?.message ?? err)
}

// The outcome of every save attempt - "saved", "skip", "cooldown", "too-few-turns"
// and so on - lands in <rememberDir>/logs/save.log. None of these are errors: a
// save can correctly decide there is nothing to write (the model returns SKIP for
// a trivial exchange). But without a record, a correct no-op is indistinguishable
// from a broken pipeline - both leave an empty folder. This is the log that
// answers "it ran, and here is why memory did or did not change."
function logSave(ctx, outcome) {
  const line = `${new Date().toISOString()} ${outcome}\n`
  try { appendText(join(ctx.rememberDir, "logs", "save.log"), line) } catch {}
}

// ── Keeping memory out of the user's git history ─────────────────────────────

// When memory lives inside the project, drop a .gitignore holding "*" into it.
// It ignores everything in the directory including itself, so the whole tree is
// invisible to git: it never shows up in `git status`, and `git add -A` cannot
// sweep a conversation log into a commit.
//
// Only in-project. An external memory dir is the user's own tree to manage (a
// private git repo of their own, typically), and writing a .gitignore into it
// would be presumptuous. This mirrors the Claude Code plugin this was ported
// from, which does the same thing under the same condition.
function selfIgnore(rememberDir, projectDir) {
  const inProject = (resolve(rememberDir) + sep).startsWith(resolve(projectDir) + sep)
  if (!inProject) return

  const marker = join(rememberDir, ".gitignore")
  if (existsSync(marker)) return

  try { writeFileSync(marker, "*\n", "utf-8") } catch {}
}

// ── Git branch ───────────────────────────────────────────────────────────────

// Memory entries are headed "## HH:MM | <branch>", so a missing branch makes
// every entry in the log look alike.
async function currentBranch($, projectDir) {
  try {
    const out = await $`git -C ${projectDir} rev-parse --abbrev-ref HEAD`.quiet().text()
    return out.trim() || "unknown"
  } catch {
    return "unknown"
  }
}

// ── Summarization (opencode's own small model) ───────────────────────────────

// Ported from a Claude Code plugin, which shelled out to `claude -p --model haiku`.
// That is gone: no model is named here, and nothing outside opencode is invoked.
// Summarization runs on whatever `small_model` opencode is configured with (the
// same cheap model it already uses for session titles), through opencode's own
// SDK - so it uses opencode's models and providers, never a second CLI's.
//
// Resolved lazily, on first summarization - NOT during plugin init. opencode
// loads plugins while the server is still coming up, so an SDK round-trip in the
// factory function deadlocks the boot: opencode hangs before printing anything.
// Cached after the first call. undefined is fine - session.prompt then falls back
// to the session's own model, which is likewise an opencode-configured one.
function makeSmallModelResolver(client) {
  let cached
  let resolved = false

  return async () => {
    if (resolved) return cached
    resolved = true
    try {
      const cfg = await client.config.get()
      const id = cfg?.data?.small_model
      const slash = id ? id.indexOf("/") : -1
      if (slash > 0) {
        cached = { providerID: id.slice(0, slash), modelID: id.slice(slash + 1) }
      }
    } catch {
      cached = undefined
    }
    return cached
  }
}

// Runs the prompt in a throwaway session and returns its text. The session is
// deleted afterwards so bookkeeping never shows up in the user's session list.
async function callModel(ctx, prompt) {
  const { client, smallModel } = ctx
  const model = await smallModel()

  const created = await client.session.create({ body: { title: "remember (memory)" } })
  const sessionID = created?.data?.id
  if (!sessionID) throw new Error("could not create summarization session")

  // Our own summarizer session will itself go idle. Record it so the session.idle
  // trigger skips it - otherwise the plugin would try to summarize its own
  // bookkeeping session, recursively.
  ctx.ownSessions?.add(sessionID)

  try {
    const res = await client.session.prompt({
      path: { id: sessionID },
      body: {
        ...(model ? { model } : {}),
        // A summarizer that reaches for tools would stall waiting on permission.
        tools: { "*": false },
        parts: [{ type: "text", text: prompt }],
      },
    })

    const text = (res?.data?.parts ?? [])
      .filter((p) => p.type === "text" && p.text)
      .map((p) => p.text)
      .join("\n")
      .trim()

    return { text, isSkip: text.toUpperCase().startsWith("SKIP") }
  } finally {
    try { await client.session.delete({ path: { id: sessionID } }) } catch {}
  }
}

// ── Session extraction (via SDK) ─────────────────────────────────────────────

// The SDK returns Array<{ info: Message, parts: Part[] }>. Both the message and
// its parts are plain objects - there is no `.data` envelope to unwrap, and the
// method is session.messages(), not session.message.list().
async function listMessages(client, sessionId) {
  const res = await client.session.messages({ path: { id: sessionId } })
  return res.data ?? []
}

async function extractSession(client, sessionId) {
  try {
    const data = await listMessages(client, sessionId)
    const exchanges = []
    let humanCount = 0
    let agentCount = 0

    for (const msg of data) {
      const role = msg.info?.role
      if (!role) continue

      const texts = []
      for (const part of msg.parts ?? []) {
        if (part.type === "text" && part.text) {
          texts.push(part.text)
        } else if (part.type === "tool" && part.state?.status === "completed") {
          const input = part.state.input ?? {}
          if (part.tool === "read") {
            texts.push(`[TOOL: Read ${String(input.filePath ?? "?").split("/").pop()}]`)
          } else if (part.tool === "bash") {
            texts.push(`[TOOL: Bash \`${String(input.command ?? "?").slice(0, 80)}\`]`)
          } else {
            texts.push(`[TOOL: ${part.tool}]`)
          }
        }
      }

      if (texts.length === 0) continue
      const speaker = role === "user" ? "HUMAN" : "AGENT"
      exchanges.push(`\n[${speaker}]\n${texts.join("\n")}\n${"-".repeat(40)}`)
      if (speaker === "HUMAN") humanCount++
      else agentCount++
    }

    return {
      exchanges: `Session: ${sessionId}\n${"=".repeat(60)}\n${exchanges.join("\n")}`,
      humanCount,
      agentCount,
      total: data.length,
    }
  } catch (err) {
    return { exchanges: "", humanCount: 0, agentCount: 0, total: 0, error: err.message }
  }
}

// ── Memory file reading ──────────────────────────────────────────────────────

function buildMemoryContext(rememberDir, tz) {
  const today = nowDate(tz)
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
    const path = join(rememberDir, name)
    const content = readText(path).trim()
    if (content) {
      sections.push(`--- ${name} ---\n${content}`)
    }
  }

  return sections.length > 0 ? sections.join("\n\n") : ""
}

// ── Session history hint ────────────────────────────────────────────────────

function getHistoryHint() {
  return readText(join(PLUGIN_DIR, "prompts", "session-history-hint.txt")).trim()
}

// ── NDC compression ──────────────────────────────────────────────────────────

async function compressNow(ctx) {
  const { rememberDir, config } = ctx
  const nowPath = join(rememberDir, "now.md")
  const nowContent = readText(nowPath).trim()
  if (!nowContent) return

  const ndcMarker = join(rememberDir, "tmp", "last-ndc.ts")
  if (existsSync(ndcMarker)) {
    const age = Date.now() - parseInt(readText(ndcMarker) || "0", 10) * 1000
    if (age < (config.cooldowns?.ndc_seconds || 3600) * 1000) return
  }

  const template = readText(join(PLUGIN_DIR, "prompts", "compress-ndc.prompt.txt"))
  if (!template) return

  const prompt = template.replaceAll("{{NOW_CONTENT}}", nowContent)
  const tz = getTimezone(config)
  const todayPath = join(rememberDir, `today-${nowDate(tz)}.md`)

  try {
    writeText(ndcMarker, String(Math.floor(Date.now() / 1000)))

    const result = await callModel(ctx, prompt)
    if (result.isSkip || !result.text) return

    appendText(todayPath, "\n" + result.text)
    writeText(nowPath, "")
  } catch (err) {
    logError(ctx, "compress", err)
  }
}

// ── Consolidation ────────────────────────────────────────────────────────────

async function consolidateStaging(ctx) {
  const { rememberDir, config } = ctx
  const today = nowDate(getTimezone(config))

  // Find past-day staging files
  const stagingFiles = {}
  try {
    for (const name of readdirSync(rememberDir)) {
      if (!name.startsWith("today-") || !name.endsWith(".md")) continue
      if (name.includes(today)) continue
      if (name.endsWith(".done.md")) continue
      const content = readText(join(rememberDir, name)).trim()
      if (content) stagingFiles[name] = content
    }
  } catch {}

  if (Object.keys(stagingFiles).length === 0) return

  const recentPath = join(rememberDir, "recent.md")
  const archivePath = join(rememberDir, "archive.md")
  const recent = readText(recentPath)
  const archive = readText(archivePath)

  const template = readText(join(PLUGIN_DIR, "prompts", "consolidate-staging.prompt.txt"))
  if (!template) return

  // Build staging section
  let stagingSection = ""
  for (const [filename, content] of Object.entries(stagingFiles).sort()) {
    stagingSection += `\n--- ${filename} ---\n${content}\n`
  }

  const prompt = template
    .replaceAll("{{STAGING_FILES}}", stagingSection)
    .replaceAll("{{RECENT}}", recent)
    .replaceAll("{{ARCHIVE}}", archive)

  const maxBytes = config.thresholds?.consolidate_max_bytes || 600000
  if (maxBytes > 0 && Buffer.byteLength(prompt, "utf-8") > maxBytes) {
    if (config.debug) console.error("[remember] consolidation prompt too large, skipping")
    return
  }

  try {
    const result = await callModel(ctx, prompt)
    if (result.isSkip || !result.text.includes("===RECENT===")) return

    // Parse response
    let recentNew = ""
    let archiveNew = ""
    if (result.text.includes("===ARCHIVE===")) {
      const parts = result.text.split("===ARCHIVE===")
      recentNew = parts[0].replace("===RECENT===", "").trim()
      archiveNew = parts[1].trim()
    } else {
      recentNew = result.text.replace("===RECENT===", "").trim()
    }

    if (recentNew && !recentNew.startsWith("# Recent")) recentNew = "# Recent\n\n" + recentNew
    if (archiveNew && !archiveNew.startsWith("# Archive")) archiveNew = "# Archive\n\n" + archiveNew

    writeText(recentPath, recentNew)
    writeText(archivePath, archiveNew)

    // Rename processed staging files
    for (const name of Object.keys(stagingFiles)) {
      const oldPath = join(rememberDir, name)
      try { renameSync(oldPath, oldPath.replace(/\.md$/, ".done.md")) } catch {}
    }
  } catch (err) {
    logError(ctx, "consolidate", err)
  }
}

// ── Save session ─────────────────────────────────────────────────────────────

async function saveSession(ctx, sessionId) {
  const { rememberDir, config, client, $, projectDir } = ctx
  const tz = getTimezone(config)
  const nowPath = join(rememberDir, "now.md")

  // Cooldown check
  const cooldownMarker = join(rememberDir, "tmp", "last-save-ts")
  if (existsSync(cooldownMarker)) {
    const lastMod = parseInt(readText(cooldownMarker) || "0", 10)
    const elapsed = Math.floor(Date.now() / 1000) - lastMod
    if (elapsed < (config.cooldowns?.save_seconds || 120)) {
      logSave(ctx, `cooldown (${elapsed}s < ${config.cooldowns?.save_seconds || 120}s)`)
      return
    }
  }

  // Extract
  const extracted = await extractSession(client, sessionId)
  if (extracted.error) { logSave(ctx, `extract-error: ${extracted.error}`); return }
  if (extracted.humanCount === 0) { logSave(ctx, "no-human-turns"); return }
  const minMessages = config.thresholds?.min_messages || 3
  if (extracted.humanCount < minMessages) {
    logSave(ctx, `too-few-turns (${extracted.humanCount} < ${minMessages})`)
    return
  }

  // Truncate if too large
  let exchanges = extracted.exchanges
  const maxBytes = config.thresholds?.extract_max_bytes || 300000
  if (maxBytes > 0 && Buffer.byteLength(exchanges, "utf-8") > maxBytes) {
    const bytes = new TextEncoder().encode(exchanges)
    const kept = bytes.slice(-maxBytes)
    exchanges = `[NOTE: transcript truncated to last ${maxBytes} of ${bytes.length} bytes]\n\n` + new TextDecoder().decode(kept)
  }

  // Get last entry for dedup
  let lastEntry = "(no previous entry)"
  if (existsSync(nowPath)) {
    const content = readText(nowPath)
    const headers = [...content.matchAll(/^## .+$/gm)]
    if (headers.length > 0) {
      const lastIdx = content.lastIndexOf(headers[headers.length - 1][0])
      lastEntry = content.slice(lastIdx)
    }
  }

  const template = readText(join(PLUGIN_DIR, "prompts", "save-session.prompt.txt"))
  if (!template) { logSave(ctx, "no-template (save-session.prompt.txt missing/empty)"); return }

  const prompt = template
    .replaceAll("{{TIME}}", nowTime(tz, config.time_format))
    .replaceAll("{{BRANCH}}", await currentBranch($, projectDir))
    .replaceAll("{{LAST_ENTRY}}", lastEntry)
    .replaceAll("{{EXTRACT}}", exchanges)

  try {
    writeText(cooldownMarker, String(Math.floor(Date.now() / 1000)))

    const result = await callModel(ctx, prompt)
    if (result.isSkip) { logSave(ctx, "skip (model judged nothing worth saving)"); return }
    if (!result.text) { logSave(ctx, "empty (model returned no text)"); return }

    // Validate format
    const firstLine = result.text.split("\n")[0]
    if (!/^## \d{2}:\d{2}/.test(firstLine)) {
      if (config.debug) console.error("[remember] unexpected format:", firstLine.slice(0, 80))
    }

    appendText(nowPath, "\n" + result.text)
    logSave(ctx, "saved")

    // Compaction runs in the background: each pass is its own model round-trip, and
    // a tool call must not wait on it. But it is handed to track() rather than left
    // to float - saveSession's promise settles the moment these are launched, so an
    // untracked pass is invisible to dispose() and dies with the process. That is
    // the very failure track() exists to prevent; the primary save must not be the
    // only thing it covers.
    if (config.features?.ndc_compression !== false) {
      ctx.track(compressNow(ctx).catch((err) => logError(ctx, "compress", err)))
    }
    ctx.track(consolidateStaging(ctx).catch((err) => logError(ctx, "consolidate", err)))
  } catch (err) {
    logError(ctx, "save", err)
  }
}

// ── Plugin entry point ───────────────────────────────────────────────────────

export const Remember = async ({ client, directory, worktree, $ }) => {
  const projectDir = worktree || directory
  const rememberDir = resolveRememberDir(projectDir)
  const config = loadConfig(rememberDir)
  const tz = getTimezone(config)

  // A save is started from a tool hook and must not block it - summarizing takes
  // seconds, and a tool call should not wait on it. But fire-and-forget alone
  // loses the save whenever the process ends first, which `opencode run` always
  // does: it prints its answer and exits while the summarizer is still in flight.
  // So the work is tracked here and awaited in dispose(), which opencode runs on
  // shutdown. This is also what deletes the throwaway summarizer session, which a
  // killed process would otherwise leave orphaned in the session list.
  let inFlight = Promise.resolve()
  const track = (work) => { inFlight = inFlight.then(() => work).catch(() => {}) }

  // Nothing here may await the SDK: this factory runs while opencode is still
  // starting its server, and a round-trip would deadlock the boot. The resolver
  // defers that call to the first actual summarization.
  //
  // ownSessions holds the ids of the throwaway summarizer sessions this plugin
  // creates, so the session.idle trigger can tell its own bookkeeping apart from
  // a real user session and never summarize itself. track is carried here so the
  // background compaction passes saveSession launches are covered by dispose() too.
  const ctx = {
    rememberDir, config, client, smallModel: makeSmallModelResolver(client), $, projectDir,
    ownSessions: new Set(),
    track,
  }

  // Sessions with a save already running. Both triggers fire for the same turn - a
  // tool completes (tool.execute.after), then the turn ends (session.idle) - and
  // each one reads the message count and the cooldown marker *before* either writes
  // them back. Without this, both pass their checks on the same stale state and the
  // turn is summarized twice: two model calls, two identical entries in now.md.
  //
  // The claim below is made synchronously, before the first await. Claiming after it
  // would leave the race exactly as it was: the second trigger would run its check
  // while the first is still suspended on listMessages, and see nothing in flight.
  const saving = new Set()

  // Track last save position per session
  const lastSaveFile = join(rememberDir, "tmp", "last-save.json")
  let lastSave = { session: "", line: 0 }
  try { lastSave = JSON.parse(readText(lastSaveFile)) } catch {}

  mkdirSync(join(rememberDir, "tmp"), { recursive: true })
  mkdirSync(join(rememberDir, "logs"), { recursive: true })
  selfIgnore(rememberDir, projectDir)

  // Consider a save for a session that has gained messages since its last save.
  // Shared by both triggers: a tool finishing (tool.execute.after) and a turn
  // finishing with no tool at all (session.idle). saveSession's own save_seconds
  // cooldown is what actually paces the work, so calling this often is cheap - the
  // delta check here only avoids re-summarizing an unchanged transcript.
  async function maybeSave(sessionID) {
    if (!sessionID) return
    if (ctx.ownSessions.has(sessionID)) return
    if (saving.has(sessionID)) return

    // Claimed here, synchronously, so a second trigger for the same turn returns at
    // the line above rather than racing this one through the checks below.
    saving.add(sessionID)
    let started = false

    try {
      const count = (await listMessages(client, sessionID)).length

      const lastCount = lastSave.session === sessionID ? lastSave.line : 0
      const delta = count - lastCount

      if (delta >= (config.thresholds?.save_message_delta ?? 1)) {
        lastSave = { session: sessionID, line: count }
        writeText(lastSaveFile, JSON.stringify(lastSave))
        started = true
        track(
          saveSession(ctx, sessionID)
            .catch((err) => logError(ctx, "save", err))
            .finally(() => saving.delete(sessionID)),
        )
      }
    } catch (err) {
      // Never swallow this silently. A `catch {}` here is why a save path that
      // could not run at all - it called an SDK method that does not exist -
      // looked exactly like a save path that simply had nothing to do.
      logError(ctx, "trigger", err)
    } finally {
      // Only release here if no save was launched. If one was, it owns the claim
      // until it settles - releasing now would reopen the race for its whole run.
      if (!started) saving.delete(sessionID)
    }
  }

  return {
    // ── Let an in-flight save finish before opencode exits ──
    //
    // Drain the chain, don't just await it once. saveSession tracks its compaction
    // passes *while it is running*, so `inFlight` grows after dispose() has already
    // read it - and awaiting the value captured on entry would return before that
    // late work, leaving exactly the orphaned background pass this is here to stop.
    // Loop until an await adds nothing new.
    async dispose() {
      let awaited
      do {
        awaited = inFlight
        await awaited
      } while (inFlight !== awaited)
    },

    // ── Inject memory into system prompt ──
    async "experimental.chat.system.transform"(hookInput, output) {
      const memoryContent = buildMemoryContext(rememberDir, tz)
      if (!memoryContent) return

      const hint = getHistoryHint()
      output.system.push(
        hint
          ? `${hint}\n\n=== MEMORY ===\n${memoryContent}`
          : `=== MEMORY ===\n${memoryContent}`,
      )
    },

    // ── Auto-save on tool use ──
    async "tool.execute.after"(hookInput) {
      await maybeSave(hookInput.sessionID)
    },

    // ── Auto-save when a turn finishes with no tool call ──
    //
    // tool.execute.after only fires if the model happened to call a tool, so a
    // conversation that ends in plain discussion never triggered a save - the
    // reported "20 turns and nothing saved" case. session.idle fires once per
    // completed assistant turn regardless of tools, so it catches those. On the
    // long-lived server (TUI, desktop) it is the trigger that actually lands
    // memory; the process stays alive, so the tracked save finishes on its own.
    async event({ event }) {
      if (event?.type === "session.idle") {
        await maybeSave(event.properties?.sessionID)
      }
    },

    // ── Inject env vars for shell scripts ──
    async "shell.env"(hookInput, output) {
      output.env.REMEMBER_DIR = rememberDir
      output.env.PROJECT_DIR = projectDir
      output.env.REMEMBER_TZ = tz
    },
  }
}
