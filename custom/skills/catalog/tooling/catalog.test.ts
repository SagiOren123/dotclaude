// Fixture-driven unit tests for the sync-only catalog tool.
// Run with: bun test

import { describe, expect, expectTypeOf, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { tmpdir } from "node:os";

import {
  applyAll,
  CHECKOUT_ROOT,
  isSafeIdentity,
  lint,
  loadCatalog,
  loadCursorCatalog,
  parseTracker,
  renderResults,
  resolveRoots,
  sourcePathFor,
  syncAll,
  syncEntry,
  syncHome,
  targetPathFor,
  type Entry,
  type SyncResult,
} from "./catalog.ts";
import { applyEnabledPlugins, auditCursorPlugins } from "./plugins-yaml.ts";

const FIX = join(import.meta.dir, "fixtures", "config");
const read = (p: string) => readFileSync(join(FIX, p), "utf8");

function at<T>(arr: readonly T[], i: number): T {
  const v = arr[i];
  if (v === undefined) throw new Error(`expected element ${i}, got ${arr.length} items`);
  return v;
}

function tempRoots(): { dotclaudeRoot: string; home: string } {
  const dir = mkdtempSync(join(tmpdir(), "catalog-test-"));
  return { dotclaudeRoot: join(dir, "dotclaude"), home: join(dir, "claude") };
}

describe("parseTracker", () => {
  test("skills: names, installed flags, path identities", () => {
    const rows = parseTracker(read("skills/uniform.yaml"));
    expect(rows.map((r) => r.name)).toEqual(["alpha", "beta", "gamma"]);
    expect(rows.map((r) => r.path)).toEqual(["skills/alpha", "skills/beta", "skills/gamma"]);
    expect(rows.map((r) => r.installed)).toEqual([true, false, true]);
  });

  test("rules: ecc-dir / ecc-file / root-file identities", () => {
    const langs = parseTracker(read("rules/languages.yaml"));
    expect(at(langs, 0).path).toBe("rules/ecc/typescript");
    expect(at(langs, 1).path).toBe("rules/ecc/golang");

    const univ = parseTracker(read("rules/universal.yaml"));
    expect(at(univ, 0).path).toBe("rules/ecc/common/coding-style.md");
    expect(at(univ, 1).path).toBe("rules/karpathy-guidelines.md");
  });

  test("rejects an entry with no path", () => {
    expect(() =>
      parseTracker(
        `entries:\n  - name: bad\n    source: "x"\n    installed: true\n`,
      ),
    ).toThrow(/missing 'path'/);
  });

  test("rejects an entry with no source", () => {
    expect(() =>
      parseTracker(
        `entries:\n  - name: bad\n    path: skills/bad\n    installed: true\n`,
      ),
    ).toThrow(/missing 'source'/);
  });

  test("missing installed defaults to false", () => {
    const rows = parseTracker(
      `entries:\n  - name: x\n    source: p\n    path: skills/x\n    description: w\n`,
    );
    expect(at(rows, 0).installed).toBe(false);
  });

  test("only literal true counts as installed", () => {
    const rows = parseTracker(
      `entries:\n  - name: a\n    source: p\n    path: skills/a\n    installed: "true"\n    description: w\n`,
    );
    expect(at(rows, 0).installed).toBe(false);
  });
});

describe("paths", () => {
  test("source path joins root + source", () => {
    const rows = parseTracker(read("skills/uniform.yaml"));
    expect(sourcePathFor(at(rows, 2), "/root")).toBe("/root/custom/skills/gamma");
    expect(sourcePathFor(at(rows, 0), "/root")).toBe("/root/repos/x/skills/alpha");
    expect(targetPathFor(at(rows, 0), "/home")).toBe("/home/skills/alpha");
  });

  test("rule targets land under rules/", () => {
    const langs = parseTracker(read("rules/languages.yaml"));
    expect(targetPathFor(at(langs, 0), "/home")).toBe("/home/rules/ecc/typescript");
    const univ = parseTracker(read("rules/universal.yaml"));
    expect(targetPathFor(at(univ, 0), "/home")).toBe("/home/rules/ecc/common/coding-style.md");
    expect(targetPathFor(at(univ, 1), "/home")).toBe("/home/rules/karpathy-guidelines.md");
  });
});

describe("homes", () => {
  const row = (extra = "") =>
    `entries:\n  - name: a\n    source: custom/agents/a.md\n    path: agents/a.md\n    installed: true\n${extra}`;

  test("defaults to the tracker's home", () => {
    expect(at(parseTracker(row()), 0).homes).toEqual(["claude"]);
    expect(at(parseTracker(row(), "cursor"), 0).homes).toEqual(["cursor"]);
  });

  test("a row can name both homes once", () => {
    expect(at(parseTracker(row("    homes: [cursor, claude, claude]\n")), 0).homes).toEqual(["cursor", "claude"]);
  });

  test("an unknown or empty homes list is a tracker error", () => {
    expect(() => parseTracker(row("    homes: [vscode]\n"))).toThrow("invalid 'homes'");
    expect(() => parseTracker(row("    homes: []\n"))).toThrow("invalid 'homes'");
  });
});

describe("isSafeIdentity", () => {
  test("accepts normal skill/rule paths", () => {
    expect(isSafeIdentity("skills/alpha")).toBe(true);
    expect(isSafeIdentity("rules/ecc/common/coding-style.md")).toBe(true);
  });

  test("rejects traversal and empty segments", () => {
    expect(isSafeIdentity("../skills/evil")).toBe(false);
    expect(isSafeIdentity("skills/../evil")).toBe(false);
    expect(isSafeIdentity("skills//alpha")).toBe(false);
    expect(isSafeIdentity("")).toBe(false);
    expect(isSafeIdentity("skills\\alpha")).toBe(false);
  });
});

describe("syncEntry", () => {
  test("installed: creates target from source", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# alpha\n");

    const result = syncEntry(
      {
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
        homes: ["claude"],
      },
      roots,
    );

    expect(result).toEqual({ op: "install", identity: "skills/alpha" });
    expect(readFileSync(join(roots.home, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# alpha\n");
  });

  test("installed: overwrites an existing drifted target", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# source\n");
    mkdirSync(join(roots.home, "skills", "alpha"), { recursive: true });
    writeFileSync(join(roots.home, "skills", "alpha", "SKILL.md"), "# old\n");

    const result = syncEntry(
      {
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
        homes: ["claude"],
      },
      roots,
    );

    expect(result).toEqual({ op: "install", identity: "skills/alpha" });
    expect(readFileSync(join(roots.home, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# source\n");
  });

  test("installed: source-missing when source absent", () => {
    const roots = tempRoots();
    const result = syncEntry(
      {
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
        homes: ["claude"],
      },
      roots,
    );
    expect(result).toEqual({
      op: "source-missing",
      identity: "skills/alpha",
      source: "custom/skills/alpha",
    });
    expect(existsSync(join(roots.home, "skills", "alpha"))).toBe(false);
  });

  test("not-installed: removes existing target", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.home, "skills", "beta"), { recursive: true });
    writeFileSync(join(roots.home, "skills", "beta", "SKILL.md"), "# beta\n");

    const result = syncEntry(
      {
        name: "beta",
        path: "skills/beta",
        source: "custom/skills/beta",
        installed: false,
        homes: ["claude"],
      },
      roots,
    );

    expect(result).toEqual({ op: "remove", identity: "skills/beta" });
    expect(existsSync(join(roots.home, "skills", "beta"))).toBe(false);
  });

  test("not-installed: no-op when target absent", () => {
    const roots = tempRoots();
    const result = syncEntry(
      {
        name: "beta",
        path: "skills/beta",
        source: "custom/skills/beta",
        installed: false,
        homes: ["claude"],
      },
      roots,
    );
    expect(result).toBeNull();
  });

  test("unsafe path is reported and skipped", () => {
    const roots = tempRoots();
    const result = syncEntry(
      {
        name: "evil",
        path: "skills/../evil",
        source: "custom/skills/evil",
        installed: true,
        homes: ["claude"],
      },
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/../evil", field: "path" });
  });

  test("unsafe source is reported and nothing is copied", () => {
    const roots = tempRoots();
    const result = syncEntry(
      {
        name: "evil",
        path: "skills/evil",
        source: "../../../etc",
        installed: true,
        homes: ["claude"],
      },
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/evil", field: "source" });
    expect(existsSync(join(roots.home, "skills", "evil"))).toBe(false);
  });

  test("an empty source is unsafe, not source-missing", () => {
    const roots = tempRoots();
    const result = syncEntry(
      { name: "x", path: "skills/x", source: "", installed: true, homes: ["claude"] },
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/x", field: "source" });
  });

  test("a traversing source is refused even when the target would be removed", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.home, "skills", "evil"), { recursive: true });

    const result = syncEntry(
      { name: "evil", path: "skills/evil", source: "../../../etc", installed: false, homes: ["claude"] },
      roots,
    );

    expect(result).toEqual({ op: "unsafe", identity: "skills/evil", field: "source" });
  });
});

describe("syncAll", () => {
  test("walks every row: install + remove, leaves unlisted alone", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.dotclaudeRoot, "custom", "skills", "gamma"), { recursive: true });
    writeFileSync(join(roots.dotclaudeRoot, "custom", "skills", "gamma", "SKILL.md"), "# gamma\n");
    mkdirSync(join(roots.home, "skills", "beta"), { recursive: true });
    writeFileSync(join(roots.home, "skills", "beta", "SKILL.md"), "# beta\n");
    mkdirSync(join(roots.home, "skills", "stray"), { recursive: true });
    writeFileSync(join(roots.home, "skills", "stray", "SKILL.md"), "# stray\n");

    const rows = parseTracker(read("skills/uniform.yaml"));
    const entries = rows.map((r) =>
      r.path === "skills/gamma"
        ? { ...r, source: "custom/skills/gamma" }
        : r.path === "skills/alpha"
          ? { ...r, source: "missing/alpha" }
          : r,
    );

    const results = syncAll(entries, roots);
    expect(results).toEqual([
      { op: "source-missing", identity: "skills/alpha", source: "missing/alpha" },
      { op: "remove", identity: "skills/beta" },
      { op: "install", identity: "skills/gamma" },
    ]);
    expect(existsSync(join(roots.home, "skills", "gamma", "SKILL.md"))).toBe(true);
    expect(existsSync(join(roots.home, "skills", "beta"))).toBe(false);
    expect(existsSync(join(roots.home, "skills", "stray", "SKILL.md"))).toBe(true);
  });
});

