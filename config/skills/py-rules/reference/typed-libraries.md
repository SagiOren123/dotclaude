# Typed libraries

When you author a codec, validator, or builder, the point is a precise success type under `mypy --strict`; runtime validation alone is not enough. `Path`, `ErrorCode`, `ValidationError`, `Ok[T]`, `Err`, and `Result[T]` come from `templates/result.py`; copy it. The schema base:

```python
class Schema[T](ABC):
    @abstractmethod
    def parse_at(self, raw: object, path: Path) -> Result[T]: ...

def parse[T](schema: Schema[T], raw: object) -> Result[T]:
    return schema.parse_at(raw, [])
```

`T` *is* the inferred type; Python has no separate `Infer` alias, so document that and pin it with `assert_type`. Python cannot map a runtime `{field: Schema}` dict into a typed record, so take the output class as an argument and let `T` bind from it:

```python
def object_schema[T](output: type[T], shape: Mapping[str, Schema[object]]) -> Schema[T]: ...

user = object_schema(UserProfile, {"id": brand(string(), UserIdBrand), "email": string().min(3)})
```

Not `object_schema[UserProfile]({...})`: only a generic class can be subscripted. On a function, mypy reports "Type application is only supported for generic classes" and the call raises `TypeError` at runtime. `Schema[object]` is fine *inside* the shape map so heterogeneous fields type-check; after the field schemas succeed, one `typing.cast(T, out)  # noqa: TID251  # why` at assembly is honest. Publishing `Any` from `parse` turns that escape hatch into the API.

**Navigable modules.** Cut by family (`errors`, `result`, `primitives`, `objects`, …), not by kind. Extracting a 30-line `errors.py` and leaving a 400-line core is not a split: the leftover is what needed cutting. `__init__.py` re-exports the intended public API, not every implementation class.

## Done when

1. Every public return is `Schema[T]`/`Result[T]` with `T` bound from an argument, never `dict[str, Any]` or `dict[str, object]`.
2. Bad input returns an `Err` with a closed `ErrorCode`; `raise` is for programmer bugs.
3. Brand separation is proven under mypy (a misuse line under `# type: ignore[arg-type]`), and `assert_type` pins the happy path.
4. Every module is cut by family; a stranger finds `ValidationError`, `Result`, and the main constructors in three files or fewer; `__all__` lists the DSL surface, not the internals.
5. The README shows one happy-path example, including how to read the output type.
6. The package ships `py.typed` (PEP 561), and `uv run --with pyright pyright --verifytypes <pkg> --ignoreexternal` reports a type completeness score of 100% (it exits 1 below that).
