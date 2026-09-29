#!/usr/bin/env bun
// Catalog CLI — apply YAML trackers to ~/.claude and ~/.cursor.
//
// Copy rows (skills/rules/agents/hooks), once per home in the row's `homes`:
//   installed: true  → create/overwrite <home>/<path> from <source>
//   installed: false → remove <home>/<path> if it exists
// Claude plugins.yaml → settings.json enabledPlugins. Cursor plugins.yaml → report only.
//
//   bun run catalog.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";

import {
  applyEnabledPlugins,
  auditCursorPlugins,
  loadPluginsFile,
  type PluginRow,
} from "./plugins-yaml.ts";
import { asInstalled, isRecord, trimmedString } from "./yaml.ts";

export type Home = "claude" | "cursor";
export const HOMES: readonly Home[] = ["claude", "cursor"];

export interface Entry {
  name: string;
  installed: boolean;
  source: string;
  path: string;
  homes: Home[];
}

export type SyncResult =
  | { op: "install"; identity: string; }
  | { op: "remove"; identity: string; }
  | { op: "source-missing"; identity: string; source: string; }
  | { op: "unsafe"; identity: string; field: "path" | "source"; }
  | { op: "duplicate"; identity: string; names: string[]; }
  | { op: "stray"; identity: string; }
  | { op: "tracker-error"; identity: string; detail: string; };

export interface Catalog {
  entries: Entry[];
  errors: SyncResult[];
}

export interface SyncRoots {
  dotclaudeRoot: string;
  home: string;
}

export interface CatalogRoots {
  dotclaudeRoot: string;
  claudeHome: string;
  cursorHome: string;
}

export const CHECKOUT_ROOT = resolve(import.meta.dir, "..", "..", "..", "..");

export function resolveRoots(env: NodeJS.ProcessEnv = process.env): CatalogRoots {
  return {
    dotclaudeRoot: resolve(env.DOTCLAUDE_ROOT ?? CHECKOUT_ROOT),
    claudeHome: resolve(env.CLAUDE_HOME ?? join(homedir(), ".claude")),
    cursorHome: resolve(env.CURSOR_HOME ?? join(homedir(), ".cursor")),
  };
}

export function sourcePathFor(e: Entry, root: string): string {
  return resolve(root, e.source);
}

export function targetPathFor(e: Entry, home: string): string {
  return resolve(home, e.path);
}

const isHome = (v: unknown): v is Home => typeof v === "string" && (HOMES as readonly string[]).includes(v);

function parseHomes(v: unknown, name: string, defaultHome: Home): Home[] {
  if (v === undefined) return [defaultHome];
  if (!Array.isArray(v) || v.length === 0 || !v.every(isHome)) {
    throw new Error(`entry '${name}' has invalid 'homes' (expected a non-empty list of ${HOMES.join("/")})`);
  }
  return [...new Set(v)];
}

export function parseTracker(text: string, defaultHome: Home = "claude"): Entry[] {
  const doc = Bun.YAML.parse(text);
  if (!isRecord(doc)) return [];
  const rows = Array.isArray(doc.entries) ? doc.entries : [];
  return rows.filter(isRecord).map((row) => {
    const name = trimmedString(row.name);
    if (!name) throw new Error("entry missing 'name'");
    const source = trimmedString(row.source);
    if (!source) throw new Error(`entry '${name}' missing 'source'`);
    const path = trimmedString(row.path);
    if (!path) throw new Error(`entry '${name}' missing 'path'`);
    return {
      name,
      installed: asInstalled(row.installed),
      source,
      path,
      homes: parseHomes(row.homes, name, defaultHome),
    };
  });
}

export function isSafeIdentity(identity: string): boolean {
  if (!identity || identity.includes("\\") || identity.includes("..")) return false;
  return identity.split("/").every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

function loadDir(dir: string, label: string, defaultHome: Home, skipFile?: string): Catalog {
  if (!existsSync(dir)) return { entries: [], errors: [] };
  const entries: Entry[] = [];
  const errors: SyncResult[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".yaml") || name === skipFile) continue;
    try {
      entries.push(...parseTracker(readFileSync(join(dir, name), "utf8"), defaultHome));
    } catch (err) {
      errors.push({
        op: "tracker-error",
        identity: `${label}/${name}`,
        detail: err instanceof Error ? err.message : String(err),
      });
    }
  }
  return { entries, errors };
}

