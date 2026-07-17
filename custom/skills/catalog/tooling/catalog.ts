#!/usr/bin/env bun
// Catalog CLI — sync ~/.claude with config/skills/*.yaml and config/rules/*.yaml.
//
// For every tracker row:
//   installed: true  → create/overwrite ~/.claude/<path> from <source>
//   installed: false → remove ~/.claude/<path> if it exists
//
//   bun run catalog.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { homedir } from "node:os";

export interface Entry {
  name: string;
  installed: boolean;
  source: string;
  path: string;
}

export type SyncResult =
  | { op: "install"; identity: string; }
  | { op: "remove"; identity: string; }
  | { op: "source-missing"; identity: string; source: string; }
  | { op: "unsafe"; identity: string; field: "path" | "source"; }
  | { op: "tracker-error"; identity: string; detail: string; };

/** Rows that loaded, plus the tracker files that failed to load at all. */
export interface Catalog {
  entries: Entry[];
  errors: SyncResult[];
}

export interface SyncRoots {
  dotclaudeRoot: string;
  claudeHome: string;
}

const trimmedString = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const asInstalled = (v: unknown): boolean => v === true;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function sourcePathFor(e: Entry, root: string): string {
  return join(root, e.source);
}

export function targetPathFor(e: Entry, home: string): string {
  return join(home, e.path);
}

/** Throws on a malformed tracker; the caller attaches the file name. */
export function parseTracker(text: string): Entry[] {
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
    };
  });
}

export function isSafeIdentity(identity: string): boolean {
  if (!identity || identity.includes("\\") || identity.includes("..")) return false;
  return identity.split("/").every((seg) => seg.length > 0 && seg !== "." && seg !== "..");
}

/**
 * One unreadable tracker must not take the whole catalog down with it, so a
 * failed file is reported as a row and the remaining files still sync.
 */
function loadDir(dir: string, label: string): Catalog {
  if (!existsSync(dir)) return { entries: [], errors: [] };
  const entries: Entry[] = [];
  const errors: SyncResult[] = [];
  for (const name of readdirSync(dir).sort()) {
    if (!name.endsWith(".yaml")) continue;
    try {
      entries.push(...parseTracker(readFileSync(join(dir, name), "utf8")));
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
    loadDir(join(dotclaudeRoot, "config", "skills"), "config/skills"),
    loadDir(join(dotclaudeRoot, "config", "rules"), "config/rules"),
  ];
  return {
    entries: dirs.flatMap((d) => d.entries),
    errors: dirs.flatMap((d) => d.errors),
  };
}

export function syncEntry(entry: Entry, roots: SyncRoots): SyncResult | null {
  const identity = entry.path;
  // Both sides are guarded: `path` decides what gets written to or deleted from
  // ~/.claude, `source` decides what gets read out of the repo.
  if (!isSafeIdentity(identity)) return { op: "unsafe", identity, field: "path" };
  if (!isSafeIdentity(entry.source)) return { op: "unsafe", identity, field: "source" };

  const target = targetPathFor(entry, roots.claudeHome);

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
    errors ? `  tracker-errors=${errors}` : "",
  ].join("");
  lines.push(`installed=${installed}  removed=${removed}  missing=${missing}${extra}`);
  return lines.join("\n");
}

const FAILED_OPS: ReadonlySet<SyncResult["op"]> = new Set(["source-missing", "unsafe", "tracker-error"]);

if (import.meta.main) {
  const roots: SyncRoots = {
    dotclaudeRoot: process.env.DOTCLAUDE_ROOT ?? join(homedir(), "gitClones", "dotclaude"),
    claudeHome: process.env.CLAUDE_HOME ?? join(homedir(), ".claude"),
  };
  const catalog = loadCatalog(roots.dotclaudeRoot);
  const results = [...catalog.errors, ...syncAll(catalog.entries, roots)];
  console.log(renderResults(results));
  process.exit(results.some((r) => FAILED_OPS.has(r.op)) ? 1 : 0);
}
