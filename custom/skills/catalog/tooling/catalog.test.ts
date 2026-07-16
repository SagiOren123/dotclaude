// Fixture-driven unit tests for the sync-only catalog tool.
// Run with: bun test

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  identityOf,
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

function entry(partial: Partial<Entry> & Pick<Entry, "name" | "install" | "path" | "installed">): Entry {
  return {
    source: "test",
    why: "",
    file: "test.yaml",
    ...partial,
  };
}

function tempRoots(): { dotclaudeRoot: string; claudeHome: string } {
  const dir = mkdtempSync(join(tmpdir(), "catalog-test-"));
  return { dotclaudeRoot: join(dir, "dotclaude"), claudeHome: join(dir, "claude") };
}

describe("parseTracker", () => {
  test("skills: names, installed flags, install identities", () => {
    const rows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");
    expect(rows.map((r) => r.name)).toEqual(["alpha", "beta", "gamma"]);
    expect(rows.map((r) => r.installed)).toEqual([true, false, true]);
    expect(identityOf(at(rows, 0))).toBe("skills/alpha");
    expect(identityOf(at(rows, 2))).toBe("skills/gamma");
  });

  test("rules: ecc-dir / ecc-file / root-file identities", () => {
    const langs = parseTracker(read("rules/languages.yaml"), "languages.yaml");
    expect(identityOf(at(langs, 0))).toBe("rules/ecc/typescript");
    expect(identityOf(at(langs, 1))).toBe("rules/ecc/golang");

    const univ = parseTracker(read("rules/universal.yaml"), "universal.yaml");
    expect(identityOf(at(univ, 0))).toBe("rules/ecc/common/coding-style.md");
    expect(identityOf(at(univ, 1))).toBe("rules/karpathy-guidelines.md");
  });

  test("rejects an entry with no install", () => {
    expect(() =>
      parseTracker(`entries:\n  - name: bad\n    path: "x"\n    installed: true\n`, "bad.yaml"),
    ).toThrow(/missing 'install'/);
  });

  test("missing installed defaults to false", () => {
    const rows = parseTracker(
      `entries:\n  - name: x\n    path: p\n    install: skills/x\n    source: t\n    why: w\n`,
      "missing.yaml",
    );
    expect(at(rows, 0).installed).toBe(false);
  });

  test("only literal true counts as installed", () => {
    const rows = parseTracker(
      `entries:\n  - name: a\n    path: p\n    install: skills/a\n    installed: "true"\n    source: t\n    why: w\n`,
      "string.yaml",
    );
    expect(at(rows, 0).installed).toBe(false);
  });
});

describe("paths", () => {
  test("source path joins root + path", () => {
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
        install: "skills/alpha",
        path: "custom/skills/alpha",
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
        install: "skills/alpha",
        path: "custom/skills/alpha",
        installed: true,
      }),
      roots,
    );

    expect(result).toEqual({ op: "install", identity: "skills/alpha" });
    expect(readFileSync(join(roots.claudeHome, "skills", "alpha", "SKILL.md"), "utf8")).toBe("# source\n");
  });

  test("installed: source-missing when path absent", () => {
    const roots = tempRoots();
    const result = syncEntry(
      entry({
        name: "alpha",
        install: "skills/alpha",
        path: "custom/skills/alpha",
        installed: true,
      }),
      roots,
    );
    expect(result).toEqual({
      op: "source-missing",
      identity: "skills/alpha",
      path: "custom/skills/alpha",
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
        install: "skills/beta",
        path: "custom/skills/beta",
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
        install: "skills/beta",
        path: "custom/skills/beta",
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
        install: "skills/../evil",
        path: "custom/skills/evil",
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
    // Remap fixture paths so only gamma has a real source under our temp root.
    const entries = rows.map((r) =>
      r.name === "gamma"
        ? { ...r, path: "custom/skills/gamma" }
        : r.name === "alpha"
          ? { ...r, path: "missing/alpha" }
          : r,
    );

    const results = syncAll(entries, roots);
    expect(results).toEqual([
      { op: "source-missing", identity: "skills/alpha", path: "missing/alpha" },
      { op: "remove", identity: "skills/beta" },
      { op: "install", identity: "skills/gamma" },
    ]);
    expect(existsSync(join(roots.claudeHome, "skills", "gamma", "SKILL.md"))).toBe(true);
    expect(existsSync(join(roots.claudeHome, "skills", "beta"))).toBe(false);
    // Unlisted on disk is not touched.
    expect(existsSync(join(roots.claudeHome, "skills", "stray", "SKILL.md"))).toBe(true);
  });
});

describe("renderResults", () => {
  test("prints ops and summary", () => {
    const results: SyncResult[] = [
      { op: "install", identity: "skills/a" },
      { op: "remove", identity: "skills/b" },
      { op: "source-missing", identity: "skills/c", path: "x" },
    ];
    expect(renderResults(results)).toBe(
      ["+ skills/a", "- skills/b", "! skills/c (source missing: x)", "installed=1  removed=1  missing=1"].join("\n"),
    );
  });
});
