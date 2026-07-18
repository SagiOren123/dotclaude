---
name: py-typing
description: Type Python to a consistent standard that passes mypy --strict. Use when asked to add or fix type hints, remove an Any, annotate a function or class, spell an optional as X | None, write a generic (PEP 695) or a Protocol, narrow a value with isinstance/match/TypeIs, choose between TypedDict/dataclass/Protocol, or get code passing a strict type checker.
---

# Python Typing

Produces types a strict checker accepts and a reader trusts: no `Any` leaking checks off, no optional
left implicit, no generic hand-wired with a module-level `TypeVar` when the scoped syntax reads better.

The rules are in `~/gitClones/dotclaude/customRepos/python-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/python-engineering/skills/py-reference/`. This skill is
how to apply them.

## Start here

1. **Annotate the boundary; let locals infer.** Annotate parameters, public return types, and
   module-level/exported values — the contracts others bind to. A local the checker already infers does
   not need an annotation. `references/annotations-and-inference.md`.
2. **At an untyped edge, take `object` (or the precise type) and narrow — never `Any`.** `Any` is
   assignable both ways and disables checking downstream; `object` keeps the checker on until you narrow.
   `references/annotations-and-inference.md`.
3. **Spell optionals: `X | None`.** An argument that can be `None` says so in its type; a `None` default
   does not imply it. `references/annotations-and-inference.md`.
4. **PEP 695 generics and `Protocol`.** `def first[T](xs: list[T]) -> T`, `class Box[T]`; depend on a
   `Protocol` shape rather than a concrete base when you only call a couple of methods. Use `NewType`
   / phantom brands when IDs must not mix; keep builder DSLs as `Schema[T]`, not `dict[str, Any]`.
   `references/generics-and-protocols.md`.
5. **Narrow, don't `cast`.** `isinstance`/`match`/`is None`/`TypeIs` let control flow refine the type; a
   `cast` skips the check you wanted. Type dict-shaped records with `TypedDict`, fixed value sets with
   `Literal`. `references/narrowing-and-special.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Annotate this, or infer? | Annotate boundaries (params, public returns, exports); infer locals | `references/annotations-and-inference.md` |
| `Any` or something safer? | `object` + narrow, or the precise type. `Any` only with a comment | `references/annotations-and-inference.md` |
| Optional argument? | `X \| None` in the signature, explicitly | `references/annotations-and-inference.md` |
| Generic — how? | PEP 695 `class C[T]`/`def f[T]`; legacy `TypeVar` only for a <3.12 floor | `references/generics-and-protocols.md` |
| Base class or Protocol? | `Protocol` when you only need the shape you call | `references/generics-and-protocols.md` |
| Same runtime type, different meaning? | `NewType` / phantom brand (`UserId` ≠ `OrderId`) | `references/generics-and-protocols.md` |
| Schema/builder output type? | `Schema[T]` / `object_schema[T]` — not `dict[str, Any]` or `dict[str, object]` | `references/builder-dsl.md` |
| Narrow or cast? | Narrow (`isinstance`/`match`/`TypeIs`); `cast` is a commented escape hatch | `references/narrowing-and-special.md` |
| Typed dict record? | `TypedDict` (with `Required`/`NotRequired`); or a dataclass — see py-data-modeling | `references/narrowing-and-special.md` |

## References

| File | Covers |
|---|---|
| `references/annotations-and-inference.md` | Annotate vs infer, `X \| None`, `Any` vs `object`, return types, deferred annotations (3.14) |
| `references/generics-and-protocols.md` | PEP 695 generics, `TypeVar` bounds/variance, `Protocol`, brands/`NewType`, `@overload`, `ParamSpec` |
| `references/builder-dsl.md` | Schema/codec DSL: `Schema[T]`, Result, `object_schema[T]`, brands, no weak object Infer |
| `references/narrowing-and-special.md` | `isinstance`/`match`/`assert`/`TypeIs` narrowing, `Literal`, `TypedDict`, `Final`, `cast` |

## Templates

| File | What |
|---|---|
| `templates/result.py` | Frozen `Ok`/`Err`/`ValidationError` with closed `ErrorCode` |

## Verify

Type-check with the project's strict config. The type is right when:

```python
from typing import assert_type

def parse_port(raw: str | None) -> int:
    if raw is None:                 # narrows away None
        return 8080
    return int(raw)

assert_type(parse_port("9000"), int)   # the public type is exactly int, not int | Any
```

Run `mypy --strict src tests` (or `pyright`). A missing narrow, an implicit `Any`, an unspelled optional, or a
generic that collapsed to `Any` shows up here — that is the test.
