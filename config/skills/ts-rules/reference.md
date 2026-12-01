# ts-rules reference

The reasons and worked cases behind each SKILL.md section, under the same headings.

## Types

### Annotate the boundary, infer the interior

Annotate function parameters, exported return types and exported values: a change inside a function that alters its return type then fails *in the function*, not at every call site. Locals assigned once, short internal returns and callback parameters the context types (`['a', 'bb'].map((s) => s.length)`) are left to inference; an annotation that restates inference is kept in sync by hand. Two interior cases where a return annotation pays: a recursive function, and a union you want enforced so a forgotten branch fails in the function instead of widening the union.

### `any` vs `unknown`

`any` untypes the value and everything derived from it, so one `any` at a boundary untypes every consumer:

```ts
async function load(): Promise<any> { return fetch('/api/user').then((r) => r.json()); }
(await load()).emial; // no error
```

`unknown` accepts anything and allows nothing until narrowed: the type for `JSON.parse`, `catch` variables, and any third-party value typed `any`. Parse it at the boundary ([Errors and values](#errors-and-values)).

### Narrow types, and unions over booleans

The narrowest type that admits every legal value: `type Method = 'GET' | 'POST' | 'PUT' | 'DELETE'`, not `string`, so `request('PATCH', '/x')` fails at the call. Each variant of the union carries only its own fields. Exhaustiveness check in the default branch: `const _: never = state` (or an `assertNever(x: never): never` helper), so a new member is a compile error everywhere it must be handled.

### Brands

```ts
type Brand<T, B extends string> = T & { readonly __brand: B };
type UserId = Brand<string, 'UserId'>;
type OrderId = Brand<string, 'OrderId'>;
declare function charge(order: OrderId): void;
declare const userId: UserId;
// @ts-expect-error — UserId is not OrderId
charge(userId);
```

A plain alias (`type UserId = string`) or a JSDoc tag is erased and stops nothing. Use one shared `Brand` helper.

### Constructive types

Build the type from parts that are all legal, instead of a loose type plus a check every caller repeats:

```ts
type NonEmpty<T> = [T, ...T[]];
const isNonEmpty = <T>(xs: T[]): xs is NonEmpty<T> => xs.length > 0;

function newestSession(sessions: NonEmpty<Session>): Session {
  return sessions[0]; // no `!`, no "never happens" throw
}

type TimeRange = { start: Date; durationMs: number }; // end before start cannot be written; durationMs >= 0 is still checked at parse
type Pairs<T> = [T, T][];                              // even length by construction
```

Strengthen only where the loose type forces a lie at a use site: a `!`, `xs[0] as T`, or a throw that "should never happen". `sum(xs: number[])` stays `number[]`, because every operation on it is total. Weakening the result (`Session | undefined`) is the other honest signature.

### Object shapes

- `interface` declaration-merges: two `interface Foo` in scope combine, which augmenting a library type wants and an accidental duplicate does not. `type` cannot be reopened.
- `interface B extends A` reports a conflicting property at the declaration; `A & B` silently makes it `never`, which surfaces later and further away.
- `a?: string` may be omitted; `a: string | undefined` must be present. Under `exactOptionalPropertyTypes`, `a?: string` also rejects an explicit `undefined`.

### The weird parts

Name the error before reaching for `as`:

- **Excess property check.** Only a *fresh* object literal assigned directly rejects extra keys; the same object through a variable passes. `as` silences the typo-catcher. A real extra key means the type should be wider.
- **`Object.keys(obj)` is `string[]`**, because `obj` may carry extra keys at runtime. Narrowing it to `keyof T` is genuinely unsound: when you narrow it, use a commented cast or a helper.
- **Evolving `any`.** `let x;` or `const xs = []` follows each write, so a stray assignment changes the type without an error. Annotate or initialize.
- **Type vs value.** "X refers to a value but is being used as a type": the worlds were mixed; `typeof v` crosses from value to type. A `class` or `enum` is both.
- **`this`.** A callback type with no `this` parameter checks nothing: bind or wrap in an arrow. Type a `this`-dependent function with an explicit `this` parameter.
- **`void` is loose on purpose.** `() => void` may return a value callers must not read; that is why `arr.forEach((x) => list.push(x))` compiles. Leave it as `void`: `() => undefined` would reject those callbacks.
- **Literal widening.** `const obj = { method: 'GET' }` widens `method` to `string`; `as const` freezes the whole literal.

## Errors and values

### Result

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

### Parse, don't validate

Untrusted input (JSON, env, argv, files, network) enters as `unknown` and is parsed once into a domain type, by a schema or a hand-written parser that returns `Result`. With a schema (Zod, Valibot), the type is derived from it (`z.infer<typeof User>`), never written beside it. The `as` that brands a value inside its parse function, after the check, is the one routine cast; write the invariant beside it. A lookup like `discounts[sku]` on a plain object returns `Object.prototype` members for keys like `constructor`: use `Map` or `Object.hasOwn`.

### Numbers from outside

```ts
['11', '5', '10'].map(parseInt); // [11, NaN, 2] — map passes the index as the radix
parseInt('12 dwarves');          // 12
Number(''); Number(' ');         // 0, 0
```

`Number(s)` and `+s` also accept `' 3'`, `'1e2'` and `'0x10'`; `typeof x === 'number'` accepts `NaN`, `Infinity` and `1.5`. Match `/^\d+$/` first, then convert and range-check. Past 2^53 doubles round silently and most inputs still come out right: `Math.floor(9007199254717234 * 96 / 100)` is `…545`, the exact answer `…544`. Use `bigint`, converting back only after a range check.

### Key order from outside

```ts
Object.keys(JSON.parse('{"b": 1, "10": 2}')); // ['10', 'b']
```

Integer-like keys enumerate first, ascending, so "report keys in input order" breaks only on numeric-looking keys, and tests built from typical keys pass. Recover the order from the source text (a small scanner over the validated JSON) or keep an array of entries. A `Map` keeps insertion order, but `JSON.parse` has already reordered the object it would be built from.

### Ownership, flags, absence

- Mutating a local the function created is fine. A reducer is `(state, event) => state`; returning the same object (`===`) for an event that changes nothing lets callers compare cheaply. `Readonly<T>` is shallow.
- With a literal union, `write(path, data, 'append')` reads as words, and a third mode is one more union member, not a second boolean.
- External formats that force `null`: JSON, DOM APIs.

## Generics and derived types

```ts
function first<T>(arr: readonly T[]): T | undefined { return arr[0]; } // T links argument to return
function log<T>(x: T): void {}                                         // T used once: take `unknown`
function pluck<T, K extends keyof T>(obj: T, key: K): T[K] { return obj[key]; }
function memo<F extends (...args: any[]) => any>(fn: F): F { … }       // accepts any function, returns the caller's type
```

- A well-designed generic is called without type arguments; passing `<T>` by hand usually means the API fights its callers.
- Derive when two types must change together (`type Role = (typeof ROLES)[number]`, `Awaited<ReturnType<typeof load>>`). The usual contract that must not move: an external API shape. Prefer `interface B extends A` over `Pick<A, …>` for a named, stable shape: rename and find-references follow `extends`.
- **`Omit` does not check its keys** (`K extends keyof any`): `Omit<User, 'pasword'>` omits nothing and ships the field. Use `Pick`, or `StrictOmit<T, K extends keyof T> = Omit<T, K>`.
- `Partial` is shallow. A `Partial<T>` parameter lets every field be missing: `Pick`/`Required` when only some are optional.
- Key remapping drops a key when the `as` clause returns `never`. Distribution is why `Exclude<'a' | 'b', 'a'>` is `'b'`.

## Assertions

| Tool | Checks the value? | Resulting type |
|---|---|---|
| `const x: T = v` | yes | `T` |
| `v satisfies T` | yes | the narrow inferred type of `v` |
| `v as const satisfies T` | yes | the frozen, deeply `readonly` literal type |
| `v as T` | **no** | `T`, asserted |

- `satisfies` on a `let` or an empty seed is wrong: `let s = 'idle' satisfies Status` is `string`, so `s = 'bogus'` compiles; `[] satisfies Item[]` is `never[]`.
- An annotation widens what you read later: `const routes: Record<string, string> = { home: '/' }` lets `routes.hom` pass.
- `as const satisfies T`, never `satisfies T as const`. Bare `satisfies` keeps a literal only where the contextual type is a union containing it (`auth: true` against `boolean`); against bare `string`/`number` it widens.
- A justified `as`: a DOM element whose tag you control (`getElementById('c') as HTMLCanvasElement`), or `unknown` after your own runtime check. `JSON.parse(raw) as User` checks nothing and crashes later.
- `as any` is an off switch for the whole expression. Keep an `as unknown as T` inside one function at the unsound boundary it crosses.
- `items.find(...)!` crashes when nothing matches: handle the miss. A justified `!`: `document.getElementById('root')! // mounted in index.html`.
- `@ts-expect-error` errors once its cause is fixed ("Unused '@ts-expect-error' directive"), forcing its removal; `@ts-ignore` stays and silently hides the next error on that line. `@ts-nocheck` turns off the whole file. The directive is satisfied by any error on its line, so it over-matches; the only legitimate use is a deliberate type error in a test. In source, a runtime invariant the types cannot express or a dependency's wrong types gets an `as` on the one expression, with a comment (link the upstream issue), which keeps every other error on the line visible. Not legitimate: an error you don't understand. Reproduce it in a scratch file and name it ([The weird parts](#the-weird-parts)).

## Config and modules

### The base

```jsonc
{
  "compilerOptions": {
    "skipLibCheck": true,
    "target": "es2022",
    "resolveJsonModule": true,
    "moduleDetection": "force",   // every file is a module
    "verbatimModuleSyntax": true, // force `import type`; predictable emit; implies isolatedModules

    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noImplicitOverride": true,
    "noImplicitReturns": true,
    "noFallthroughCasesInSwitch": true
  }
}
```

Then add the blocks below that apply, deleting nothing from the strictness lines. No `esModuleInterop` (always on in 7.0), no `allowJs` unless importing `.js` source, no `dom.iterable` (empty; `dom` includes it).

- **`strict`** is the default and a bundle (`noImplicitAny`, `strictNullChecks`, `strictFunctionTypes`, `strictBindCallApply`, `strictPropertyInitialization`, `strictBuiltinIteratorReturn`, `noImplicitThis`, `useUnknownInCatchVariables`); write it anyway. `alwaysStrict` can't be turned off; leave `noUncheckedSideEffectImports` at its `true` default.
- **What `strict` leaves off, mandatory here:** `noUncheckedIndexedAccess` (without it `arr[0]` is `T` on an empty array), `noImplicitOverride`, `noImplicitReturns`, `noFallthroughCasesInSwitch`.
- **Project-dependent:** `exactOptionalPropertyTypes` (some libraries' types fight it; adopt deliberately). Leave `noUnusedLocals`/`noUnusedParameters` off where Oxlint runs: they duplicate `no-unused-vars` and block work-in-progress builds.
- **Who emits?** Set `module` explicitly; left out, it falls to `esnext`, which names no runtime. `tsc` emits for Node: `{ "module": "nodenext", "rootDir": "src", "outDir": "dist" }`. Without `"type": "module"` a `.ts` file is CommonJS and `verbatimModuleSyntax` rejects its `import`s (TS1295), and a missing `rootDir` gives TS5011 and `dist/src/`. A bundler emits: `{ "module": "preserve", "noEmit": true }`. One emitter, never both.
- **Stripping runtime** (Node type stripping, esbuild erase): `"erasableSyntaxOnly": true`, which rejects `enum`, runtime `namespace`, and constructor parameter properties.
- **`types`:** list `["node"]` up front, and add `"vitest/globals"` only if tests use globals. `["*"]` loads every `@types` package.
- **`lib`:** `["es2022", "dom"]` in a browser, `["es2022"]` elsewhere, aligned with `target`.
- **Library:** `declaration` and `isolatedDeclarations` (exports need annotations the `.d.ts` can copy); in a monorepo also `composite`, `declarationMap`.
- **Multiple configs:** `extends` a shared base; a `tsconfig.build.json` for emit beside `tsconfig.json` for type-checking. The type-check config includes the tests.
- **Rejected in 7.0:** `baseUrl`, `moduleResolution: node10` and the other removed options, each named in the error. Replace `baseUrl` + `paths` with `paths` alone or package `imports`.

### ES module syntax only

`import fizz from './foo'` binds whatever the default export is, under any name, so a rename upstream goes unnoticed. `export default` only where a tool requires it (`vite.config.ts`). No `namespace`, `import x = require()` or `/// <reference path>` in new code; `declare global` and `declare module` stay legal for augmenting third-party types.

### Verify

```bash
tsc --noEmit       # clean under the config
tsc --showConfig   # every `extends` merged in: shows why a flag "isn't taking effect"
```

```ts
const arr: string[] = [];
arr[0].toUpperCase(); // MUST error — else noUncheckedIndexedAccess is missing
```

Done when both commands pass, `--showConfig` shows every line of the base, the probe errors, and each block above that applies holds.

## Typed libraries

When callers write `Infer<typeof schema>` and build on it, the inferred type is the product. The schema value is the source; the type is derived from it.

```ts
interface Schema<T> { parse(input: unknown): ParseResult<T> }
type Infer<S> = S extends Schema<infer T> ? T : never;

// Keys whose output includes undefined become optional properties, so callers can omit them.
type Shape = Readonly<Record<string, Schema<unknown>>>;
type Prettify<T> = { [K in keyof T]: T[K] } & {};
type InferShape<S extends Shape> = Prettify<
  { [K in keyof S as undefined extends Infer<S[K]> ? never : K]: Infer<S[K]> } &
  { [K in keyof S as undefined extends Infer<S[K]> ? K : never]?: Exclude<Infer<S[K]>, undefined> }
>;
```

- A `brand()` combinator returns `Schema<Brand<T, B>>` after validating, so the brand is earned, not cast.
- `parse` throws only for bugs; `ParseResult<T>` is in [result.ts](#resultts).
- A public function takes at most two required positional parameters; the rest go in one options object.
- `discriminatedUnion(key, variants)` indexes variants by their literal tag instead of trying each parser, with a `never` fallback.
- Split the source by constructor family (`schema.ts` for `Schema`/`Infer`/`Brand`/`InferShape`, `primitives.ts`, `object.ts`, `combinators.ts`, `errors.ts`/`result.ts`). The usual failure is extracting a 25-line `errors.ts` and leaving `schema.ts` at 400+ lines. `index.ts` exports the public API only, and every type named in an exported signature is exported too.
- Before release, run `tsd` on the built `.d.ts`, then `npx publint` and `npx @arethetypeswrong/cli --pack . --profile esm-only` on the package; both pack it first and catch broken `exports` and type resolution that `tsd` never sees. `esm-only` skips the `node10` resolution TS 7 removed. attw packs with npm only: under pnpm or yarn, pack first and pass the tarball.

### Done when

- `Infer<typeof schema>` is precise: no `any`, no `unknown` where a shape was declared (pinned with `.not.toBeAny()`).
- Optional keys are inferred as `?: T`, not a required `T | undefined`.
- `parse` returns `ParseResult<T>` with a closed `ErrorCode`.
- The public types are pinned by type-level tests, rejections included.
- The source is split by constructor family, and `index.ts` exports the public API only.

## Testing

### Which checker runs them

`vitest run` never fails a wrong `expectTypeOf`, and `vitest --typecheck` checks only `*.test-d.ts` by default, so a wrong `expectTypeOf` in a `.test.ts` passes `vitest run --typecheck` and fails only `tsc`. Either `tsc --noEmit` covers the test files (the default here), or type tests live in `*.test-d.ts` and CI runs `vitest --typecheck`.

### Matchers

```ts
expectTypeOf(value).toEqualTypeOf<Expected>();          // exact, both directions
expectTypeOf(fn).parameter(0).toEqualTypeOf<string>();
expectTypeOf(fn).returns.toEqualTypeOf<number>();
expectTypeOf(result).not.toBeAny();
```

`toMatchTypeOf` is deprecated in favour of `toExtend` (or `toMatchObjectType` for object shapes). `toExtend` is an assignability check, and `any` is assignable to everything: `expectTypeOf(x as any).toExtend<string>()` passes and tests nothing. `toExtend<unknown>()` passes for every `x`. Break the type once and watch the test go red. Assert the type a consumer uses, not a mapped type's intermediate shape.

### Rejections and runtime

`@ts-expect-error` is satisfied by *any* error on the next line, so a typo'd function name passes too: keep one call per directive, whose only possible error is the one its reason names. It suppresses only the type error, so at a test file's top level the bad call would also run; that is why rejections sit in a never-called function. If a refactor widens a parameter, the directive turns red: update the test, never switch to `@ts-ignore`.

Runtime tests cover the branches types don't verify: an empty array, an `Err`, a guard that throws on a bug.

```ts
expect(findUser(users, 'u_404')).toEqual({ ok: false, error: { kind: 'not_found', id: 'u_404' } });
expect(() => render({ status: 'bogus' } as never)).toThrow(); // impossible value, to reach the bug guard
```

Without Vitest, `expect-type` provides the same `expectTypeOf`.

## Sources

| Question | Authority |
|---|---|
| Language semantics (what a type means, how narrowing works) | TypeScript Handbook, <https://www.typescriptlang.org/docs/handbook/intro.html> |
| A flag's effect and default | TSConfig Reference, <https://www.typescriptlang.org/tsconfig> |
| Which version added, changed or removed it (6.0 moved `strict`, `module`, `target` and `types` defaults; 7.0 removed what 6.0 deprecated) | Release notes, <https://www.typescriptlang.org/docs/handbook/release-notes/overview.html> |
| A utility type's edge case | its definition in `lib.es5.d.ts` |
| `expectTypeOf` matchers, which files `--typecheck` checks | <https://vitest.dev/api/expect-typeof> |
| Applied idiom | *Total TypeScript: The Essentials* (Pocock), paired with the Handbook mechanism behind it |

When unsure of a language rule, reproduce it in a scratch file under the base config before stating it.

## Templates

### result.ts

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

### example.test.ts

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
