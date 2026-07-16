#!/usr/bin/env bun
// Catalog CLI — deterministic diff/sync/install/remove/audit/status for the YAML catalog.
// Single file: types → load → plan → apply → render → CLI. Bun.YAML is the only YAML API.
//
// Every tracker row is one flat `Entry` with two path fields:
//   path     source, repo-relative   (dir or file)
//   install  target, ~/.claude-relative (dir or file); this is also the identity.
// Kind is inferred from the install prefix: skills/… vs rules/…
//
//   bun run catalog.ts diff
//   bun run catalog.ts sync [--apply]
//   bun run catalog.ts install <name> [--apply]
//   bun run catalog.ts remove  <name> [--apply]
//   bun run catalog.ts audit
//   bun run catalog.ts status  <name> <installed|not-installed>
//   [--json]  emit the structured action list instead of tables

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { homedir } from "node:os";

// ── Types ───────────────────────────────────────────────────────────────────

export type Status = "installed" | "not-installed";
export type Kind = "skill" | "rule";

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

export type Action =
  | { op: "install"; kind: Kind; identity: string; entry: Entry }
  | { op: "remove"; kind: Kind; identity: string }
  | { op: "keep"; kind: Kind; identity: string }
  | { op: "source-missing"; kind: Kind; identity: string; name: string; path: string; entry: Entry };

export interface DiskListing {
  skills: string[];
  rules: string[];
}

export type SourceExists = (entry: Entry) => boolean;

export interface ApplyRoots {
  dotclaudeRoot: string;
  claudeHome: string;
}

/** Rule ecc subdirs tracked per-file (not whole rulesets). */
export const CONTAINER_DIRS = new Set(["common", "web"]);
/** Never auto-removed. */
export const GUARDED_DIRS = new Set(["common"]);

// ── Load / paths ────────────────────────────────────────────────────────────

const str = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
const asStatus = (v: unknown): Status => (str(v) === "installed" ? "installed" : "not-installed");
const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export const identityOf = (e: Entry): string => e.install;
export const kindOf = (e: Entry): Kind => (e.install.startsWith("skills/") ? "skill" : "rule");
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

function listDirs(path: string): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
}

