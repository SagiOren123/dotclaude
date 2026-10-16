# Runtime Testing

Type tests prove the types; runtime tests prove the values. You need both — a type-correct function can
still compute the wrong answer. Tool: **Vitest** (the book's choice; 5.x as of October 2026).

## AAA structure

Arrange the inputs, Act by calling the code, Assert the outcome. One behavior per test.

```ts
import { test, expect } from 'vitest';

test('toSlug lowercases and hyphenates', () => {
  // Arrange
  const input = '  Hello World  ';
  // Act
  const slug = toSlug(input);
  // Assert
  expect(slug).toBe('hello-world');
});
```

## Naming — describe the behavior

The name states the expected behavior, so a failure reads as a broken promise:

```ts
test('returns undefined when the list is empty', () => {});
test('throws when the id is not found', () => {});
test('parses a discriminated union by its status field', () => {});
```

Not `test('toSlug works')` — a failing "works" tells you nothing.

## Test the branches, especially the error ones

Typed code still has runtime branches the types don't verify — an empty array, a rejected promise, a
`throw`. Cover them:

```ts
test('throws on an unknown status', () => {
  expect(() => render({ status: 'bogus' } as never)).toThrow(); // an impossible value, to hit the runtime guard
});

test('rejects when the network fails', async () => {
  await expect(load('/missing')).rejects.toThrow('404');
});
```

The `as never` there is deliberate: you are feeding an *impossible* value to test the runtime guard, so
you cast past the type on purpose (and only in the test).

## What runtime tests add over type tests

- **Values and computation** — a type says `number`, a runtime test says `42`.
- **Control flow** — which branch ran, whether the guard fired, whether cleanup happened.
- **Integration** — that two typed pieces actually work together at runtime.

Keep them side by side with `expectTypeOf` assertions ([type-tests.md](type-tests.md)) in the same file —
one module's contract, tested at both layers. See [`../templates/example.test.ts`](../templates/example.test.ts).
