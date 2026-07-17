// Fixture-driven unit tests for the sync-only catalog tool.
// Run with: bun test

import { describe, expect, expectTypeOf, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  isSafeIdentity,
  loadCatalog,
  parseTracker,
  renderResults,
  sourcePathFor,
  syncAll,
  syncEntry,
  targetPathFor,
  type Entry,
  type SyncResult,
} from "./catalog.ts";

const FIX = join(import.meta.dir, "fixtures", "config");
const read = (p: string) => readFileSync(join(FIX, p), "utf8");

function at<T>(arr: readonly T[], i: number): T {
  const v = arr[i];
  if (v === undefined) throw new Error(`expected element ${i}, got ${arr.length} items`);
  return v;
}

function entry(partial: Entry): Entry {
  return partial;
}

function tempRoots(): { dotclaudeRoot: string; claudeHome: string } {
  const dir = mkdtempSync(join(tmpdir(), "catalog-test-"));
  return { dotclaudeRoot: join(dir, "dotclaude"), claudeHome: join(dir, "claude") };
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
      entry({
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
      }),
      roots,
    );

    expect(result).toEqual({ op: "install", identity: "skills/alpha" });
    expect(readFileSync(join(roots.claudeHome, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# alpha\n");
  });

  test("installed: overwrites an existing drifted target", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(roots.dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# source\n");
    mkdirSync(join(roots.claudeHome, "skills", "alpha"), { recursive: true });
    writeFileSync(join(roots.claudeHome, "skills", "alpha", "SKILL.md"), "# old\n");

    const result = syncEntry(
      entry({
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
      }),
      roots,
    );

    expect(result).toEqual({ op: "install", identity: "skills/alpha" });
    expect(readFileSync(join(roots.claudeHome, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# source\n");
  });

  test("installed: source-missing when source absent", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({
        name: "alpha",
        path: "skills/alpha",
        source: "custom/skills/alpha",
        installed: true,
      }),
      roots,
    );
    expect(result).toEqual({
      op: "source-missing",
      identity: "skills/alpha",
      source: "custom/skills/alpha",
    });
    expect(existsSync(join(roots.claudeHome, "skills", "alpha"))).toBe(false);
  });

  test("not-installed: removes existing target", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.claudeHome, "skills", "beta"), { recursive: true });
    writeFileSync(join(roots.claudeHome, "skills", "beta", "SKILL.md"), "# beta\n");

    const result = syncEntry(
      entry({
        name: "beta",
        path: "skills/beta",
        source: "custom/skills/beta",
        installed: false,
      }),
      roots,
    );

    expect(result).toEqual({ op: "remove", identity: "skills/beta" });
    expect(existsSync(join(roots.claudeHome, "skills", "beta"))).toBe(false);
  });

  test("not-installed: no-op when target absent", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({
        name: "beta",
        path: "skills/beta",
        source: "custom/skills/beta",
        installed: false,
      }),
      roots,
    );
    expect(result).toBeNull();
  });

  test("unsafe path is reported and skipped", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({
        name: "evil",
        path: "skills/../evil",
        source: "custom/skills/evil",
        installed: true,
      }),
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/../evil", field: "path" });
  });

  test("unsafe source is reported and nothing is copied", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({
        name: "evil",
        path: "skills/evil",
        source: "../../../etc",
        installed: true,
      }),
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/evil", field: "source" });
    expect(existsSync(join(roots.claudeHome, "skills", "evil"))).toBe(false);
  });

  test("an empty source is unsafe, not source-missing", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({ name: "x", path: "skills/x", source: "", installed: true }),
      roots,
    );
    expect(result).toEqual({ op: "unsafe", identity: "skills/x", field: "source" });
  });

  test("a traversing source is refused even when the target would be removed", () => {
    const roots = tempRoots();
    mkdirSync(join(roots.claudeHome, "skills", "evil"), { recursive: true });

    const result = syncEntry(
      entry({ name: "evil", path: "skills/evil", source: "../../../etc", installed: false }),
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
    mkdirSync(join(roots.claudeHome, "skills", "beta"), { recursive: true });
    writeFileSync(join(roots.claudeHome, "skills", "beta", "SKILL.md"), "# beta\n");
    mkdirSync(join(roots.claudeHome, "skills", "stray"), { recursive: true });
    writeFileSync(join(roots.claudeHome, "skills", "stray", "SKILL.md"), "# stray\n");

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
    expect(existsSync(join(roots.claudeHome, "skills", "gamma", "SKILL.md"))).toBe(true);
    expect(existsSync(join(roots.claudeHome, "skills", "beta"))).toBe(false);
    expect(existsSync(join(roots.claudeHome, "skills", "stray", "SKILL.md"))).toBe(true);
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

// The fixtures are synthetic, so nothing above would notice a typo in the real
// catalog. These parse what actually ships.
describe("the real trackers", () => {
  const repoRoot = join(import.meta.dir, "..", "..", "..", "..");
  const catalog = loadCatalog(repoRoot);

  test("every tracker file parses", () => {
    expect(catalog.errors).toEqual([]);
  });

  test("the catalog is not accidentally empty", () => {
    expect(catalog.entries.length).toBeGreaterThan(0);
  });

  test("every row has a safe path and a safe source", () => {
    const unsafe = catalog.entries.filter(
      (e) => !isSafeIdentity(e.path) || !isSafeIdentity(e.source),
    );
    expect(unsafe.map((e) => e.name)).toEqual([]);
  });

  test("every row targets skills/ or rules/", () => {
    const stray = catalog.entries.filter(
      (e) => !e.path.startsWith("skills/") && !e.path.startsWith("rules/"),
    );
    expect(stray.map((e) => e.path)).toEqual([]);
  });

  test("no two rows claim the same target path", () => {
    const seen = new Map<string, string[]>();
    for (const e of catalog.entries) seen.set(e.path, [...(seen.get(e.path) ?? []), e.name]);
    const dupes = [...seen].filter(([, names]) => names.length > 1);
    expect(dupes).toEqual([]);
  });

  test("every installed row's source exists on disk", () => {
    const missing = catalog.entries
      .filter((e) => e.installed && !existsSync(sourcePathFor(e, repoRoot)))
      .map((e) => `${e.name} -> ${e.source}`);
    expect(missing).toEqual([]);
  });
});

// A `custom/` skill filed under a topical tracker has two plausible homes, which
// is how the same row once ended up in both. Source decides the file, not topic.
describe("tracker filing", () => {
  const repoRoot = join(import.meta.dir, "..", "..", "..", "..");

  function rowsByFile(kind: "skills" | "rules"): { file: string; entries: Entry[] }[] {
    const dir = join(repoRoot, "config", kind);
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

  test("tracker errors and unsafe rows reach the summary", () => {
    const results: SyncResult[] = [
      { op: "tracker-error", identity: "config/skills/broken.yaml", detail: "YAML Parse error" },
      { op: "unsafe", identity: "skills/x", field: "source" },
      { op: "install", identity: "skills/a" },
    ];
    expect(renderResults(results)).toBe(
      [
        "! config/skills/broken.yaml (unreadable: YAML Parse error)",
        "! skills/x (unsafe source)",
        "+ skills/a",
        "installed=1  removed=0  missing=0  unsafe=1  tracker-errors=1",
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
