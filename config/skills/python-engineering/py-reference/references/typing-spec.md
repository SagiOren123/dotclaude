# The typing specification and the `typing` constructs

The **typing specification** (<https://typing.python.org/en/latest/spec/>) is the consolidated,
authoritative reference for Python's static type system — the rules every conforming checker (mypy,
pyright, ty) follows. It supersedes the older "read the individual PEP" approach. The `typing` module
docs (<https://docs.python.org/3/library/typing.html>) are the API surface for the constructs below.

## The constructs, and what each is for

| Construct | For | Notes |
|---|---|---|
| `X \| Y`, `X \| None` | Unions and optionals | PEP 604. Prefer over `Optional[X]`/`Union[X, Y]`. |
| `list[int]`, `dict[str, V]` | Built-in generics | PEP 585. Never `typing.List`/`typing.Dict`. |
| `class C[T]`, `def f[T]`, `type A[T]` | Declaring generics | PEP 695, 3.12+. Scoped params, inferred variance. |
| `TypeVar` (`T = TypeVar("T", bound=...)`) | Legacy generics | Still valid; use to support a <3.12 floor, or for explicit variance. |
| `Protocol` | Structural ("duck") contracts | PEP 544. Depend on shape, not a base class. `@runtime_checkable` for `isinstance`. |
| `TypedDict` | A dict with a known key→type shape | The typed contract for JSON-ish records. `Required`/`NotRequired` per key. |
| `Literal["a", "b"]` | A fixed set of literal values | The type-level enum for strings/ints; pairs with narrowing. |
| `Final` | A name that must not be rebound | PEP 591. Constants and never-reassigned attributes. |
| `TypeGuard[T]` / `TypeIs[T]` | User-defined narrowing functions | PEP 647 / PEP 742. `TypeIs` narrows in *both* branches; prefer it. |
| `assert_type(x, T)` | Pin a static type in a test | Added in 3.11; fails the type-check if `x` is not exactly `T`. |
| `reveal_type(x)` | Ask the checker what it inferred | Checker-only; remove before commit. |
| `cast(T, x)` | Assert a type to the checker | The escape hatch — no runtime effect. Comment every use. |
| `Any` | Opt out of checking | A bug you have not diagnosed. Prefer `object` + narrowing. |
| `object` | "Anything, but I must narrow" | The safe top type — unlike `Any`, it forbids attribute access until narrowed. |

## `Any` vs `object` — the distinction that matters

`Any` is assignable **to and from** everything and silences all checking on values it touches. `object`
is the top type: everything is an `object`, but you can do almost nothing with an `object` until you
narrow it (`isinstance`, `match`). At an untyped boundary, `object` keeps the checker on; `Any` turns it
off. This is the single most consequential type-system choice in day-to-day code.

## Narrowing is how a wide type becomes usable

The checker narrows a union along control flow: `isinstance`, `is None`, `in`, a `match` on a
discriminant, an `assert`, or a `TypeIs` function. Narrowing is the *correct* alternative to `cast` — a
`cast` skips the check you actually wanted. See `py-typing/references/narrowing-and-special.md` for each
form.

## Where the version gates are

- Built-in generics (`list[int]`): 3.9 (PEP 585).
- `X | Y` unions: 3.10 (PEP 604).
- PEP 695 `class C[T]` / `type A[T]`: **3.12**.
- `TypeIs`: 3.13 (PEP 742) — usable earlier via `typing_extensions`.
- Deferred annotations by default (PEP 649/749): **3.14**.

For a pre-3.12 floor, `typing_extensions` backports most constructs — import from there and the checker
treats them as the real thing.
