export const trimmedString = (v: unknown): string => (typeof v === "string" ? v.trim() : "");
export const asInstalled = (v: unknown): boolean => v === true;
export const isRecord = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);