describe("loadCatalog", () => {
  function trackerRoot(files: Record<string, string>): string {
    const root = mkdtempSync(join(tmpdir(), "catalog-load-"));
    mkdirSync(join(root, "config", "skills"), { recursive: true });
    mkdirSync(join(root, "config", "rules"), { recursive: true });
    for (const [rel, text] of Object.entries(files)) {
      writeFileSync(join(root, "config", rel), text);
    }
    return root;
  }

  const good = `entries:\n  - name: alpha\n    source: custom/skills/alpha\n    path: skills/alpha\n    installed: true\n`;

  test("collects entries across skills and rules", () => {
    const root = trackerRoot({
      "skills/a.yaml": good,
      "rules/r.yaml": `entries:\n  - name: style\n    source: custom/rules/style.md\n    path: rules/style.md\n    installed: true\n`,
    });
    const catalog = loadCatalog(root);
    expect(catalog.entries.map((e) => e.path)).toEqual(["skills/alpha", "rules/style.md"]);
    expect(catalog.errors).toEqual([]);
  });

  test("a tracker with broken YAML is reported, and the others still load", () => {
    const root = trackerRoot({
      "skills/a.yaml": good,
      // An unquoted `: ` makes this a mapping where a scalar belongs.
      "skills/broken.yaml": `entries:\n  - name: bad\n    description: Pipeline: fork and sanitize\n    source: x\n    path: skills/bad\n`,
    });

    const catalog = loadCatalog(root);

    expect(catalog.entries.map((e) => e.name)).toEqual(["alpha"]);
    expect(catalog.errors).toHaveLength(1);
    expect(at(catalog.errors, 0)).toMatchObject({
      op: "tracker-error",
      identity: "config/skills/broken.yaml",
    });
  });

  test("a tracker with a malformed row names the file, not just the row", () => {
    const root = trackerRoot({
      "skills/a.yaml": good,
      "skills/norow.yaml": `entries:\n  - name: orphan\n    installed: true\n`,
    });

    const catalog = loadCatalog(root);

    expect(catalog.entries.map((e) => e.name)).toEqual(["alpha"]);
    const err = at(catalog.errors, 0);
    expect(err.op).toBe("tracker-error");
    expect(err).toMatchObject({ identity: "config/skills/norow.yaml" });
    if (err.op !== "tracker-error") throw new Error("expected a tracker-error");
    expect(err.detail).toMatch(/missing 'source'/);
  });

  test("missing config dirs yield an empty catalog, not a throw", () => {
    const root = mkdtempSync(join(tmpdir(), "catalog-empty-"));
    expect(loadCatalog(root)).toEqual({ entries: [], errors: [] });
  });
});

