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
  | { op: "unsafe"; identity: string; };

export interface SyncRoots {
  dotclaudeRoot: string;
  claudeHome: string;
}

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const asInstalled = (v: unknown): boolean => v === true;
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function sourcePathFor(e: Entry, root: string): string {
  return join(root, e.source);
}

export function targetPathFor(e: Entry, home: string): string {
  return join(home, e.path);
}

export function parseTracker(text: string, file: string): Entry[] {
  const doc = Bun.YAML.parse(text);
  if (!isRecord(doc)) return [];
  const rows = Array.isArray(doc.entries) ? doc.entries : [];
  return rows.filter(isRecord).map((row) => {
    const name = str(row.name);
    if (!name) throw new Error(`${file}: entry missing 'name'`);
    const source = str(row.source);
    if (!source) throw new Error(`${file}: entry '${name}' missing 'source'`);
    const path = str(row.path);
    if (!path) throw new Error(`${file}: entry '${name}' missing 'path'`);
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

function loadDir(dir: string): Entry[] {
  if (!existsSync(dir)) return [];
  const entries: Entry[] = [];
  for (const name of readdirSync(dir)) {
    if (!name.endsWith(".yaml")) continue;
    const file = join(dir, name);
    entries.push(...parseTracker(readFileSync(file, "utf8"), file));
  }
  return entries;
}

export function loadEntries(dotclaudeRoot: string): Entry[] {
  return [
    ...loadDir(join(dotclaudeRoot, "config", "skills")),
    ...loadDir(join(dotclaudeRoot, "config", "rules")),
  ];
}

export function syncEntry(entry: Entry, roots: SyncRoots): SyncResult | null {
  const identity = entry.path;
  if (!isSafeIdentity(identity)) return { op: "unsafe", identity };

  const target = targetPathFor(entry, roots.claudeHome);

  if (entry.installed) {
    const from = sourcePathFor(entry, roots.dotclaudeRoot);
    if (!entry.source || !existsSync(from)) {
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
        lines.push(`! ${r.identity} (unsafe identity)`);
        break;
      default: {
        const _exhaustive: never = r;
        throw new Error(`unknown op: ${JSON.stringify(_exhaustive)}`);
      }
    }
  }
  lines.push(
    `installed=${installed}  removed=${removed}  missing=${missing}${unsafe ? `  unsafe=${unsafe}` : ""}`,
  );
  return lines.join("\n");
}

if (import.meta.main) {
  const roots = {
    dotclaudeRoot: process.env.DOTCLAUDE_ROOT ?? join(homedir(), "gitClones", "dotclaude"),
    claudeHome: process.env.CLAUDE_HOME ?? join(homedir(), ".claude"),
  } as const satisfies SyncRoots;
  const results = syncAll(loadEntries(roots.dotclaudeRoot), roots);
  console.log(renderResults(results));
  process.exit(results.some((r) => r.op === "source-missing" || r.op === "unsafe") ? 1 : 0);
}
