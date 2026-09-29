import { describe, expect, test } from "bun:test";

import { mergeEnabledPlugins, parsePluginsYaml } from "./plugins-yaml.ts";

describe("parsePluginsYaml", () => {
  test("parses plugin rows", () => {
    const rows = parsePluginsYaml(`
plugins:
  - name: figma
    installed: true
    claude_plugin: figma@claude-plugins-official
    prefer: cursor
  - name: slack
    installed: false
`);
    expect(rows).toEqual([
      { name: "figma", installed: true },
      { name: "slack", installed: false },
    ]);
  });
});

describe("mergeEnabledPlugins", () => {
  test("updates listed plugins only", () => {
    const merged = mergeEnabledPlugins(
      { enabledPlugins: { "hookify@claude-plugins-official": true, other: true } },
      [{ name: "figma@claude-plugins-official", installed: false }],
    );
    expect(merged.enabledPlugins).toEqual({
      "hookify@claude-plugins-official": true,
      other: true,
      "figma@claude-plugins-official": false,
    });
  });
});