export function loadCatalog(dotclaudeRoot: string): Catalog {
  const dirs = [
    loadDir(join(dotclaudeRoot, "config", "skills"), "config/skills", "claude"),
    loadDir(join(dotclaudeRoot, "config", "rules"), "config/rules", "claude"),
  ];
  return {
    entries: dirs.flatMap((d) => d.entries),
    errors: dirs.flatMap((d) => d.errors),
  };
}

export function loadCursorCatalog(dotclaudeRoot: string): Catalog {
  return loadDir(join(dotclaudeRoot, "config", "cursor"), "config/cursor", "cursor", "plugins.yaml");
}

const identityIn = (home: Home, path: string): string => (home === "claude" ? path : `${home}:${path}`);

const ACCEPTED_PATHS: Record<Home, (path: string) => boolean> = {
  claude: (p) => ["skills/", "rules/", "agents/"].some((prefix) => p.startsWith(prefix)),
  cursor: (p) => p.startsWith("agents/") || p === "hooks.json",
};

export function lint(entries: Entry[], dotclaudeRoot: string): SyncResult[] {
  const results: SyncResult[] = [];
  for (const home of HOMES) {
    const claims = new Map<string, string[]>();
    for (const e of entries.filter((e) => e.homes.includes(home))) {
      const identity = identityIn(home, e.path);
      claims.set(identity, [...(claims.get(identity) ?? []), e.name]);
      if (!ACCEPTED_PATHS[home](e.path)) results.push({ op: "stray", identity });
      if (isSafeIdentity(e.source) && !existsSync(sourcePathFor(e, dotclaudeRoot))) {
        results.push({ op: "source-missing", identity, source: e.source });
      }
    }
    for (const [identity, names] of claims) {
      if (names.length > 1) results.push({ op: "duplicate", identity, names });
    }
  }
  return results;
}

export function syncEntry(entry: Entry, roots: SyncRoots): SyncResult | null {
  const identity = entry.path;
  if (!isSafeIdentity(identity)) return { op: "unsafe", identity, field: "path" };
  if (!isSafeIdentity(entry.source)) return { op: "unsafe", identity, field: "source" };

  const target = targetPathFor(entry, roots.home);

  if (entry.installed) {
    const from = sourcePathFor(entry, roots.dotclaudeRoot);
    if (!existsSync(from)) {
      return { op: "source-missing", identity, source: entry.source };
    }
    mkdirSync(dirname(target), { recursive: true });
    rmSync(target, { recursive: true, force: true });
    cpSync(from, target, { recursive: true });
    return { op: "install", identity };
  }

  if (!existsSync(target)) return null;
  rmSync(target, { recursive: true, force: true });
  return { op: "remove", identity };
}

export function syncAll(entries: Entry[], roots: SyncRoots): SyncResult[] {
  const results: SyncResult[] = [];
  for (const entry of entries) {
    const result = syncEntry(entry, roots);
    if (result) results.push(result);
  }
  return results;
}

export function renderResults(results: SyncResult[]): string {
  let installed = 0;
  let removed = 0;
  let missing = 0;
  let unsafe = 0;
  let lint = 0;
  let errors = 0;
  const lines: string[] = [];
  for (const r of results) {
    switch (r.op) {
      case "install":
        installed++;
        lines.push(`+ ${r.identity}`);
        break;
      case "remove":
        removed++;
        lines.push(`- ${r.identity}`);
        break;
      case "source-missing":
        missing++;
        lines.push(`! ${r.identity} (source missing: ${r.source})`);
        break;
      case "unsafe":
        unsafe++;
        lines.push(`! ${r.identity} (unsafe ${r.field})`);
        break;
      case "duplicate":
        lint++;
        lines.push(`! ${r.identity} (claimed by ${r.names.join(", ")})`);
        break;
      case "stray":
        lint++;
        lines.push(`! ${r.identity} (path not accepted by this home)`);
        break;
      case "tracker-error":
        errors++;
        lines.push(`! ${r.identity} (unreadable: ${r.detail})`);
        break;
      default: {
        const _exhaustive: never = r;
        throw new Error(`unknown op: ${JSON.stringify(_exhaustive)}`);
      }
    }
  }
  const extra = [
    unsafe ? `  unsafe=${unsafe}` : "",
    lint ? `  lint=${lint}` : "",
    errors ? `  tracker-errors=${errors}` : "",
  ].join("");
  lines.push(`installed=${installed}  removed=${removed}  missing=${missing}${extra}`);
  return lines.join("\n");
}