// Shipped trackers: lint must be clean, or sync would exit 1.
describe("the real trackers", () => {
  const claude = loadCatalog(CHECKOUT_ROOT);
  const cursor = loadCursorCatalog(CHECKOUT_ROOT);
  const entries = [...claude.entries, ...cursor.entries];

  test("every tracker file parses", () => {
    expect(claude.errors).toEqual([]);
    expect(cursor.errors).toEqual([]);
  });

  test("neither catalog is accidentally empty", () => {
    expect(claude.entries.length).toBeGreaterThan(0);
    expect(cursor.entries.length).toBeGreaterThan(0);
  });

  test("every row has a safe path and a safe source", () => {
    const unsafe = entries.filter((e) => !isSafeIdentity(e.path) || !isSafeIdentity(e.source));
    expect(unsafe.map((e) => e.name)).toEqual([]);
  });

  test("lint is clean: sources exist, paths accepted, no duplicate claims", () => {
    expect(lint(entries, CHECKOUT_ROOT)).toEqual([]);
  });

  test("the custom agents reach both homes from one row", () => {
    const agents = claude.entries.filter((e) => e.path.startsWith("agents/"));
    expect(agents.length).toBeGreaterThan(0);
    for (const e of agents) expect(e.homes).toEqual(["claude", "cursor"]);
  });
});

