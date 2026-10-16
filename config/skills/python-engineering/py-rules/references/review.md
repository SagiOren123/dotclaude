# Python review

The done-check for your own change and the checklist for reviewing someone else's. Commands that must
pass are the Gate in SKILL.md; this is what a passing checker can't see. Walk the sections the change
touches. Each item names its home in `references/` when the reasoning is longer than the line.

## §1 Idioms

- [ ] **Exceptions are specific** — no bare `except:` and no broad `except Exception` that swallows; the happy path isn't buried in pre-checks (EAFP). `pythonic.md`
- [ ] **`None` tested with `is None`**, not truthiness, wherever `0`/`""`/`[]` could be valid.
- [ ] **Transform/filter loops are comprehensions**; anything lazy or large is a **generator**, not a materialized list.
- [ ] **`enumerate`/`zip(strict=True)`** instead of `range(len(...))` and manual index bookkeeping.
- [ ] **Every resource is in a `with`** (or `ExitStack`/`@contextmanager`) — no manual `close()` in a `finally`. `resources-and-flow.md`
- [ ] **`pathlib.Path`** for all path work; **f-strings** for interpolation; **t-strings** across a trust boundary (3.14).
- [ ] **`match`** used where the code was an `isinstance` ladder over data shapes.
- [ ] **No mutable default arguments** (`=[]`/`={}`) — use `None` and build inside.
- [ ] **No untrusted input string-built into SQL/HTML/shell** — parameters or a t-string-aware API.
- [ ] **PEP 8 names**, no shadowed builtins, absolute imports, no wildcard imports, no work at import time. `naming-and-structure.md`
- [ ] **Modules stay navigable** — cut by family, no god-file left beside the tiny extracted helpers; a stranger finds errors/result/constructors in ≤3 files; `__all__` lists the public surface, not every impl class.

## §2 Types

- [ ] **Boundaries annotated** — every public function's params and return type; module-level/exported values. Locals left to inference. `annotations-and-inference.md`
- [ ] **No implicit `Any`** — untyped edges taken as `object` or a precise type and **narrowed**; any explicit `Any` is commented with why.
- [ ] **Optionals spelled `X | None`** — and a `None` default carries `| None` in the type.
- [ ] **Builtins for generics** (`list[int]`), **`|` for unions** — not `typing.List`/`Optional`/`Union`.
- [ ] **PEP 695 generics** (`class C[T]`, `def f[T]`, `type A[T]`) on 3.12+; legacy `TypeVar` only for a lower floor. `generics-and-protocols.md`
- [ ] **`Protocol`** where only a structural shape is needed; **read-only params** typed `Sequence`/`Iterable`, not invariant `list`.
- [ ] **Nominal IDs branded** (`NewType` / phantom tag) when the same runtime type must not mix.
- [ ] **Narrowing, not `cast`** — `isinstance`/`match`/`is None`/`TypeIs` (prefer `TypeIs` over `TypeGuard`). A `cast` after a validated boundary is OK if commented. `narrowing-and-special.md`
- [ ] **`Literal`** for fixed value sets, **`Final`** for constants.
- [ ] **No `from __future__ import annotations` on 3.14+**; forward refs resolve without it.
- [ ] **Every suppression carries a code and a reason** — `# type: ignore[code]`, `# noqa: RULE`; never bare.

### Typed libraries (schema, codec, builder)

When callers depend on the types the library infers. `builder-dsl.md`

- [ ] **Public returns stay precise** (`Schema[T]`, with `T` bound from an argument like `object_schema(UserProfile, ...)`), not `dict[str, Any]` or `dict[str, object]`.
- [ ] **`Result` at validation boundaries** — bad input is returned, not thrown; closed `ErrorCode` (`templates/result.py`).
- [ ] **Brands proven** under mypy (a misuse line with `# type: ignore[arg-type]`); README shows how to read the output type.

## §3 Data modeling