const FAILED_OPS: ReadonlySet<SyncResult["op"]> = new Set([
  "source-missing",
  "unsafe",
  "duplicate",
  "stray",
  "tracker-error",
]);

const homeRoot = (home: Home, roots: CatalogRoots): string =>
  home === "claude" ? roots.claudeHome : roots.cursorHome;

export function syncHome(
  entries: Entry[],
  home: Home,
  roots: CatalogRoots,
  skip: ReadonlySet<string> = new Set(),
): SyncResult[] {
  const rows = entries.filter((e) => e.homes.includes(home) && !skip.has(identityIn(home, e.path)));
  const results = syncAll(rows, { dotclaudeRoot: roots.dotclaudeRoot, home: homeRoot(home, roots) });
  return results.map((r) => ({ ...r, identity: identityIn(home, r.identity) }));
}

function loadPluginRows(
  file: string,
  identity: string,
  results: SyncResult[],
): PluginRow[] {
  const loaded = loadPluginsFile(file);
  if (loaded.error) {
    results.push({ op: "tracker-error", identity, detail: loaded.error });
    return [];
  }
  return loaded.rows;
}

export function applyAll(roots: CatalogRoots): { body: string; failed: boolean } {
  const skillsDir = join(roots.dotclaudeRoot, "config", "skills");
  const rulesDir = join(roots.dotclaudeRoot, "config", "rules");
  if (!existsSync(skillsDir) && !existsSync(rulesDir)) {
    const results: SyncResult[] = [
      {
        op: "tracker-error",
        identity: roots.dotclaudeRoot,
        detail: "no config/skills or config/rules — set DOTCLAUDE_ROOT or run this script by its path",
      },
    ];
    return { body: renderResults(results), failed: true };
  }

  const claude = loadCatalog(roots.dotclaudeRoot);
  const cursor = loadCursorCatalog(roots.dotclaudeRoot);
  const entries = [...claude.entries, ...cursor.entries];
  const problems = lint(entries, roots.dotclaudeRoot);
  const flagged = new Set(problems.map((r) => r.identity));
  const results: SyncResult[] = [...claude.errors, ...cursor.errors, ...problems];
  for (const home of HOMES) {
    results.push(...syncHome(entries, home, roots, flagged));
  }
  const extraLines: string[] = [];

  const claudePlugins = loadPluginRows(
    join(roots.dotclaudeRoot, "config", "claude", "plugins.yaml"),
    "config/claude/plugins.yaml",
    results,
  );
  if (claudePlugins.length > 0) {
    const applied = applyEnabledPlugins(join(roots.claudeHome, "settings.json"), claudePlugins);
    if (!applied.ok) {
      results.push({ op: "tracker-error", identity: "settings.json", detail: applied.detail });
    } else {
      extraLines.push(applied.line);
    }
  }

  const cursorPlugins = loadPluginRows(
    join(roots.dotclaudeRoot, "config", "cursor", "plugins.yaml"),
    "config/cursor/plugins.yaml",
    results,
  );
  if (cursorPlugins.length > 0) {
    extraLines.push("cursor plugins (report only — toggle in Cursor UI):");
    extraLines.push(...auditCursorPlugins(roots.cursorHome, cursorPlugins));
  }

  return {
    body: [renderResults(results), ...extraLines.filter((l) => l.length > 0)].join("\n"),
    failed: results.some((r) => FAILED_OPS.has(r.op)),
  };
}

if (import.meta.main) {
  const { body, failed } = applyAll(resolveRoots());
  console.log(body);
  process.exit(failed ? 1 : 0);
}

