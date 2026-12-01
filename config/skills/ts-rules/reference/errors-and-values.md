# Errors and values

## Result

```ts
type LoadError =
  | { readonly kind: 'not_found'; readonly path: string }
  | { readonly kind: 'parse'; readonly path: string; readonly line: number };

function loadOrders(path: string, text: string): Result<readonly Order[], LoadError> { … }

const orders = loadOrders(path, text);
if (!orders.ok) return orders; // Rust's `?`
```

- A closed `E` makes the caller match every `kind`, and a new one a compile error at each `switch`. A free-form `string` or an `Error` tree belongs only at the top of a program, where the error is printed and not handled.
- `throw` is Rust's `panic!`: a broken invariant, an impossible branch, a literal that must parse.
- Re-wrap with context when the error crosses I/O (`{ kind: 'io'; path, cause }`).
- A `try` around a whole function catches your own bugs too, and reports them as expected failures.
- Async failure is `Promise<Result<T, E>>`; a rejected promise means a bug.
- The Gate's `no-floating-promises` checks the `Promise` half of "every value used"; Review checks the `Result` half.

## Parse, don't validate

Untrusted input (JSON, env, argv, files, network) enters as `unknown` and is parsed once into a domain type, by a schema or a hand-written parser that returns `Result`. With a schema (Zod, Valibot), the type is derived from it (`z.infer<typeof User>`), never written beside it. The `as` that brands a value inside its parse function, after the check, is the one routine cast; write the invariant beside it. A lookup like `discounts[sku]` on a plain object returns `Object.prototype` members for keys like `constructor`: use `Map` or `Object.hasOwn`.

## Numbers from outside

```ts
['11', '5', '10'].map(parseInt); // [11, NaN, 2] — map passes the index as the radix
parseInt('12 dwarves');          // 12
Number(''); Number(' ');         // 0, 0
```

`Number(s)` and `+s` also accept `' 3'`, `'1e2'` and `'0x10'`; `typeof x === 'number'` accepts `NaN`, `Infinity` and `1.5`. Match `/^\d+$/` first, then convert and range-check. Past 2^53 doubles round silently and most inputs still come out right: `Math.floor(9007199254717234 * 96 / 100)` is `…545`, the exact answer `…544`. Use `bigint`, converting back only after a range check.

## Key order from outside

```ts
Object.keys(JSON.parse('{"b": 1, "10": 2}')); // ['10', 'b']
```

Integer-like keys enumerate first, ascending, so "report keys in input order" breaks only on numeric-looking keys, and tests built from typical keys pass. Recover the order from the source text (a small scanner over the validated JSON) or keep an array of entries. A `Map` keeps insertion order, but `JSON.parse` has already reordered the object it would be built from.

## Ownership, flags, absence

- Mutating a local the function created is fine. A reducer is `(state, event) => state`; returning the same object (`===`) for an event that changes nothing lets callers compare cheaply. `Readonly<T>` is shallow.
- With a literal union, `write(path, data, 'append')` reads as words, and a third mode is one more union member, not a second boolean.
- External formats that force `null`: JSON, DOM APIs.
