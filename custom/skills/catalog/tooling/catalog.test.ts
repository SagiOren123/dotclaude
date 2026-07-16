// Fixture-driven unit tests for the single-file YAML catalog tool.
// Run with: bun test

import { describe, expect, test } from "bun:test";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";

import {
  applyAction,
  buildSingleAction,
  countStatuses,
  customRepoSkills,
  emitPlan,
  forName,
  identityOf,
  isSafeIdentity,
  parseTracker,
  plan,
  sourcePathFor,
  targetPathFor,
  writeStatus,
  writeStatusFor,
  type Action,
  type DiskListing,
  type Entry,
} from "./catalog.ts";

const FIX = join(import.meta.dir, "fixtures", "config");
const read = (p: string) => readFileSync(join(FIX, p), "utf8");

function at<T>(arr: readonly T[], i: number): T {
  const v = arr[i];
  if (v === undefined) throw new Error(`expected element ${i}, got ${arr.length} items`);
  return v;
}

describe("parseTracker", () => {
  test("skills: names, statuses, install identities", () => {
    const rows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");
    expect(rows.map((r) => r.name)).toEqual(["alpha", "beta", "gamma"]);
    expect(rows.map((r) => r.status)).toEqual(["installed", "not-installed", "installed"]);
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
      parseTracker(`entries:\n  - name: bad\n    path: "x"\n    status: installed\n`, "bad.yaml"),
    ).toThrow(/missing 'install'/);
  });
});

