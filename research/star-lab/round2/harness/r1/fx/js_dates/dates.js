// Format a Date as YYYY-MM-DD (UTC).
export function isoDay(d) {
  return `${d.getUTCFullYear()}-${d.getUTCMonth()}-${d.getUTCDate()}`;
}
// Whole days from a to b (UTC), negative if b is before a.
export function daysBetween(a, b) {
  return Math.abs(Math.round((b - a) / 86400000));
}
