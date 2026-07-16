#!/usr/bin/env bun
// Catalog CLI — sync ~/.claude against config/skills/*.yaml and config/rules/*.yaml.
//
// For every tracker row:
//   status: installed      → create/overwrite ~/.claude/<install> from <path>
//   status: not-installed  → remove ~/.claude/<install> if it exists
//
//   bun run catalog.ts
//   bun run catalog.ts sync

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { homedir } from "node:os";

// ── Types ───────────────────────────────────────────────────────────────────

export type Status = "installed" | "not-installed";

export interface Entry {
  name: string;
  path: string; // source, repo-relative (dir or file)
  install: string; // target, ~/.claude-relative (dir or file); also the identity
  source: string; // human-facing label, unused by the tool
  status: Status;
  why: string;
  note?: string;
  file: string;
}

export type SyncResult =
  | { op: "install"; identity: string }
  | { op: "remove"; identity: string }
  | { op: "source-missing"; identity: string; path: string }
  | { op: "unsafe"; identity: string };

export interface SyncRoots {
  dotclaudeRoot: string;
  claudeHome: string;
}

// ── Load / paths ────────────────────────────────────────────────────────────

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const asStatus = (v: unknown): Status => (str(v) === "installed" ? "installed" : "not-installed");
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const identityOf = (e: Entry): string => e.install;
export const sourcePathFor = (e: Entry, dotclaudeRoot: string): string => join(dotclaudeRoot, e.path);
export const targetPathFor = (e: Entry, claudeHome: string): string => join(claudeHome, e.install);

export function findDotclaudeRoot(startDir: string): string {
  const env = process.env.DOTCLAUDE_ROOT;
  if (env) return resolve(env.replace(/^~/, homedir()));
  let dir = startDir;
  for (;;) {
    if (existsSync(join(dir, "CONTEXT.md")) && existsSync(join(dir, ".git"))) return dir;
    const parent = dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return resolve(join(homedir(), "gitClones", "dotclaude"));
}

export function findClaudeHome(): string {
  const env = process.env.CLAUDE_HOME;
  return env ? resolve(env.replace(/^~/, homedir())) : join(homedir(), ".claude");
}

export function parseTracker(text: string, file: string): Entry[] {
  const doc = Bun.YAML.parse(text);
  if (!isRecord(doc)) return [];
  const rows = Array.isArray(doc.entries) ? doc.entries : [];
  return rows.filter(isRecord).map((row) => toEntry(row, file));
}

function toEntry(row: Record<string, unknown>, file: string): Entry {
  const name = str(row.name);
  if (!name) throw new Error(`${file}: an entry is missing 'name'`);
  const install = str(row.install);
  if (!install) throw new Error(`${file}: entry '${name}' is missing 'install'`);
  const entry: Entry = {
    name,
    path: str(row.path),
    install,
    source: str(row.source),
    status: asStatus(row.status),
    why: str(row.why),
    file,
  };
  const note = str(row.note);
  if (note) entry.note = note;
  return entry;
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

// ── Sync ────────────────────────────────────────────────────────────────────

/** Apply one tracker row: install (overwrite) or remove-if-present. */
export function syncEntry(entry: Entry, roots: SyncRoots): SyncResult | null {
  const identity = identityOf(entry);
  if (!isSafeIdentity(identity)) return { op: "unsafe", identity };

  const target = targetPathFor(entry, roots.claudeHome);

  if (entry.status === "installed") {
    if (entry.path === "" || !existsSync(sourcePathFor(entry, roots.dotclaudeRoot))) {
      return { op: "source-missing", identity, path: entry.path };
    }
    const from = sourcePathFor(entry, roots.dotclaudeRoot);
    mkdirSync(dirname(target), { recursive: true });
    rmSync(target, { recursive: true, force: true });
    cpSync(from, target, { recursive: true });
    return { op: "install", identity };
  }

  // not-installed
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
  const lines: string[] = [];
  let installed = 0;
  let removed = 0;
  let missing = 0;
  let unsafe = 0;
  for (const r of results) {
    switch (r.op) {
      case "install":
        lines.push(`+ ${r.identity}`);
        installed++;
        break;
      case "remove":
        lines.push(`- ${r.identity}`);
        removed++;
        break;
      case "source-missing":
        lines.push(`! ${r.identity} (source missing: ${r.path})`);
        missing++;
        break;
      case "unsafe":
        lines.push(`! ${r.identity} (unsafe identity)`);
        unsafe++;
        break;
      default: {
        const _exhaustive: never = r;
        throw new Error(`unhandled op: ${JSON.stringify(_exhaustive)}`);
      }
    }
  }
  lines.push(`installed=${installed}  removed=${removed}  missing=${missing}${unsafe ? `  unsafe=${unsafe}` : ""}`);
  return lines.join("\n");
}

// ── CLI ─────────────────────────────────────────────────────────────────────

const USAGE = `catalog [sync]
  Sync all YAML tracker rows into ~/.claude (always applies).
  installed     → create/overwrite target from source
  not-installed → remove target if present`;

function main(): number {
  const argv = process.argv.slice(2);
  const positional = argv.filter((a) => !a.startsWith("--"));
  const cmd = positional[0];

  if (cmd !== undefined && cmd !== "sync") {
    console.log(USAGE);
    return 1;
  }

  const roots: SyncRoots = {
    dotclaudeRoot: findDotclaudeRoot(import.meta.dir),
    claudeHome: findClaudeHome(),
  };
  const entries = loadEntries(roots.dotclaudeRoot);
  const results = syncAll(entries, roots);
  console.log(renderResults(results));

  const failed = results.some((r) => r.op === "source-missing" || r.op === "unsafe");
  return failed ? 1 : 0;
}

if (import.meta.main) process.exit(main());

export { main };