describe("paths", () => {
  test("source path joins root + path (dir or SKILL.md parent)", () => {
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

describe("planner", () => {
  const skillRows = parseTracker(read("skills/uniform.yaml"), "uniform.yaml");

  test("install / keep / remove join", () => {
    const disk: DiskListing = { skills: ["skills/alpha", "skills/stale"], rules: [] };
    const actions = plan(skillRows, disk, () => true);
    const by = (op: string) => actions.filter((a) => a.op === op).map((a) => a.identity);
    expect(by("keep")).toEqual(["skills/alpha"]);
    expect(by("install")).toEqual(["skills/gamma"]);
    expect(by("remove")).toEqual(["skills/stale"]);
    expect(actions.find((a) => a.identity === "skills/beta")).toBeUndefined();
  });

  test("missing source becomes source-missing", () => {
    const actions = plan(skillRows, { skills: [], rules: [] }, () => false);
    expect(actions.filter((a) => a.op === "install")).toHaveLength(0);
    expect(actions.filter((a) => a.op === "source-missing").map((a) => a.identity)).toEqual([
      "skills/alpha",
      "skills/gamma",
    ]);
  });

  test("ecc/common is never removed", () => {
    const ruleRows = parseTracker(read("rules/languages.yaml"), "languages.yaml");
    const disk: DiskListing = {
      skills: [],
      rules: ["rules/ecc/common", "rules/ecc/oldlang", "rules/ecc/typescript"],
    };
    const actions = plan(ruleRows, disk, () => true);
    const removed = actions.filter((a) => a.op === "remove").map((a) => a.identity);
    expect(removed).toContain("rules/ecc/oldlang");
    expect(removed).not.toContain("rules/ecc/common");
    expect(actions.find((a) => a.op === "keep" && a.identity === "rules/ecc/typescript")).toBeTruthy();
  });
});

describe("status writeback", () => {
  test("flips status and re-parses", () => {
    const src = read("skills/uniform.yaml");
    const dir = mkdtempSync(join(tmpdir(), "catalog-test-"));
    const file = join(dir, "uniform.yaml");
    writeFileSync(file, src);

    expect(writeStatus(file, "beta", "installed")).toBe(true);
    const after = parseTracker(readFileSync(file, "utf8"), file);
    expect(after.find((r) => r.name === "beta")?.status).toBe("installed");
    expect(after.find((r) => r.name === "alpha")?.status).toBe("installed");
  });

  test("edits only the status line, preserving block formatting", () => {
    const src = read("skills/uniform.yaml");
    const dir = mkdtempSync(join(tmpdir(), "catalog-fmt-"));
    const file = join(dir, "uniform.yaml");
    writeFileSync(file, src);

    expect(writeStatus(file, "beta", "installed")).toBe(true);
    const before = src.split("\n");
    const after = readFileSync(file, "utf8").split("\n");
    expect(after.length).toBe(before.length);
    const changed = before.map((l, i) => (l === after[i] ? -1 : i)).filter((i) => i >= 0);
    expect(changed).toHaveLength(1);
    const idx = at(changed, 0);
    expect(before[idx]).toBe("    status: not-installed");
    expect(after[idx]).toBe("    status: installed");
  });

  test("no matching name leaves the file byte-for-byte unchanged", () => {
    const src = read("skills/uniform.yaml");
    const dir = mkdtempSync(join(tmpdir(), "catalog-noop-"));
    const file = join(dir, "uniform.yaml");
    writeFileSync(file, src);

    expect(writeStatus(file, "does-not-exist", "installed")).toBe(false);
    expect(readFileSync(file, "utf8")).toBe(src);
  });
});

describe("--apply guard", () => {
  // The single property standing between a dry run and rmSync against ~/.claude.
  // Worth pinning even though the rest of the CLI shell is untested.
  function scenario() {
    const dir = mkdtempSync(join(tmpdir(), "catalog-apply-"));
    const dotclaudeRoot = join(dir, "dotclaude");
    const claudeHome = join(dir, "claude");
    mkdirSync(join(dotclaudeRoot, "custom", "skills", "alpha"), { recursive: true });
    writeFileSync(join(dotclaudeRoot, "custom", "skills", "alpha", "SKILL.md"), "# alpha\n");
    mkdirSync(join(claudeHome, "skills", "doomed"), { recursive: true });
    writeFileSync(join(claudeHome, "skills", "doomed", "SKILL.md"), "# doomed\n");

    const entry: Entry = {
      name: "alpha",
      install: "skills/alpha",
      path: "custom/skills/alpha",
      source: "custom",
      status: "installed",
      why: "",
      file: join(dotclaudeRoot, "config", "skills", "custom.yaml"),
    };
    const actions: Action[] = [
      { op: "install", kind: "skill", identity: "skills/alpha", entry },
      { op: "remove", kind: "skill", identity: "skills/doomed" },
    ];
    return { dotclaudeRoot, claudeHome, actions };
  }

  test("without --apply, nothing is installed and nothing is removed", () => {
    const { dotclaudeRoot, claudeHome, actions } = scenario();

    expect(emitPlan(actions, false, false, { dotclaudeRoot, claudeHome })).toBe(0);

    expect(existsSync(join(claudeHome, "skills", "alpha"))).toBe(false); // not installed
    expect(existsSync(join(claudeHome, "skills", "doomed"))).toBe(true); // not removed
  });

  test("with --apply, the same plan does install and remove", () => {
    const { dotclaudeRoot, claudeHome, actions } = scenario();

    expect(emitPlan(actions, false, true, { dotclaudeRoot, claudeHome })).toBe(0);

    expect(existsSync(join(claudeHome, "skills", "alpha", "SKILL.md"))).toBe(true);
    expect(existsSync(join(claudeHome, "skills", "doomed"))).toBe(false);
  });
});

describe("customRepos guard", () => {
  test("an untracked customRepos skill is not planned for removal", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-guard-"));
    mkdirSync(join(dir, "customRepos", "css-engineering", "skills", "css-layout"), { recursive: true });
    const owned = customRepoSkills(dir);
    expect(owned.has("skills/css-layout")).toBe(true);

    // On disk but in no tracker: unguarded, sync would delete it.
    const disk: DiskListing = { skills: ["skills/css-layout", "skills/stray"], rules: [] };

    const unguarded = plan([], disk, () => true);
    expect(unguarded.filter((a) => a.op === "remove").map((a) => a.identity)).toEqual([
      "skills/css-layout",
      "skills/stray",
    ]);

    const guardedPlan = plan([], disk, () => true, owned);
    expect(guardedPlan.filter((a) => a.op === "remove").map((a) => a.identity)).toEqual(["skills/stray"]);
  });
});

describe("status writeback — regressions", () => {
  test("resolving by install identity still flips the status line", () => {
    // forName() accepts an install identity ("skills/beta"), but writeStatus keys
    // off the entry's `name`. Routing through writeStatusFor must bridge that.
    const src = read("skills/uniform.yaml");
    const dir = mkdtempSync(join(tmpdir(), "catalog-ident-"));
    const file = join(dir, "uniform.yaml");
    writeFileSync(file, src);

    const entries = parseTracker(src, file).map((e) => ({ ...e, file }));
    const matches = forName(entries, "skills/beta");
    expect(matches).toHaveLength(1);

    const { written, failed } = writeStatusFor(matches, "installed");
    expect(failed).toEqual([]);
    expect(written).toEqual([file]);
    const after = parseTracker(readFileSync(file, "utf8"), file);
    expect(after.find((r) => r.name === "beta")?.status).toBe("installed");
  });

  test("a `name:`-lookalike inside a why block scalar is not treated as an entry", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-block-"));
    const file = join(dir, "tricky.yaml");
    const src = [
      "entries:",
      "  - name: alpha",
      "    install: skills/alpha",
      "    path: custom/skills/alpha",
      "    status: not-installed",
      "    why: |",
      "      Rejected in favour of:",
      "      - name: beta",
      "        status: installed",
      "  - name: omega",
      "    install: skills/omega",
      "    path: custom/skills/omega",
      "    status: not-installed",
      "",
    ].join("\n");
    writeFileSync(file, src);

    expect(writeStatus(file, "alpha", "installed")).toBe(true);
    const after = readFileSync(file, "utf8").split("\n");
    expect(at(after, 4)).toBe("    status: installed"); // alpha's real status
    expect(at(after, 8)).toBe("        status: installed"); // block scalar untouched
    expect(at(after, 12)).toBe("    status: not-installed"); // omega untouched
  });

  test("writeStatusFor reports files it could not edit instead of failing silently", () => {
    const dir = mkdtempSync(join(tmpdir(), "catalog-fail-"));
    const file = join(dir, "no-status.yaml");
    writeFileSync(file, "entries:\n  - name: alpha\n    install: skills/alpha\n    path: p\n");
    const entry: Entry = {
      name: "alpha",
      install: "skills/alpha",
      path: "p",
      source: "custom",
      status: "installed",
      why: "",
      file,
    };

    const { written, failed } = writeStatusFor([entry], "not-installed");
    expect(written).toEqual([]);
    expect(failed).toEqual([file]);
  });
});

describe("buildSingleAction", () => {
  const disk: DiskListing = { skills: ["skills/present"], rules: [] };
  const entry = (name: string, install: string): Entry => ({
    name,
    install,
    path: `custom/skills/${name}`,
    source: "custom",
    status: "not-installed",
    why: "",
    file: "f.yaml",
  });

  test("install of an absent, resolvable item plans an install", () => {
    const e = entry("alpha", "skills/alpha");
    const action = buildSingleAction("install", [e], disk, () => true, "/root");
    expect(typeof action === "string" ? action : action.op).toBe("install");
  });

  test("install of an already-present item is a keep, not a reinstall", () => {
    const e = entry("present", "skills/present");
    const action = buildSingleAction("install", [e], disk, () => true, "/root");
    expect(typeof action === "string" ? action : action.op).toBe("keep");
  });

  test("install with no resolvable source returns an error message", () => {
    const e = entry("alpha", "skills/alpha");
    const action = buildSingleAction("install", [e], disk, () => false, "/root");
    expect(action).toContain("source not found");
  });

  test("remove of an absent item is a keep", () => {
    const e = entry("alpha", "skills/alpha");
    const action = buildSingleAction("remove", [e], disk, () => true, "/root");
    expect(typeof action === "string" ? action : action.op).toBe("keep");
  });

  test("remove of a present item plans a remove", () => {
    const e = entry("present", "skills/present");
    const action = buildSingleAction("remove", [e], disk, () => true, "/root");
    expect(typeof action === "string" ? action : action.op).toBe("remove");
  });
});

describe("forName + dedup", () => {
  const one = (name: string): Entry[] =>
    parseTracker(
      `entries:\n  - name: ${JSON.stringify(name)}\n    path: "repos/x/skills/${name}"\n    install: "skills/${name}"\n    source: S\n    status: installed\n    why: |\n      w\n`,
      "f.yaml",
    );
  const rows = [...one("dup"), ...one("dup")];

  test("planner collapses duplicates", () => {
    expect(plan(rows, { skills: [], rules: [] }, () => true).filter((a) => a.op === "install")).toHaveLength(1);
  });

  test("audit counts distinct skills", () => {
    expect(countStatuses(rows).skill).toEqual({ installed: 1, notInstalled: 0 });
  });

  test("forName returns every match", () => {
    expect(forName(rows, "dup")).toHaveLength(2);
    expect(forName(rows, "nope")).toEqual([]);
  });
});

describe("identity safety", () => {
  test("rejects traversal and separators", () => {
    expect(isSafeIdentity("skills/alpha")).toBe(true);
    expect(isSafeIdentity("rules/ecc/common/coding-style.md")).toBe(true);
    expect(isSafeIdentity("skills/../evil")).toBe(false);
    expect(isSafeIdentity("a/../b")).toBe(false);
    expect(isSafeIdentity("")).toBe(false);
    expect(isSafeIdentity("rules/")).toBe(false);
  });
});

describe("executor", () => {
  function sandbox() {
    const root = mkdtempSync(join(tmpdir(), "catalog-apply-"));
    const home = mkdtempSync(join(tmpdir(), "catalog-home-"));
    mkdirSync(join(root, "repos", "x", "skills", "alpha"), { recursive: true });
    writeFileSync(join(root, "repos", "x", "skills", "alpha", "SKILL.md"), "name: alpha\n");
    return { roots: { dotclaudeRoot: root, claudeHome: home } };
  }

  const row = at(parseTracker(read("skills/uniform.yaml"), "uniform.yaml"), 0);

  test("install copies source into skills/<name>", () => {
    const { roots } = sandbox();
    applyAction({ op: "install", kind: "skill", identity: "skills/alpha", entry: row }, roots);
    expect(existsSync(join(roots.claudeHome, "skills", "alpha", "SKILL.md"))).toBe(true);
  });

  test("remove deletes skills/<name>", () => {
    const { roots } = sandbox();
    const target = join(roots.claudeHome, "skills", "alpha");
    mkdirSync(target, { recursive: true });
    writeFileSync(join(target, "SKILL.md"), "x");
    applyAction({ op: "remove", kind: "skill", identity: "skills/alpha" }, roots);
    expect(existsSync(target)).toBe(false);
  });

  test("keep and source-missing are no-ops", () => {
    const { roots } = sandbox();
    expect(applyAction({ op: "keep", kind: "skill", identity: "skills/alpha" }, roots)).toBeNull();
    expect(
      applyAction(
        { op: "source-missing", kind: "skill", identity: "skills/x", name: "x", path: "p", entry: row },
        roots,
      ),
    ).toBeNull();
  });
});