function listFiles(path: string, exts: string[]): string[] {
  if (!existsSync(path)) return [];
  return readdirSync(path, { withFileTypes: true })
    .filter((e) => e.isFile() && exts.some((x) => e.name.endsWith(x)))
    .map((e) => e.name);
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

export function loadDisk(claudeHome: string): DiskListing {
  const skills = listDirs(join(claudeHome, "skills")).map((d) => `skills/${d}`);
  const rulesRoot = join(claudeHome, "rules");
  const rules: string[] = listFiles(rulesRoot, [".md", ".mdc"]).map((f) => `rules/${f}`);
  const eccRoot = join(rulesRoot, "ecc");
  for (const d of listDirs(eccRoot)) {
    if (CONTAINER_DIRS.has(d)) {
      for (const f of listFiles(join(eccRoot, d), [".md", ".mdc"])) rules.push(`rules/ecc/${d}/${f}`);
    } else {
      rules.push(`rules/ecc/${d}`);
    }
  }
  return { skills, rules };
}

export function makeSourceExists(dotclaudeRoot: string): SourceExists {
  return (entry) => entry.path !== "" && isSafeIdentity(entry.install) && existsSync(sourcePathFor(entry, dotclaudeRoot));
}

/**
 * Skill identities owned by a `customRepos/` package.
 *
 * These are locally authored and often installed ad hoc without a tracker row.
 * `sync` removes anything unlisted, so without this guard an untracked package
 * skill would be silently deleted the next time sync ran.
 */
export function customRepoSkills(dotclaudeRoot: string): Set<string> {
  const owned = new Set<string>();
  const root = join(dotclaudeRoot, "customRepos");
  for (const pkg of listDirs(root)) {
    for (const skill of listDirs(join(root, pkg, "skills"))) owned.add(`skills/${skill}`);
  }
  return owned;
}

// ── Plan ────────────────────────────────────────────────────────────────────

function isGuarded(identity: string, owned: ReadonlySet<string>): boolean {
  for (const d of GUARDED_DIRS) if (identity === `rules/ecc/${d}` || identity.startsWith(`rules/ecc/${d}/`)) return true;
  return owned.has(identity);
}

export function plan(
  entries: Entry[],
  disk: DiskListing,
  sourceExists: SourceExists,
  guarded: ReadonlySet<string> = new Set(),
): Action[] {
  const actions: Action[] = [];
  const desired: Record<Kind, Set<string>> = { skill: new Set(), rule: new Set() };
  const groups = new Map<string, { kind: Kind; identity: string; entries: Entry[] }>();

  for (const entry of entries) {
    if (entry.status !== "installed") continue;
    const kind = kindOf(entry);
    const identity = identityOf(entry);
    desired[kind].add(identity);
    const group = groups.get(identity) ?? { kind, identity, entries: [] };
    group.entries.push(entry);
    groups.set(identity, group);
  }

  const onDisk: Record<Kind, Set<string>> = { skill: new Set(disk.skills), rule: new Set(disk.rules) };

  for (const group of groups.values()) {
    const first = group.entries[0];
    if (first === undefined) continue;
    if (onDisk[group.kind].has(group.identity)) {
      actions.push({ op: "keep", kind: group.kind, identity: group.identity });
      continue;
    }
    const resolvable = group.entries.find(sourceExists);
    if (resolvable) {
      actions.push({ op: "install", kind: group.kind, identity: group.identity, entry: resolvable });
    } else {
      actions.push({
        op: "source-missing",
        kind: group.kind,
        identity: group.identity,
        name: first.name,
        path: first.path,
        entry: first,
      });
    }
  }

  const kinds = ["skill", "rule"] as const satisfies readonly Kind[];
  for (const kind of kinds) {
    for (const identity of onDisk[kind]) {
      if (desired[kind].has(identity)) continue;
      if (isGuarded(identity, guarded)) continue;
      actions.push({ op: "remove", kind, identity });
    }
  }
  return actions;
}

export function forName(entries: Entry[], name: string): Entry[] {
  return entries.filter((e) => e.name === name || e.install === name);
}

// ── Apply ───────────────────────────────────────────────────────────────────

export function applyAction(action: Action, roots: ApplyRoots): { op: Action["op"]; identity: string } | null {
  if (action.op === "install") {
    if (!isSafeIdentity(action.identity)) throw new Error(`unsafe identity: ${action.identity}`);
    const from = sourcePathFor(action.entry, roots.dotclaudeRoot);
    const to = targetPathFor(action.entry, roots.claudeHome);
    mkdirSync(dirname(to), { recursive: true });
    rmSync(to, { recursive: true, force: true });
    cpSync(from, to, { recursive: true });
    return { op: "install", identity: action.identity };
  }
  if (action.op === "remove") {
    if (!isSafeIdentity(action.identity)) throw new Error(`unsafe identity: ${action.identity}`);
    rmSync(join(roots.claudeHome, action.identity), { recursive: true, force: true });
    return { op: "remove", identity: action.identity };
  }
  return null;
}

const unquote = (s: string): string => {
  if (s.length >= 2 && s.startsWith('"') && s.endsWith('"')) {
    try {
      const v: unknown = JSON.parse(s);
      if (typeof v === "string") return v;
    } catch {
      // fall through to the naive strip below
    }
    return s.slice(1, -1);
  }
  return s;
};

/**
 * Flip `status:` on every matching entry, editing only that line so the tracker's
 * block formatting (intro/notes/why block scalars, field order) is left untouched.
 *
 * `name` must be an entry's `name` field, not its `install` identity — callers with
 * user input should resolve via forName() first and pass the matched entry's name.
 */
export function writeStatus(file: string, name: string, newStatus: Status): boolean {
  if (!existsSync(file)) return false;
  const lines = readFileSync(file, "utf8").split("\n");
  const nameRe = /^(\s*)-\s+name:\s*(.*)$/;
  const statusRe = /^(\s*)status:(\s*)/;
  // A `why: |` body can contain arbitrary text, including lines that look like
  // `- name:` or `status:`. Track block scalars and skip their contents.
  const blockRe = /^(\s*)[\w-]+:\s*[|>][-+\d]*\s*$/;
  let blockIndent: number | null = null;
  let inMatch = false;
  let flipped = false;
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line === undefined) continue;

    if (blockIndent !== null) {
      const indent = line.search(/\S/);
      if (line.trim() === "" || indent > blockIndent) continue; // still inside the block
      blockIndent = null; // dedented out of it
    }
    const blockMatch = blockRe.exec(line);
    if (blockMatch) {
      blockIndent = (blockMatch[1] ?? "").length;
      continue;
    }

    const nameMatch = nameRe.exec(line);
    if (nameMatch) {
      inMatch = unquote((nameMatch[2] ?? "").trim()) === name;
      continue;
    }
    if (!inMatch) continue;
    const statusMatch = statusRe.exec(line);
    if (statusMatch) {
      const indent = statusMatch[1] ?? "";
      const gap = statusMatch[2] || " ";
      lines[i] = `${indent}status:${gap}${newStatus}`;
      flipped = true;
      inMatch = false; // one status per entry
    }
  }
  if (!flipped) return false;
  writeFileSync(file, lines.join("\n"));
  return true;
}

