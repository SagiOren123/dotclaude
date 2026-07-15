# py-typing Checklist

- [ ] **Boundaries annotated** — every public function's params and return type; module-level/exported values. Locals left to inference.
- [ ] **No implicit `Any`** — untyped edges taken as `object` or a precise type and **narrowed**; any explicit `Any` is commented with why.
- [ ] **Optionals spelled `X | None`** — and a `None` default carries `| None` in the type.
- [ ] **Builtins for generics** (`list[int]`, `dict[str, V]`), not `typing.List`/`Dict`.
- [ ] **Unions with `|`** (PEP 604), not `Optional`/`Union`.
- [ ] **PEP 695 generics** (`class C[T]`, `def f[T]`, `type A[T]`) on 3.12+; legacy `TypeVar` only for a lower floor.
- [ ] **`Protocol`** used where only a structural shape is needed, not a concrete base class.
- [ ] **Narrowing, not `cast`** — `isinstance`/`match`/`is None`/`TypeIs` (prefer `TypeIs` over `TypeGuard`). `cast` is last-resort and commented.
- [ ] **`TypedDict`** for dict-shaped records, **`Literal`** for fixed value sets, **`Final`** for constants.
- [ ] **No `from __future__ import annotations` on 3.14+**; forward refs resolve without it.
- [ ] **`# type: ignore[code]`** carries a specific error code and a reason — never bare.
- [ ] **`mypy --strict` (or pyright strict) passes clean.**
