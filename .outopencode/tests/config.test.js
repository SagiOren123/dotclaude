// Tests for plugins/remember/config.js — bun test
//
// Precedence had no test before this, because it was only observable through the
// plugin's shell.env hook. It was also expressed twice — as a conditional in
// resolveRememberDir and as array order in loadConfig — with nothing keeping the
// two in agreement. `sources` is injectable so these run without touching $HOME.

import { test, expect } from "bun:test"
import { join } from "path"
import { homedir } from "os"

import { resolveConfig, storeDirFor, deepMerge, DEFAULTS } from "../plugins/remember/config.js"

const PROJECT = "/tmp/cfg-project"

// ── Precedence ───────────────────────────────────────────────────────────────

test("defaults apply when nothing is configured", () => {
  const { config } = resolveConfig(PROJECT, {})

  expect(config.cooldowns.save_seconds).toBe(DEFAULTS.cooldowns.save_seconds)
  expect(config.thresholds.min_messages).toBe(3)
})

test("later sources win: defaults < bundled < user < project", () => {
  const { config } = resolveConfig(PROJECT, {
    bundled: { cooldowns: { save_seconds: 1 }, time_format: "24h", debug: false },
    user: { cooldowns: { save_seconds: 2 }, time_format: "12h" },
    project: { cooldowns: { save_seconds: 3 } },
  })

  expect(config.cooldowns.save_seconds).toBe(3)
  // Deep, not shallow: the sibling key survives a partial override.
  expect(config.cooldowns.ndc_seconds).toBe(DEFAULTS.cooldowns.ndc_seconds)
  expect(config.time_format).toBe("12h")
  expect(config.debug).toBe(false)
})

test("prose keys in config.example.json are documentation, not settings", () => {
  const { config } = resolveConfig(PROJECT, {
    bundled: { _data_dir: "a long explanation", data_dir: ".opencode-memory" },
  })

  expect(config._data_dir).toBeUndefined()
})

// ── data_dir ─────────────────────────────────────────────────────────────────

test("data_dir resolves relative to the project", () => {
  const { rememberDir } = resolveConfig(PROJECT, { bundled: { data_dir: ".opencode-memory" } })

  expect(rememberDir).toBe(join(PROJECT, ".opencode-memory"))
})

test("a user data_dir beats the bundled one", () => {
  const { rememberDir } = resolveConfig(PROJECT, {
    bundled: { data_dir: ".opencode-memory" },
    user: { data_dir: ".elsewhere" },
  })

  expect(rememberDir).toBe(join(PROJECT, ".elsewhere"))
})

// The verified defect. A data_dir in the per-project config.json cannot take
// effect — that file lives *inside* the store directory, so the directory must
// be resolved before the file can be read. Confirmed at the CLI before the fix:
// REMEMBER_DIR stayed at .opencode-memory, the requested directory was never
// created, and nothing was logged. The constraint stays; the silence does not.
test("a project data_dir cannot apply, and says so instead of doing nothing", () => {
  const { rememberDir, warnings } = resolveConfig(PROJECT, {
    bundled: { data_dir: ".opencode-memory" },
    project: { data_dir: ".my-custom-memory" },
  })

  expect(rememberDir).toBe(join(PROJECT, ".opencode-memory"))
  expect(warnings).toHaveLength(1)
  expect(warnings[0]).toContain("data_dir")
  expect(warnings[0]).toContain("ignored")
})

test("a project config that sets no data_dir warns about nothing", () => {
  const { warnings } = resolveConfig(PROJECT, { project: { debug: true } })

  expect(warnings).toEqual([])
})

// ── storeDirFor ──────────────────────────────────────────────────────────────

test("an absolute data_dir is used as-is", () => {
  expect(storeDirFor(PROJECT, "/var/memory")).toBe("/var/memory")
})

test("~ expands and {slug} becomes the project path", () => {
  expect(storeDirFor("/home/x/repo", "~/mem/{slug}")).toBe(join(homedir(), "mem", "-home-x-repo"))
})

// ── deepMerge ────────────────────────────────────────────────────────────────

test("deepMerge does not mutate its inputs", () => {
  const target = { a: { b: 1 } }
  const source = { a: { c: 2 } }

  const merged = deepMerge(target, source)

  expect(merged.a).toEqual({ b: 1, c: 2 })
  expect(target).toEqual({ a: { b: 1 } })
})

test("arrays replace rather than merge", () => {
  expect(deepMerge({ xs: [1, 2, 3] }, { xs: [9] }).xs).toEqual([9])
})
