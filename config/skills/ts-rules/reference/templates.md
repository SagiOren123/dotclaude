# Templates

## result.ts

```ts
export type Ok<T> = { readonly ok: true; readonly value: T };
export type Err<E> = { readonly ok: false; readonly error: E };
export type Result<T, E> = Ok<T> | Err<E>;

export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

// A schema or codec library: E is the list of everything wrong with the input.
export type Path = readonly (string | number)[];
export type ErrorCode =
  | 'invalid_type'
  | 'too_small'
  | 'too_big'
  | 'invalid_literal'
  | 'unrecognized_keys'
  | 'invalid_union'
  | 'custom';
export type ValidationError = {
  readonly path: Path;
  readonly code: ErrorCode;
  readonly message: string;
};
export type ParseResult<T> = Result<T, readonly ValidationError[]>;
```

## example.test.ts

One module tested at both layers. `tsc --noEmit` checks the `expectTypeOf` and `@ts-expect-error` lines (the tsconfig must include this file); `vitest run` runs the runtime tests.

```ts
import { test, expect, expectTypeOf } from 'vitest';

const ROLES = ['admin', 'editor', 'viewer'] as const;
type Role = (typeof ROLES)[number];

function isRole(value: string): value is Role {
  // Widen to readonly string[] so includes() accepts any string; safe, it only reads.
  return (ROLES as readonly string[]).includes(value);
}

function parseId(raw: `user_${string}`): string {
  return raw.slice('user_'.length);
}

test('isRole accepts a known role and rejects an unknown one', () => {
  expect(isRole('admin')).toBe(true);
  expect(isRole('superuser')).toBe(false);
});

test('Role is exactly the three-member union', () => {
  expectTypeOf<Role>().toEqualTypeOf<'admin' | 'editor' | 'viewer'>();
});

test('isRole narrows to Role', () => {
  const value: string = 'admin';
  if (isRole(value)) expectTypeOf(value).toEqualTypeOf<Role>();
});

test('parseId returns string, never any', () => {
  expect(parseId('user_42')).toBe('42');
  expectTypeOf(parseId).returns.toEqualTypeOf<string>();
  expectTypeOf(parseId).returns.not.toBeAny();
});

// Type errors that must never run: tsc checks these lines, Vitest never calls them.
function _typeRejections() {
  // @ts-expect-error — parseId requires a `user_${string}` template literal
  parseId('order_1');

  // @ts-expect-error — a number is not a valid id
  parseId(42);
}
void _typeRejections;
```
