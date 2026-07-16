# Unions, Literals, and Narrowing

Total TypeScript ch 5; Handbook "Narrowing". The core skill of applied TypeScript: describe a value
as the set of shapes it can actually take, then let control flow prove which one you hold.

## Literal and union types

A **literal type** is a single value as a type: `'GET'`, `200`, `true`. A **union** is "one of
these": `'GET' | 'POST' | 'PUT'`. Together they replace loose primitives with the exact set:

```ts
type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'; // not `string`
function request(method: Method, url: string): void {}
request('PATCH', '/x'); // error at the call, not at runtime
```

## Wide vs narrow

`string` is wide (every string); `'GET'` is narrow (one). Unions are wider than their members. Prefer
the narrowest type that still admits every legal value — it moves errors from runtime to compile time.

## Every way to narrow

Control-flow analysis narrows a union as you test it. Use the guard, do not assert past it.

| Guard | Narrows |
|---|---|
| `typeof x === 'string'` | primitives |
| truthiness (`if (x)`) | removes `null`/`undefined`/`0`/`''` |
| `x === 'GET'` | to a literal member |
| `'kind' in x` | object unions by property presence |
| `x instanceof Error` | class instances |
| a **discriminant** (`x.status === 'ok'`) | discriminated unions — the cleanest |
| a **type predicate** `isUser(x): x is User` | anything, via a function |
| an **assertion function** `assertIsUser(x): asserts x is User` | anything, by throwing |

```ts
function len(x: string | string[]): number {
  if (typeof x === 'string') return x.length; // x: string here
  return x.length;                             // x: string[] here
}
```

## Discriminated unions — the pattern to reach for first

Give every member of a union a common **literal** property (the discriminant). Testing it narrows the
whole object, and each variant carries exactly the fields that variant needs — so illegal states
cannot be written.

```ts
type Result =
  | { status: 'ok'; data: Data }       // data only exists when ok
  | { status: 'error'; error: Error }; // error only exists when error

function render(r: Result) {
  if (r.status === 'ok') return r.data;   // r.error does not exist here
  return r.error.message;                 // r.data does not exist here
}
```

This is the antidote to "boolean soup" — `{ isLoading, isError, data, error }` allows
`isLoading && isError`, a state your UI never wants. One `status` union forbids it by construction.

For a **schema DSL** `discriminatedUnion(key, variants)`, prefer indexing variants by the literal
discriminant (a `Map` / record) over try-each parsing — clearer errors and less work. Still keep
an exhaustive `never` fallback for unknown tags.

## `unknown` and `never` — the two ends

- **`unknown`** is the widest type: everything is assignable *to* it, nothing is assignable *from* it
  until narrowed. The safe top type for untyped input (contrast `any`, which is not safe).
- **`never`** is the empty type: no value has it. It is what a fully-narrowed union becomes, and the
  tool for **exhaustiveness**:

```ts
function assertNever(x: never): never {
  throw new Error(`Unhandled: ${JSON.stringify(x)}`);
}
switch (r.status) {
  case 'ok': /* … */ break;
  case 'error': /* … */ break;
  default: assertNever(r); // adding a new status makes this a compile error
}
```

The `assertNever`/`const _: never = x` line is how a new union member becomes a build failure at
every place that must handle it — free coverage.