// A `custom/` skill filed under a topical tracker has two plausible homes, which
// is how the same row once ended up in both. Source decides the file, not topic.
describe("tracker filing", () => {
  function rowsByFile(kind: "skills" | "rules"): { file: string; entries: Entry[] }[] {
    const dir = join(CHECKOUT_ROOT, "config", kind);
    return readdirSync(dir)
      .filter((f) => f.endsWith(".yaml"))
      .map((f) => ({ file: f, entries: parseTracker(readFileSync(join(dir, f), "utf8")) }));
  }

  for (const kind of ["skills", "rules"] as const) {
    test(`${kind}: every custom/ source is filed in custom.yaml`, () => {
      const strays = rowsByFile(kind)
        .filter(({ file }) => file !== "custom.yaml")
        .flatMap(({ file, entries }) =>
          entries.filter((e) => e.source.startsWith("custom/")).map((e) => `${file}: ${e.name}`),
        );
      expect(strays).toEqual([]);
    });

    test(`${kind}: custom.yaml holds nothing but custom/ sources`, () => {
      const found = rowsByFile(kind).find(({ file }) => file === "custom.yaml");
      const strays = (found?.entries ?? [])
        .filter((e) => !e.source.startsWith("custom/"))
        .map((e) => `${e.name} -> ${e.source}`);
      expect(strays).toEqual([]);
    });
  }
});

describe("lint", () => {
  const dir = mkdtempSync(join(tmpdir(), "catalog-lint-"));
  mkdirSync(join(dir, "custom", "agents"), { recursive: true });
  writeFileSync(join(dir, "custom", "agents", "mini.md"), "# mini\n");
  const row = (over: Partial<Entry>): Entry => ({
    name: "mini",
    source: "custom/agents/mini.md",
    path: "agents/mini.md",
    installed: false,
    homes: ["claude"],
    ...over,
  });

  test("a valid catalog lints clean", () => {
    expect(lint([row({}), row({ name: "both", path: "agents/both.md", homes: ["claude", "cursor"] })], dir)).toEqual([]);
  });

  test("a missing source is reported even when the row is not installed", () => {
    expect(lint([row({ source: "custom/agents/gone.md" })], dir)).toEqual([
      { op: "source-missing", identity: "agents/mini.md", source: "custom/agents/gone.md" },
    ]);
  });

  test("two rows claiming one path in one home is a duplicate; across homes it is not", () => {
    const a = row({ name: "a" });
    const b = row({ name: "b" });
    expect(lint([a, b], dir)).toEqual([{ op: "duplicate", identity: "agents/mini.md", names: ["a", "b"] }]);
    expect(lint([a, row({ name: "c", homes: ["cursor"] })], dir)).toEqual([]);
  });

  test("a path the home does not accept is stray, and cursor identities are prefixed", () => {
    expect(lint([row({ path: "hooks.json" })], dir)).toEqual([{ op: "stray", identity: "hooks.json" }]);
    expect(lint([row({ path: "skills/x", homes: ["cursor"], source: "custom/agents/mini.md" })], dir)).toEqual([
      { op: "stray", identity: "cursor:skills/x" },
    ]);
  });

  test("an unsafe source is left to syncEntry, not double-reported as missing", () => {
    expect(lint([row({ source: "../etc" })], dir)).toEqual([]);
  });
});

