import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { asInstalled, isRecord, trimmedString } from "./yaml.ts";

export interface PluginRow {
  name: string;
  installed: boolean;
}

export type ApplyPluginsResult =
  | { ok: true; line: string }
  | { ok: false; detail: string };

export function parsePluginsYaml(text: string): PluginRow[] {
  const doc = Bun.YAML.parse(text);
  if (!isRecord(doc)) return [];
  const rows = Array.isArray(doc.plugins) ? doc.plugins : [];
  return rows.filter(isRecord).map((row) => {
    const name = trimmedString(row.name);
    if (!name) throw new Error("plugin missing 'name'");
    return { name, installed: asInstalled(row.installed) };
  });
}

export function loadPluginsFile(path: string): { rows: PluginRow[]; error?: string } {
  if (!existsSync(path)) return { rows: [] };
  try {
    return { rows: parsePluginsYaml(readFileSync(path, "utf8")) };
  } catch (err) {
    return {
      rows: [],
      error: err instanceof Error ? err.message : String(err),
    };
  }
}

export function mergeEnabledPlugins(
  settings: Record<string, unknown>,
  plugins: Array<{ name: string; installed: boolean }>,
): Record<string, unknown> {
  const enabledPlugins: Record<string, unknown> = isRecord(settings.enabledPlugins)
    ? { ...settings.enabledPlugins }
    : {};
  for (const row of plugins) {
    enabledPlugins[row.name] = row.installed;
  }
  return { ...settings, enabledPlugins };
}

export function applyEnabledPlugins(
  settingsPath: string,
  plugins: Array<{ name: string; installed: boolean }>,
): ApplyPluginsResult {
  if (!existsSync(settingsPath)) return { ok: false, detail: "missing" };
  let settings: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(readFileSync(settingsPath, "utf8"));
    if (!isRecord(parsed)) return { ok: false, detail: "not an object" };
    settings = parsed;
  } catch (err) {
    return { ok: false, detail: err instanceof Error ? err.message : String(err) };
  }
  const merged = mergeEnabledPlugins(settings, plugins);
  writeFileSync(settingsPath, `${JSON.stringify(merged, null, 2)}\n`);
  const enabled = plugins.filter((r) => r.installed).length;
  return { ok: true, line: `enabledPlugins: updated ${plugins.length} rows (${enabled} true)` };
}

export function auditCursorPlugins(cursorHome: string, plugins: PluginRow[]): string[] {
  const cacheRoot = join(cursorHome, "plugins", "cache", "cursor-public");
  const lines: string[] = [];
  for (const plugin of plugins) {
    const cached = existsSync(join(cacheRoot, plugin.name));
    if (plugin.installed && cached) {
      lines.push(`plugin ${plugin.name}: ok (cached)`);
    } else if (plugin.installed && !cached) {
      lines.push(`! plugin ${plugin.name}: wanted — enable in Cursor UI`);
    } else if (!plugin.installed && cached) {
      lines.push(`? plugin ${plugin.name}: cached but wishlist false`);
    } else {
      lines.push(`plugin ${plugin.name}: off`);
    }
  }
  return lines;
}
