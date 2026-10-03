# py-typing Checklist

- [ ] **Boundaries annotated** — every public function's params and return type; module-level/exported values. Locals left to inference.
- [ ] **No implicit `Any`** — untyped edges taken as `object` or a precise type and **narrowed**; any explicit `Any` is commented with why.
- [ ] **Optionals spelled `X | None`** — and a `None` default carries `| None` in the type.
- [ ] **Builtins for generics** (`list[int]`, `dict[str, V]`), not `typing.List`/`Dict`.
- [ ] **Unions with `|`** (PEP 604), not `Optional`/`Union`.
- [ ] **PEP 695 generics** (`class C[T]`, `def f[T]`, `type A[T]`) on 3.12+; legacy `TypeVar` only for a lower floor.
- [ ] **`Protocol`** used where only a structural shape is needed, not a concrete base class.
- [ ] **Nominal IDs branded** (`NewType` / phantom tag) when same runtime type must not mix — proven under mypy.
- [ ] **Builder/schema public returns stay precise** (`Schema[T]` / `object_schema[T]`), not `dict[str, Any]` or `dict[str, object]`.
- [ ] **Typed libraries use `Result` at validation boundaries** — do not throw for bad input; closed `ErrorCode` (see `templates/result.py`).
- [ ] **Typed libraries prove brands** under mypy; README shows how to read the output type.
- [ ] **Narrowing, not `cast`** — `isinstance`/`match`/`is None`/`TypeIs` (prefer `TypeIs` over `TypeGuard`). `cast` after a validated boundary is OK if commented; `Any` as the public return is not.
- [ ] **`TypedDict`** for dict-shaped records, **`Literal`** for fixed value sets, **`Final`** for constants.
- [ ] **No `from __future__ import annotations` on 3.14+**; forward refs resolve without it.
- [ ] **`# type: ignore[code]`** carries a specific error code and a reason — never bare.
- [ ] **`mypy --strict` (or pyright strict) passes clean.**