describe("renderResults", () => {
  test("prints ops and summary", () => {
    const results: SyncResult[] = [
      { op: "install", identity: "skills/a" },
      { op: "remove", identity: "skills/b" },
      { op: "source-missing", identity: "skills/c", source: "x" },
    ];
    expect(renderResults(results)).toBe(
      ["+ skills/a", "- skills/b", "! skills/c (source missing: x)", "installed=1  removed=1  missing=1"].join("\n"),
    );
  });

  test("tracker errors, unsafe and lint rows reach the summary", () => {
    const results: SyncResult[] = [
      { op: "tracker-error", identity: "config/skills/broken.yaml", detail: "YAML Parse error" },
      { op: "unsafe", identity: "skills/x", field: "source" },
      { op: "duplicate", identity: "skills/d", names: ["one", "two"] },
      { op: "stray", identity: "cursor:skills/s" },
      { op: "install", identity: "skills/a" },
    ];
    expect(renderResults(results)).toBe(
      [
        "! config/skills/broken.yaml (unreadable: YAML Parse error)",
        "! skills/x (unsafe source)",
        "! skills/d (claimed by one, two)",
        "! cursor:skills/s (path not accepted by this home)",
        "+ skills/a",
        "installed=1  removed=0  missing=0  unsafe=1  lint=2  tracker-errors=1",
      ].join("\n"),
    );
  });
});

describe("types", () => {
  test("Entry and SyncResult contracts", () => {
    expectTypeOf<Entry>().toEqualTypeOf<{
      name: string;
      installed: boolean;
      source: string;
      path: string;
      homes: ("claude" | "cursor")[];
    }>();
    expectTypeOf(syncEntry).returns.toEqualTypeOf<SyncResult | null>();
    expectTypeOf(sourcePathFor).returns.toEqualTypeOf<string>();
    expectTypeOf(targetPathFor).returns.toEqualTypeOf<string>();
  });

  test("source-missing carries source, not path", () => {
    const missing = {
      op: "source-missing" as const,
      identity: "skills/a",
      source: "custom/skills/a",
    };
    expectTypeOf(missing).toMatchTypeOf<SyncResult>();
    expectTypeOf(missing).not.toHaveProperty("path");
  });
});

describe("resolveRoots", () => {
  test("without DOTCLAUDE_ROOT uses the checkout the script lives in, not cwd", () => {
    const roots = resolveRoots({
      CLAUDE_HOME: "/tmp/claude",
      CURSOR_HOME: "/tmp/cursor",
    });
    expect(roots.dotclaudeRoot).toBe(resolve(CHECKOUT_ROOT));
  });

  test("env overrides win", () => {
    const roots = resolveRoots({
      DOTCLAUDE_ROOT: "/tmp/dotclaude",
      CLAUDE_HOME: "/tmp/claude",
      CURSOR_HOME: "/tmp/cursor",
    });
    expect(roots).toEqual({
      dotclaudeRoot: "/tmp/dotclaude",
      claudeHome: "/tmp/claude",
      cursorHome: "/tmp/cursor",
    });
  });
});

describe("loadCursorCatalog", () => {
  test("loads agents.yaml and skips plugins.yaml", () => {
    const root = mkdtempSync(join(tmpdir(), "catalog-cursor-"));
    mkdirSync(join(root, "config", "cursor"), { recursive: true });
    writeFileSync(
      join(root, "config", "cursor", "agents.yaml"),
      `entries:\n  - name: mini\n    source: custom/agents/mini.md\n    path: agents/mini.md\n    installed: true\n`,
    );
    writeFileSync(
      join(root, "config", "cursor", "plugins.yaml"),
      `plugins:\n  - name: slack\n    installed: true\n`,
    );
    const catalog = loadCursorCatalog(root);
    expect(catalog.errors).toEqual([]);
    expect(catalog.entries.map((e) => e.path)).toEqual(["agents/mini.md"]);
    expect(at(catalog.entries, 0).homes).toEqual(["cursor"]);
  });

});