/**
 * Flip status across every tracker file holding one of `entries`, keying the edit
 * off each entry's own `name`. Returns the files that did not yield an edit.
 */
export function writeStatusFor(entries: Entry[], newStatus: Status): { written: string[]; failed: string[] } {
  const written: string[] = [];
  const failed: string[] = [];
  for (const entry of entries) {
    if (written.includes(entry.file) || failed.includes(entry.file)) continue;
    if (writeStatus(entry.file, entry.name, newStatus)) written.push(entry.file);
    else failed.push(entry.file);
  }
  return { written, failed };
}

// ── Render ──────────────────────────────────────────────────────────────────

// Keyed by Action["op"], so a new op is a compile error until it's listed here.
const OPS: Record<Action["op"], { label: string; order: number }> = {
  install: { label: "+ install", order: 0 },
  remove: { label: "- remove", order: 1 },
  "source-missing": { label: "! missing", order: 2 },
  keep: { label: "  keep", order: 3 },
};

export function countStatuses(entries: Entry[]): Record<Kind, { installed: number; notInstalled: number }> {
  const by: Record<Kind, Map<string, boolean>> = { skill: new Map(), rule: new Map() };
  for (const e of entries) {
    const key = identityOf(e);
    by[kindOf(e)].set(key, (by[kindOf(e)].get(key) ?? false) || e.status === "installed");
  }
  const tally = (m: Map<string, boolean>) => {
    let installed = 0;
    for (const v of m.values()) if (v) installed++;
    return { installed, notInstalled: m.size - installed };
  };
  return { skill: tally(by.skill), rule: tally(by.rule) };
}

export function renderJson(actions: Action[]): string {
  return JSON.stringify(
    actions.map((a) => {
      const base = { op: a.op, kind: a.kind, identity: a.identity };
      if (a.op === "source-missing") return { ...base, name: a.name, path: a.path };
      return base;
    }),
    null,
    2,
  );
}

function renderKind(actions: Action[], kind: Kind, hideKeep: boolean): string {
  const rows = actions
    .filter((a) => a.kind === kind && (!hideKeep || a.op !== "keep"))
    .sort((a, b) => OPS[a.op].order - OPS[b.op].order || a.identity.localeCompare(b.identity));
  if (rows.length === 0) return `  (no changes)\n`;
  const width = Math.max(...rows.map((a) => a.identity.length), 4);
  return (
    rows
      .map((a) => `  ${OPS[a.op].label}  ${a.identity.padEnd(width)}${a.op === "source-missing" ? `  (source not found: ${a.path})` : ""}`)
      .join("\n") + "\n"
  );
}

export function renderDiff(actions: Action[], hideKeep = true): string {
  return `Skills:\n${renderKind(actions, "skill", hideKeep)}\nRules:\n${renderKind(actions, "rule", hideKeep)}`;
}

export function renderSummary(actions: Action[]): string {
  const c = (op: Action["op"]) => actions.filter((a) => a.op === op).length;
  return `install=${c("install")}  remove=${c("remove")}  keep=${c("keep")}  source-missing=${c("source-missing")}`;
}

// ── CLI ─────────────────────────────────────────────────────────────────────

const USAGE = `catalog <command> [args] [--apply] [--json]
  diff                              show planned skills+rules changes (no writes)
  sync [--apply]                    remove-unlisted + install-all
  install <name> [--apply]          install one tracked item
  remove  <name> [--apply]          remove one item
  audit                             counts + drift (tracked but source missing)
  status  <name> <installed|not-installed>   flip Status in YAML tracker(s)`;

