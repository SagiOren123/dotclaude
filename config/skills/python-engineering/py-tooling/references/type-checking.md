# Type checking — mypy strict, and pyright

The type checker is the gate, configured once in `pyproject.toml`. `mypy --strict` is the source of
truth; `pyright`/`basedpyright` strict is the fast editor alternative. Sources:
<https://mypy.readthedocs.io/>, <https://microsoft.github.io/pyright/>.

## mypy — configure strict once

```toml
[tool.mypy]
python_version = "3.12"
strict = true

# quality-of-life beyond the strict bundle:
warn_unreachable = true
enable_error_code = ["redundant-expr", "possibly-undefined"]
```

Run it as `uv run mypy --strict src tests` — with `strict = true` configured you don't need the flag.
Passing `--strict` explicitly is equivalent, and is what this package's `Verify` blocks use. **Always
include `tests`**: that is where `assert_type` pins and typed fixtures live; `src`-only is a false green.

## What `strict = true` turns on — and what it doesn't

The bundle enables, among others: `disallow_untyped_defs`, `disallow_incomplete_defs`,
`disallow_untyped_calls`, `check_untyped_defs`, `disallow_untyped_decorators`, `disallow_any_generics`,
`warn_redundant_casts`, `warn_unused_ignores`, `warn_return_any`, `no_implicit_reexport`,
`strict_equality`, `extra_checks`. (`strict_optional` is **not** one of them — it is on by default,
independent of `--strict`, so it is not part of what strict *adds*.)

It is a curated bundle, **not** "every check":

- It does **not** turn on `disallow_any_explicit` (an explicit `x: Any` is still allowed — which is why
  the house rule is "comment every `Any`").
- It does **not** silence or resolve untyped third-party imports — you handle those explicitly (below).
- `warn_unreachable` and some newer error codes are opt-in on top, as above.

Knowing the bundle's contents is a py-reference item; the point here is: enable `strict = true`, then add
the extra opt-ins deliberately.

## Missing / untyped third-party imports

When a dependency ships no type information, `--strict` complains. Fix it precisely, scoped to the
offending package — never a blanket global ignore:

```toml
[[tool.mypy.overrides]]
module = ["some_untyped_pkg.*"]
ignore_missing_imports = true
```

Prefer installing a stubs package (`types-requests`, `pandas-stubs`, …) so you get real checking; the
override is the fallback when no stubs exist.

## Inline suppression — specific and self-cleaning

When you must suppress a single error, use the **error code** and a reason:

```python
value = legacy()  # type: ignore[assignment]  # legacy() returns Any until we type it (#123)
```

Under `--strict`, `warn_unused_ignores` makes the comment error out once the underlying problem is fixed,
so suppressions don't rot. A bare `# type: ignore` (no code) hides future errors too — never use it.

## pyright / basedpyright — the fast alternative

```toml
[tool.pyright]
typeCheckingMode = "strict"
pythonVersion = "3.12"
```

pyright is very fast and is the engine behind Pylance in VS Code — great as the live editor check.
`basedpyright` is a stricter-by-default fork. A common, healthy setup: pyright in the editor for instant
feedback, `mypy --strict` in CI as the authoritative gate. This package treats **one of them passing in
strict mode** as the contract — pick one as the CI source of truth and keep it green.

## In CI

```bash
uv run mypy --strict src tests   # authoritative gate (or: pyright on the same paths)
```

A type regression fails the build here, next to `ruff` and `pytest` — the type check is a first-class
part of the pipeline, not an optional nicety. **`src`-only is a false green.**