describe("applyEnabledPlugins", () => {
  test("merges listed plugins into settings.json", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-plugins-"));
    const settingsPath = join(dir, "settings.json");
    writeFileSync(
      settingsPath,
      `${JSON.stringify({ enabledPlugins: { other: true } }, null, 2)}\n`,
    );
    const applied = applyEnabledPlugins(settingsPath, [
      { name: "figma@claude-plugins-official", installed: true },
    ]);
    expect(applied).toEqual({
      ok: true,
      line: "enabledPlugins: updated 1 rows (1 true)",
    });
    const settings = JSON.parse(readFileSync(settingsPath, "utf8")) as {
      enabledPlugins: Record<string, boolean>;
    };
    expect(settings.enabledPlugins).toEqual({
      other: true,
      "figma@claude-plugins-official": true,
    });
  });

  test("missing settings.json is a tracker-error, not a create", () => {
    const applied = applyEnabledPlugins(join(tmpdir(), "no-such-settings.json"), [
      { name: "hookify@claude-plugins-official", installed: true },
    ]);
    expect(applied).toEqual({ ok: false, detail: "missing" });
  });
});

describe("applyAll", () => {
  test("copies, merges Claude plugins, and audits Cursor plugins", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-apply-"));
    const dotclaudeRoot = join(dir, "dotclaude");
    const claudeHome = join(dir, "claude");
    const cursorHome = join(dir, "cursor");

    mkdirSync(join(dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# alpha\n");
    mkdirSync(join(dotclaudeRoot, "custom", "agents"), { recursive: true });
    writeFileSync(join(dotclaudeRoot, "custom", "agents", "mini.md"), "# mini\n");
    mkdirSync(join(dotclaudeRoot, "config", "skills"), { recursive: true });
    mkdirSync(join(dotclaudeRoot, "config", "rules"), { recursive: true });
    mkdirSync(join(dotclaudeRoot, "config", "cursor"), { recursive: true });
    mkdirSync(join(dotclaudeRoot, "config", "claude"), { recursive: true });
    writeFileSync(
      join(dotclaudeRoot, "config", "skills", "custom.yaml"),
      [
        "entries:",
        "  - name: alpha",
        "    source: custom/skills/alpha",
        "    path: skills/alpha",
        "    installed: true",
        "  - name: mini",
        "    source: custom/agents/mini.md",
        "    path: agents/mini.md",
        "    installed: true",
        "    homes: [claude, cursor]",
        "",
      ].join("\n"),
    );
    writeFileSync(
      join(dotclaudeRoot, "config", "cursor", "plugins.yaml"),
      `plugins:\n  - name: slack\n    installed: true\n`,
    );
    writeFileSync(
      join(dotclaudeRoot, "config", "claude", "plugins.yaml"),
      `plugins:\n  - name: figma@claude-plugins-official\n    installed: true\n`,
    );
    mkdirSync(join(cursorHome, "plugins", "cache", "cursor-public", "slack"), {
      recursive: true,
    });
    mkdirSync(claudeHome, { recursive: true });
    writeFileSync(
      join(claudeHome, "settings.json"),
      `${JSON.stringify({ enabledPlugins: { other: true } }, null, 2)}\n`,
    );

    const { body, failed } = applyAll({ dotclaudeRoot, claudeHome, cursorHome });
    expect(failed).toBe(false);
    expect(body).toContain("+ skills/alpha");
    expect(body).toContain("+ agents/mini.md");
    expect(body).toContain("+ cursor:agents/mini.md");
    expect(body).toContain("installed=3  removed=0  missing=0");
    expect(body).toContain("enabledPlugins: updated 1 rows (1 true)");
    expect(body).toContain("cursor plugins (report only — toggle in Cursor UI):\nplugin slack: ok (cached)");
    expect(readFileSync(join(claudeHome, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# alpha\n");
    expect(readFileSync(join(claudeHome, "agents", "mini.md"), "utf8")).toBe("# mini\n");
    expect(readFileSync(join(cursorHome, "agents", "mini.md"), "utf8")).toBe("# mini\n");
    const settings = JSON.parse(readFileSync(join(claudeHome, "settings.json"), "utf8")) as {
      enabledPlugins: Record<string, boolean>;
    };
    expect(settings.enabledPlugins).toEqual({
      other: true,
      "figma@claude-plugins-official": true,
    });
  });

  test("wrong root is a tracker-error, not a silent success", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-wrong-root-"));
    const { body, failed } = applyAll({
      dotclaudeRoot: dir,
      claudeHome: join(dir, "claude"),
      cursorHome: join(dir, "cursor"),
    });
    expect(failed).toBe(true);
    expect(body).toContain("no config/skills or config/rules");
    expect(body).toContain("installed=0  removed=0  missing=0  tracker-errors=1");
  });

  test("a row that fails lint is reported, fails the run, and is neither installed nor removed", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-lint-apply-"));
    const dotclaudeRoot = join(dir, "dotclaude");
    const claudeHome = join(dir, "claude");
    mkdirSync(join(dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# alpha\n");
    mkdirSync(join(dotclaudeRoot, "config", "skills"), { recursive: true });
    writeFileSync(
      join(dotclaudeRoot, "config", "skills", "x.yaml"),
      [
        "entries:",
        "  - name: alpha",
        "    source: custom/skills/alpha",
        "    path: skills/alpha",
        "    installed: true",
        "  - name: alpha-again",
        "    source: custom/skills/alpha",
        "    path: skills/alpha",
        "    installed: false",
        "  - name: ghost",
        "    source: custom/skills/ghost",
        "    path: skills/ghost",
        "    installed: false",
        "",
      ].join("\n"),
    );
    mkdirSync(join(claudeHome, "skills", "ghost"), { recursive: true });

    const { body, failed } = applyAll({ dotclaudeRoot, claudeHome, cursorHome: join(dir, "cursor") });
    expect(failed).toBe(true);
    expect(body).toContain("! skills/ghost (source missing: custom/skills/ghost)");
    expect(body).toContain("! skills/alpha (claimed by alpha, alpha-again)");
    expect(body).not.toContain("+ skills/alpha");
    expect(existsSync(join(claudeHome, "skills", "alpha"))).toBe(false);
    expect(existsSync(join(claudeHome, "skills", "ghost"))).toBe(true);
    expect(body).toContain("installed=0  removed=0  missing=1  lint=1");
  });
});

describe("syncHome", () => {
  test("filters rows by home and prefixes non-Claude identities", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-home-"));
    const roots = { dotclaudeRoot: join(dir, "dotclaude"), claudeHome: join(dir, "claude"), cursorHome: join(dir, "cursor") };
    mkdirSync(join(roots.dotclaudeRoot, "custom", "agents"), { recursive: true });
    writeFileSync(join(roots.dotclaudeRoot, "custom", "agents", "mini.md"), "# mini\n");
    const entries: Entry[] = [
      { name: "mini", source: "custom/agents/mini.md", path: "agents/mini.md", installed: true, homes: ["claude", "cursor"] },
      { name: "hooks", source: "custom/cursor/hooks.json", path: "hooks.json", installed: false, homes: ["cursor"] },
    ];
    expect(syncHome(entries, "claude", roots)).toEqual([{ op: "install", identity: "agents/mini.md" }]);
    expect(syncHome(entries, "cursor", roots)).toEqual([{ op: "install", identity: "cursor:agents/mini.md" }]);
    expect(existsSync(join(roots.claudeHome, "agents", "mini.md"))).toBe(true);
    expect(existsSync(join(roots.cursorHome, "agents", "mini.md"))).toBe(true);
    expect(existsSync(join(roots.cursorHome, "hooks.json"))).toBe(false);
  });
});

describe("auditCursorPlugins", () => {
  test("reports cache vs wishlist without writing", () => {
    const cursorHome = mkdtempSync(join(tmpdir(), "catalog-audit-"));
    mkdirSync(join(cursorHome, "plugins", "cache", "cursor-public", "slack"), {
      recursive: true,
    });
    expect(
      auditCursorPlugins(cursorHome, [
        { name: "slack", installed: true },
        { name: "figma", installed: true },
        { name: "gone", installed: false },
      ]),
    ).toEqual([
      "plugin slack: ok (cached)",
      "! plugin figma: wanted — enable in Cursor UI",
      "plugin gone: off",
    ]);
  });
});