function main(): number {
  const argv = process.argv.slice(2);
  const apply = argv.includes("--apply");
  const json = argv.includes("--json");
  const positional = argv.filter((a) => !a.startsWith("--"));
  const cmd = positional[0];

  const dotclaudeRoot = findDotclaudeRoot(import.meta.dir);
  const claudeHome = findClaudeHome();
  const roots: ApplyRoots = { dotclaudeRoot, claudeHome };
  const entries = loadEntries(dotclaudeRoot);
  const sourceExists = makeSourceExists(dotclaudeRoot);
  const guarded = customRepoSkills(dotclaudeRoot);

  switch (cmd) {
    case "diff":
      return emitPlan(plan(entries, loadDisk(claudeHome), sourceExists, guarded), json, false, roots);

    case "sync":
      return emitPlan(plan(entries, loadDisk(claudeHome), sourceExists, guarded), json, apply, roots);

    case "install":
    case "remove": {
      const name = positional[1];
      if (!name) return fail(`${cmd} needs a <name>`);
      const matches = forName(entries, name);
      if (matches.length === 0) return fail(`unknown item: ${name}`);
      const built = buildSingleAction(cmd, matches, loadDisk(claudeHome), sourceExists, dotclaudeRoot);
      if (typeof built === "string") return fail(built);
      return emitPlan([built], json, apply, roots, { entries: matches, cmd });
    }

    case "audit": {
      const actions = plan(entries, loadDisk(claudeHome), sourceExists, guarded);
      const counts = countStatuses(entries);
      const missing = actions.filter((a) => a.op === "source-missing");
      if (json) {
        console.log(JSON.stringify({ counts, sourceMissing: missing.map((m) => ("name" in m ? m.name : "")) }, null, 2));
        return 0;
      }
      console.log(`Skills:  installed=${counts.skill.installed}  not-installed=${counts.skill.notInstalled}`);
      console.log(`Rules:   installed=${counts.rule.installed}  not-installed=${counts.rule.notInstalled}`);
      console.log(`\nTracked but source missing: ${missing.length}`);
      for (const m of missing) if (m.op === "source-missing") console.log(`  ${m.name} -> ${m.path}`);
      return 0;
    }

    case "status": {
      const name = positional[1];
      const value = positional[2];
      if (!name || (value !== "installed" && value !== "not-installed")) {
        return fail("status <name> <installed|not-installed>");
      }
      const matches = forName(entries, name);
      if (matches.length === 0) return fail(`unknown item: ${name}`);
      const { written, failed } = writeStatusFor(matches, value);
      for (const file of written) console.log(`${name}: status -> ${value} (${file})`);
      for (const file of failed) console.error(`error: no status: line found for ${name} in ${file}`);
      return failed.length === 0 ? 0 : 1;
    }

    default:
      console.log(USAGE);
      return cmd ? 1 : 0;
  }
}

/** Writeback requested after a single-item install/remove is applied. */
interface StatusWriteback {
  entries: Entry[];
  cmd: "install" | "remove";
}

/**
 * Build the one action for `install <name>` / `remove <name>`.
 * Returns an error message instead of an Action when the request can't be served.
 */
export function buildSingleAction(
  cmd: "install" | "remove",
  matches: Entry[],
  disk: { skills: string[]; rules: string[] },
  sourceExists: (e: Entry) => boolean,
  dotclaudeRoot: string,
): Action | string {
  const primary = matches[0];
  if (primary === undefined) return "unknown item";
  const kind = kindOf(primary);
  const identity = identityOf(primary);
  const present = (kind === "rule" ? disk.rules : disk.skills).includes(identity);

  if (cmd === "remove") {
    return present ? { op: "remove", kind, identity } : { op: "keep", kind, identity };
  }
  if (present) return { op: "keep", kind, identity };
  const resolvable = matches.find(sourceExists);
  if (!resolvable) return `source not found: ${sourcePathFor(primary, dotclaudeRoot)}`;
  return { op: "install", kind, identity, entry: resolvable };
}

export function emitPlan(
  actions: Action[],
  json: boolean,
  apply: boolean,
  roots: ApplyRoots,
  writeback?: StatusWriteback,
): number {
  if (json) console.log(renderJson(actions));
  else {
    console.log(renderDiff(actions));
    console.log(renderSummary(actions));
  }
  if (!apply) return 0;

  let changed = 0;
  for (const action of actions) {
    const res = applyAction(action, roots);
    if (res) {
      changed++;
      console.log(`applied: ${res.op} ${res.identity}`);
    }
  }
  if (writeback) {
    const desired: Status = writeback.cmd === "install" ? "installed" : "not-installed";
    const { written, failed } = writeStatusFor(writeback.entries, desired);
    for (const file of written) console.log(`status -> ${desired} (${file})`);
    for (const file of failed) console.error(`error: no status: line found in ${file}`);
  }
  console.log(`\napplied ${changed} change(s).`);
  return 0;
}

function fail(msg: string): number {
  console.error(`error: ${msg}`);
  return 1;
}

if (import.meta.main) process.exit(main());

export { main };