- [ ] **No contradictory states** — booleans/optionals that can't all be valid are a **union of variants**, not fields on one record. `illegal-states.md`
- [ ] **Exhaustive `match`** over unions ends in `assert_never(...)` so a new variant fails the type check.
- [ ] **Internal records are `@dataclass(frozen=True, slots=True)`** — mutability is a justified exception. `dataclasses-and-enums.md`
- [ ] **Mutable field defaults use `field(default_factory=...)`** — never a bare `[]`/`{}`.
- [ ] **Named value sets are `Enum`/`StrEnum`/`IntEnum`**, not bare constants; comparisons use the member (`is Status.OPEN`).
- [ ] **No untyped `dict` as a record** — a dataclass (owned) or `TypedDict` (annotating a foreign dict).
- [ ] **External input validated once, at the boundary**, with pydantic v2 (`model_validate` / `TypeAdapter.validate_python` / `model_validate_json`) → trusted internal type. `boundary-validation.md`
- [ ] **Discriminated unions use `TypeAdapter`** (or `RootModel`) — never `.model_validate` on an `Annotated` / bare union alias.
- [ ] **pydantic does not leak into the core**, and trusted internal data isn't re-validated downstream.

## §4 Tooling

When the change touches project setup.

- [ ] **`uv` manages the env** — `uv add`/`uv add --dev`; **`uv.lock` committed**; CI runs `uv sync --locked`. `uv-and-project.md`
- [ ] **`ruff` is the only lint+format tool** — black/isort/flake8/pyupgrade removed; `[tool.ruff.lint] select` is deliberate (at least `E,F,I,UP,B,SIM,RUF`). `ruff.md`
- [ ] **`mypy` configured `strict = true`** under `[tool.mypy]`; or pyright `typeCheckingMode = "strict"`. `type-checking.md`
- [ ] **Untyped imports handled per module** (stubs, or `[[tool.mypy.overrides]]`), not a global `ignore_missing_imports`.
- [ ] **All config in `pyproject.toml`** — no `setup.py`/`setup.cfg`/`mypy.ini`/`.flake8`/`pytest.ini`.
- [ ] **`src/` layout**, tests under `tests/`, `requires-python` set to the real floor (`>=3.12`).

## §5 Tests

- [ ] **AAA**, one behavior per test, a **name stating the behavior**. `pytest.md`
- [ ] **A real assertion** on output, state, or exception — no test that merely runs the code.
- [ ] **Error branches tested** — empty/`None`/boundary inputs, and raised exceptions via **`pytest.raises`** (with `match`).
- [ ] **`parametrize`** for input/output variation; **fixtures** for setup; **`tmp_path`/`monkeypatch`** instead of real FS/env.
- [ ] **`assert_type`** pins public return types; the asserted type is **exact**, not `object`/`Any`. `type-check-as-test.md`
- [ ] **No `Any` hidden behind a typed assignment** — pinned with `assert_type` instead; misuse-rejection pinned with a `# type: ignore[code]` that self-cleans.
- [ ] **Coverage is a floor** (`--cov-report=term-missing`), not proof; **`hypothesis`** where a property holds across an input space. `coverage-and-property.md`
- [ ] **Tests are independent and order-free** — no shared mutable module state.

## §6 Citing a standard

When a claim rests on a doc, PEP, or tool option. `standards/`

- [ ] **Behavior** → docs.python.org (Language/Library Reference or *What's New*), not memory.
- [ ] **Exact guarantee or rationale** → the specific **PEP**, with status `Final`.
- [ ] **Static-typing rule** (assignability, variance, narrowing) → the **typing specification**, which supersedes older per-PEP prose.
- [ ] **Version-gated feature** names the version it landed in (What's New).
- [ ] **Tool option** (`ruff`/`mypy`/`uv`/`pyright`) → that tool's docs; a "current version" statement is dated.
- [ ] **A stdlib recommendation** names the module and the function/class.
