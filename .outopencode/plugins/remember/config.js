// Config resolution for opencode-remember.
//
// Resolving the store directory and merging the config are one job, not two:
// the per-project config lives *inside* the store directory, so the directory
// must be resolved before that file can be read. Splitting the two meant reading
// remember.json and config.example.json twice and expressing precedence twice -
// once as a conditional, once as array order - with nothing keeping the two
// rules in agreement. resolveConfig() reads each source once and returns both
// results together.

import { readFileSync, existsSync } from "fs"
import { join, dirname } from "path"
import { fileURLToPath } from "url"
import { homedir } from "os"

// fileURLToPath, not url.pathname: on Windows the latter yields "/C:/..." with a
// leading slash, and every file read below would silently come back empty.
const PLUGIN_DIR = dirname(fileURLToPath(import.meta.url))

// Memory lands in <project>/<DEFAULT_DATA_DIR>/. It must not be named after the
// config package (".outopencode"): in the repo that *ships* that package, the two
// are the same directory, and memory files would be written straight into the
// source tree alongside agents/ and plugins/.
export const DEFAULT_DATA_DIR = ".opencode-memory"

// Where a user-global override lives. Under the opencode config dir, not a
// bespoke ~/.outopencode/ that nothing else would ever create.
export const USER_CONFIG = join(homedir(), ".config", "opencode", "remember.json")
const BUNDLED_CONFIG = join(PLUGIN_DIR, "config.example.json")

export const DEFAULTS = {
  cooldowns: { save_seconds: 120, ndc_seconds: 3600 },
  thresholds: { min_messages: 3, extract_max_bytes: 300000, consolidate_max_bytes: 600000 },
  features: { ndc_compression: true },
  timezone: "",
  time_format: "24h",
  debug: false,
}

export function deepMerge(target, source) {
  const result = { ...target }
  for (const key of Object.keys(source)) {
    // "_foo" keys are prose documentation in config.example.json, not settings.
    if (key.startsWith("_")) continue
    if (source[key] && typeof source[key] === "object" && !Array.isArray(source[key])) {
      result[key] = deepMerge(result[key] || {}, source[key])
    } else {
      result[key] = source[key]
    }
  }
  return result
}

function readJson(path) {
  if (!existsSync(path)) return null
  try {
    return JSON.parse(readFileSync(path, "utf-8"))
  } catch {
    return null
  }
}

/** An absolute or ~-prefixed data_dir is external; a relative one hangs off the project. */
export function storeDirFor(projectDir, dataDir) {
  if (dataDir.startsWith("/") || dataDir.startsWith("~")) {
    const slug = projectDir.replace(/[^a-zA-Z0-9]/g, "-")
    return dataDir.replace(/^~/, homedir()).replaceAll("{slug}", slug)
  }
  return join(projectDir, dataDir)
}

/**
 * Resolve the store directory and the merged config in one pass.
 *
 * Precedence is stated once, here: defaults < bundled < user < project.
 *
 * `data_dir` is the exception, and it is a real constraint rather than an
 * oversight: it can only come from the sources readable *before* the store
 * directory is known, so the project file cannot set it. Rather than let that
 * silently do nothing, a data_dir there is reported in `warnings`.
 *
 * `sources` is injectable so precedence can be tested without touching $HOME.
 */
export function resolveConfig(projectDir, sources) {
  const bundled = sources?.bundled ?? readJson(BUNDLED_CONFIG)
  const user = sources?.user ?? readJson(USER_CONFIG)

  // Phase 1 — everything that can carry data_dir.
  const base = [bundled, user].filter(Boolean).reduce(deepMerge, DEFAULTS)
  const rememberDir = storeDirFor(projectDir, base.data_dir || DEFAULT_DATA_DIR)

  // Phase 2 — the project file, which only exists once we know where to look.
  const projectPath = join(rememberDir, "config.json")
  const project = sources?.project ?? readJson(projectPath)
  const config = project ? deepMerge(base, project) : base

  const warnings = []
  if (project?.data_dir) {
    warnings.push(
      `data_dir in ${projectPath} is ignored: the store directory must be resolved ` +
        `before that file can be read. Set data_dir in ${USER_CONFIG} instead.`,
    )
  }

  return { rememberDir, config, warnings }
}
