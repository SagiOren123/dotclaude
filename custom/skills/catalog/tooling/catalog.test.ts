// Fixture-driven unit tests for the sync-only catalog tool.
// Run with: bun test

import { describe, expect, expectTypeOf, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  isSafeIdentity,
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
    const rows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");
    expect(rows.map((r) => r.name)).toEqual(["alpha", "beta", "gamma"]);
    expect(rows.map((r) => r.path)).toEqual(["skills/alpha", "skills/beta", "skills/gamma"]);
    expect(rows.map((r) => r.installed)).toEqual([true, false, true]);
  });

  test("rules: ecc-dir / ecc-file / root-file identities", () => {
    const langs = parseTracker(read("rules/languages.yaml"), "languages.yaml");
    expect(at(langs, 0).path).toBe("rules/ecc/typescript");
    expect(at(langs, 1).path).toBe("rules/ecc/golang");

    const univ = parseTracker(read("rules/universal.yaml"), "universal.yaml");
    expect(at(univ, 0).path).toBe("rules/ecc/common/coding-style.md");
    expect(at(univ, 1).path).toBe("rules/karpathy-guidelines.md");
  });

  test("rejects an entry with no path", () => {
    expect(() =>
      parseTracker(
        `entries:\n  - name: bad\n    source: "x"\n    installed: true\n`,
        "bad.yaml",
      ),
    ).toThrow(/missing 'path'/);
  });

  test("rejects an entry with no source", () => {
    expect(() =>
      parseTracker(
        `entries:\n  - name: bad\n    path: skills/bad\n    installed: true\n`,
        "bad.yaml",
      ),
    ).toThrow(/missing 'source'/);
  });

  test("missing installed defaults to false", () => {
    const rows = parseTracker(
      `entries:\n  - name: x\n    source: p\n    path: skills/x\n    description: w\n`,
      "missing.yaml",
    );
    expect(at(rows, 0).installed).toBe(false);
  });

  test("only literal true counts as installed", () => {
    const rows = parseTracker(
      `entries:\n  - name: a\n    source: p\n    path: skills/a\n    installed: "true"\n    description: w\n`,
      "string.yaml",
    );
    expect(at(rows, 0).installed).toBe(false);
  });
});

describe("paths", () => {
  test("source path joins root + source", () => {
    const rows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");
    expect(sourcePathFor(at(rows, 2), "/root")).toBe("/root/custom/skills/gamma");
    expect(sourcePathFor(at(rows, 0), "/root")).toBe("/root/repos/x/skills/alpha");
    expect(targetPathFor(at(rows, 0), "/home")).toBe("/home/skills/alpha");
  });

  test("rule targets land under rules/", () => {
    const langs = parseTracker(read("rules/languages.yaml"), "languages.yaml");
    expect(targetPathFor(at(langs, 0), "/home")).toBe("/home/rules/ecc/typescript");
    const univ = parseTracker(read("rules/universal.yaml"), "universal.yaml");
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

  test("unsafe identity is reported and skipped", () => {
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
    expect(result).toEqual({ op: "unsafe", identity: "skills/../evil" });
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

    const rows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");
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
