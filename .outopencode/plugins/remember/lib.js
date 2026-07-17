// opencode-remember — Continuous memory for OpenCode
// Ported from claude-remember v0.8.3 by Digital Process Tools
//
// This file is the opencode adapter: it knows the hook names, the SDK, and the
// host's boot constraints, and it wires them to modules that know none of that.
//
//   config.js     — resolve the store directory + merged config, once
//   store.js      — the memory files and the rules for changing them
//   transcript.js — the SDK's message shape → a summarizable transcript
//
// Hooks implemented:
//   experimental.chat.system.transform — inject memory into system prompt
//   tool.execute.after — auto-save when a tool call advances the conversation
//   event (session.idle) — auto-save when a turn ends with no tool call
//   shell.env — inject REMEMBER_DIR and PROJECT_DIR for shell scripts
//
// The entry point is ../remember.js: opencode auto-loads plugins/*.{ts,js} but
// does not descend into subdirectories, so the flat file re-exports this module.

import { existsSync, writeFileSync } from "fs"
import { join, dirname, resolve, sep } from "path"
import { fileURLToPath } from "url"

import { resolveConfig } from "./config.js"
import { createStore, readText, writeText, appendText, parseConsolidation } from "./store.js"
import { listMessages, extractSession, truncateToBytes } from "./transcript.js"

// fileURLToPath, not url.pathname: on Windows the latter yields "/C:/..." with a
// leading slash, and every prompt template read below would silently come back
// empty (readText swallows the error), disabling summarization altogether.
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))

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

// ── Errors ───────────────────────────────────────────────────────────────────

// Memory is a background feature: it must never break a session, so every failure
// is caught. But caught must not mean invisible - the whole save path was dead for
// its entire life behind a bare `catch {}`, and the symptom was simply that nothing
// ever appeared. Failures now always land in <rememberDir>/logs/errors.log.
function logError(ctx, stage, err) {
  const line = `${new Date().toISOString()} [${stage}] ${err?.stack || err?.message || err}\n`
  try { appendText(ctx.store.path("logs/errors.log"), line) } catch {}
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
  try { appendText(ctx.store.path("logs/save.log"), line) } catch {}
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

// ── Prompt templates ─────────────────────────────────────────────────────────

function readTemplate(name) {
  return readText(join(PLUGIN_DIR, "prompts", name))
}

function getHistoryHint() {
  return readTemplate("session-history-hint.txt").trim()
}

// ── NDC compression ──────────────────────────────────────────────────────────

async function compressNow(ctx) {
  const { store, config } = ctx
  const nowContent = store.read("now.md").trim()
  if (!nowContent) return

  const ndcMarker = store.path("tmp/last-ndc.ts")
  if (existsSync(ndcMarker)) {
    const age = Date.now() - parseInt(readText(ndcMarker) || "0", 10) * 1000
    if (age < (config.cooldowns?.ndc_seconds || 3600) * 1000) return
  }

  const template = readTemplate("compress-ndc.prompt.txt")
  if (!template) return

  const prompt = template.replaceAll("{{NOW_CONTENT}}", nowContent)
  const todayPath = store.path(`today-${nowDate(getTimezone(config))}.md`)

  try {
    writeText(ndcMarker, String(Math.floor(Date.now() / 1000)))

    const result = await callModel(ctx, prompt)
    if (result.isSkip || !result.text) return

    appendText(todayPath, "\n" + result.text)
    writeText(store.path("now.md"), "")
  } catch (err) {
    logError(ctx, "compress", err)
  }
}

// ── Consolidation ────────────────────────────────────────────────────────────

async function consolidateStaging(ctx) {
  const { store, config } = ctx
  const today = nowDate(getTimezone(config))

  const staging = store.listStaging(today)
  if (Object.keys(staging).length === 0) return

  const template = readTemplate("consolidate-staging.prompt.txt")
  if (!template) return

  let stagingSection = ""
  for (const [filename, content] of Object.entries(staging).sort()) {
    stagingSection += `\n--- ${filename} ---\n${content}\n`
  }

  const prompt = template
    .replaceAll("{{STAGING_FILES}}", stagingSection)
    .replaceAll("{{RECENT}}", store.read("recent.md"))
    .replaceAll("{{ARCHIVE}}", store.read("archive.md"))

  const maxBytes = config.thresholds?.consolidate_max_bytes || 600000
  if (maxBytes > 0 && Buffer.byteLength(prompt, "utf-8") > maxBytes) {
    logSave(ctx, "consolidate-skip (prompt too large)")
    return
  }

  try {
    const result = await callModel(ctx, prompt)
    if (result.isSkip) return

    // Parsing the reply and changing the store are two steps, deliberately. The
    // parse may return a section as null - the model said nothing about it - and
    // only the store decides what that means. It used to mean "".
    const next = parseConsolidation(result.text)
    if (!next) return

    const outcome = store.commitConsolidation({ ...next, staged: Object.keys(staging) })
    if (!outcome.ok) logSave(ctx, `consolidate-${outcome.reason}`)
  } catch (err) {
    logError(ctx, "consolidate", err)
  }
}

// ── Save session ─────────────────────────────────────────────────────────────

async function saveSession(ctx, sessionId) {
  const { store, config, client, $, projectDir } = ctx
  const tz = getTimezone(config)
  const nowPath = store.path("now.md")

  // Cooldown check
  const cooldownMarker = store.path("tmp/last-save-ts")
  if (existsSync(cooldownMarker)) {
    const lastMod = parseInt(readText(cooldownMarker) || "0", 10)
    const elapsed = Math.floor(Date.now() / 1000) - lastMod
    if (elapsed < (config.cooldowns?.save_seconds || 120)) {
      logSave(ctx, `cooldown (${elapsed}s < ${config.cooldowns?.save_seconds || 120}s)`)
      return
    }
  }

  const extracted = await extractSession(client, sessionId)
  if (extracted.error) { logSave(ctx, `extract-error: ${extracted.error}`); return }
  if (extracted.humanCount === 0) { logSave(ctx, "no-human-turns"); return }
  const minMessages = config.thresholds?.min_messages || 3
  if (extracted.humanCount < minMessages) {
    logSave(ctx, `too-few-turns (${extracted.humanCount} < ${minMessages})`)
    return
  }

  const exchanges = truncateToBytes(extracted.exchanges, config.thresholds?.extract_max_bytes || 300000)

  // Get last entry for dedup
  let lastEntry = "(no previous entry)"
  const nowContent = store.read("now.md")
  if (nowContent) {
    const headers = [...nowContent.matchAll(/^## .+$/gm)]
    if (headers.length > 0) {
      lastEntry = nowContent.slice(nowContent.lastIndexOf(headers[headers.length - 1][0]))
    }
  }

  const template = readTemplate("save-session.prompt.txt")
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
  const { rememberDir, config, warnings } = resolveConfig(projectDir)
  const store = createStore(rememberDir)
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
    store, config, client, smallModel: makeSmallModelResolver(client), $, projectDir,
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
  const lastSaveFile = store.path("tmp/last-save.json")
  let lastSave = { session: "", line: 0 }
  try { lastSave = JSON.parse(readText(lastSaveFile)) } catch {}

  store.init()
  selfIgnore(rememberDir, projectDir)

  // A setting that cannot take effect must not do so quietly - that is the same
  // failure this plugin's whole error-logging story exists to prevent.
  for (const warning of warnings) logError(ctx, "config", new Error(warning))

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
      const memoryContent = store.readContext(nowDate(tz))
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
