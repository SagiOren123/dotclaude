# py-data-modeling Checklist

- [ ] **No contradictory states** — booleans/optionals that can't all be valid are modeled as a **union of variants**, not fields on one record.
- [ ] **Exhaustive `match`** over unions ends in `assert_never(...)` so a new variant fails the type check.
- [ ] **Internal records are `@dataclass(frozen=True, slots=True)`** — mutability is a justified exception, not the default.
- [ ] **Mutable field defaults use `field(default_factory=...)`** — never a bare `[]`/`{}`.
- [ ] **Named value sets are `Enum`/`StrEnum`/`IntEnum`**, not bare string/int constants; comparisons use the member (`is Status.OPEN`).
- [ ] **No untyped `dict` used as a record** — a dataclass (owned) or `TypedDict` (annotating a foreign dict).
- [ ] **External input validated once, at the boundary**, with pydantic v2 (`model_validate` / `TypeAdapter.validate_python` / `model_validate_json`) → trusted internal type.
- [ ] **Discriminated unions use `TypeAdapter`** (or `RootModel`) — never `.model_validate` on an `Annotated` / bare union alias.
- [ ] **pydantic does not leak into the core** — internal signatures take stdlib dataclasses, not `BaseModel`.
- [ ] **Trusted internal data isn't re-validated** downstream of the boundary.
- [ ] **`mypy --strict` passes**, including the `assert_never` exhaustiveness.
