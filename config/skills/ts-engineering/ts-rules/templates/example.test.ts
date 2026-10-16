// A Vitest file testing one small module at BOTH layers:
//   - runtime behavior with `expect`
//   - the types with `expectTypeOf` and `@ts-expect-error`
//
// Run:  tsc --noEmit (checks every expectTypeOf and @ts-expect-error; the tsconfig must include this file)
//       vitest run   (runtime tests; `vitest --typecheck` would skip this file — it checks *.test-d.ts)

import { test, expect, expectTypeOf } from 'vitest';

// ── module under test ──────────────────────────────────────────────
const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = (typeof ROLES)[number]; // 'admin' | 'editor' | 'viewer'

function isRole(value: string): value is Role {
  // Widen to readonly string[] so includes() accepts any string; safe, it only reads.
  return (ROLES as readonly string[]).includes(value);
}

function parseId(raw: `user_${string}`): string {
  return raw.slice('user_'.length);
}
// ───────────────────────────────────────────────────────────────────

// ── runtime: does it produce the right value? ──────────────────────
test('isRole accepts a known role', () => {
  expect(isRole('admin')).toBe(true);
});

test('isRole rejects an unknown role', () => {
  expect(isRole('superuser')).toBe(false);
});

test('parseId strips the prefix', () => {
  expect(parseId('user_42')).toBe('42');
});

// ── type level: does it produce the right TYPE? ────────────────────
test('Role is exactly the three-member union', () => {
  expectTypeOf<Role>().toEqualTypeOf<'admin' | 'editor' | 'viewer'>();
});

test('isRole narrows to Role', () => {
  const value: string = 'admin';
  if (isRole(value)) {
    expectTypeOf(value).toEqualTypeOf<Role>();
  }
});

test('parseId signature is string -> string, never any', () => {
  expectTypeOf(parseId).returns.toEqualTypeOf<string>();
  expectTypeOf(parseId).returns.not.toBeAny(); // guard against an accidental `any`
});

// ── type level: does it REJECT misuse? ─────────────────────────────
// These must be TYPE errors but must never RUN: @ts-expect-error suppresses only
// the type error — at runtime the call still executes (parseId(42) would throw).
// Keep them in a never-called function so tsc still checks them, Vitest never runs them.
function _typeRejections() {
  // @ts-expect-error — parseId requires a `user_${string}` template literal
  parseId('order_1');

  // @ts-expect-error — a number is not a valid id
  parseId(42);
}
void _typeRejections; // read once so noUnusedLocals passes; still never called
