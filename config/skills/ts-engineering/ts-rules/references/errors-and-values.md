# Errors and values

Practices carried over from Rust, where the compiler enforces them. TypeScript only enforces them if the types are written to: failures are values, raw input is parsed once, and data a function was handed is never changed.

## Expected failure is a `Result`

A function that can fail for a reason its caller should handle (bad input, a missing file, not found, a conflict) returns `Result<T, E>` from [`../templates/result.ts`](../templates/result.ts).

```ts
type LoadError =
  | { readonly kind: 'not_found'; readonly path: string }
  | { readonly kind: 'parse'; readonly path: string; readonly line: number };

function loadOrders(path: string, text: string): Result<readonly Order[], LoadError> { … }
```

- **`E` is a closed union of tagged errors**, so the caller matches every `kind` and a new one is a compile error at each `switch` ([types.md](types.md#discriminated-unions-and-never)). A free-form `string` or an `Error` subclass tree belongs only at the top of a program, where the error is printed and not handled.
- **`throw` is for bugs**: a broken invariant, an impossible branch, a literal that must parse. That is Rust's `panic!`.
- **Propagate with an early return**, the way Rust uses `?`:

  ```ts
  const orders = loadOrders(path, text);
  if (!orders.ok) return orders;
  ```

  Re-wrap the error with context when it crosses I/O, so the message names what failed (`{ kind: 'io'; path, cause }`).
- **Convert a third-party throw at the call site.** Wrap the one call in `try`/`catch`, narrow the caught `unknown`, and return an `err(...)`. Keep the `try` small: one wide `try` around a whole function also catches your own bugs and reports them as expected failures.
- **Async failure is `Promise<Result<T, E>>`.** A rejected promise means a bug, as `throw` does.
- **Unused `Result`s and `Promise`s**: the Gate's `no-floating-promises` checks the promise half; Review checks the `Result` half.

## Parse, don't validate

Untrusted input (JSON, env, argv, files, network) enters as `unknown` and is parsed **once**, at the boundary, into a domain type: either a schema or a hand-written parser that returns `Result`. With a schema (Zod, Valibot), the type is derived from it (`z.infer<typeof User>`), never written beside it. Code past the boundary takes the parsed type and does not check again.

- **A value with an invariant is a brand** (`Port`, `Sku`, `NonEmptyString`). Its parse function is the only place that creates one ([types.md](types.md#brands-for-nominal-ids)). The `as Port` inside that function, after the check, is the one routine cast. Write the invariant in a comment beside it.
- **Map untrusted keys with `Map` or `Object.hasOwn`.** A lookup such as `discounts[sku]` on a plain object returns `Object.prototype` members for keys like `constructor` or `toString`.

## Numbers from outside

- **Check integers with `Number.isSafeInteger` plus a range check.** `typeof x === 'number'` accepts `NaN`, `Infinity` and `1.5`. Treat each of those as a parse error.
- **Parse digit strings with a pattern (`/^\d+$/`), then convert and range-check.** Every shortcut accepts input it should reject:

  ```ts
  ['11', '5', '10'].map(parseInt); // [11, NaN, 2] — map passes the index as the radix
  parseInt('12 dwarves');          // 12 — trailing characters ignored
  Number(''); Number(' ');         // 0, 0 — blank input parses
  ```

  `Number(s)` and `+s` also accept `' 3'`, `'1e2'` and `'0x10'`.
- **Use `bigint` once a value can pass 2^53.** That covers money totals, products of untrusted values, and anything with "exact" in the spec. Intermediate doubles round silently, and most inputs still come out right, so tests rarely catch it: `Math.floor(9007199254717234 * 96 / 100)` is `8646911284528545`, the exact answer is `…544`. Convert back to `number` only after a range check.

## Key order from outside

```ts
const doc = JSON.parse('{"b": 1, "10": 2}');
Object.keys(doc); // ['10', 'b'] — integer-like keys enumerate first, ascending
```

`Object.keys`, `Object.entries` and `for…in` list integer-like keys (`"10"`, `"5"`) before every other key, whatever order the source had. A spec that says "report keys in input order" breaks only on inputs with numeric-looking keys, so tests built from typical keys pass. When order matters, recover it from the source text (a small scanner over the validated JSON), or keep the data as an array of entries. A `Map` keeps insertion order for every key, but `JSON.parse` has already reordered the object it would be built from.

## Ownership: borrow arguments, return new values

- **A function does not mutate an argument.** It returns a new value. In-place mutation is fine for a local the function created itself.
- **State changes return the next state.** A reducer is `(state, event) => state`, built with spread. An event that changes nothing returns the same object (`===`), so callers can compare cheaply.
- **Make the type say it:** `readonly` fields, `readonly T[]` and `ReadonlyMap` parameters, `as const` tables. Mutability is opt-in and local. `Readonly<T>` is shallow ([generics.md](generics.md#utility-types)).

## Arguments that pick behaviour

- **Use a union of literals, not a `boolean` flag**: `mode: 'overwrite' | 'append'`, not `overwrite: boolean`. The call site reads as words (`write(path, data, 'append')`), and a third mode is a union member, not a second boolean.

## One absent value

- **`undefined` means absent**: `?:` for an optional property, `T | undefined` for a value that may be missing. Accept `null` only where an external format forces it (JSON, a DOM API), and turn it into `undefined` at the boundary.
