# Boundary validation with pydantic

Untrusted data is validated **once, at the edge**, into a trusted internal type — then the rest of the
code works with stdlib types that are already known-good. Source: pydantic v2 docs
(<https://docs.pydantic.dev/>).

## Parse, don't validate — at the boundary only

The pattern: at every point external data enters (an HTTP body, a config file, an env var, a queue
message, a third-party response), parse it into a validated model. Past that line, the data is typed and
trusted; you never re-check it.

```python
from pydantic import BaseModel, Field

class CreateUserRequest(BaseModel):        # the boundary type
    name: str = Field(min_length=1, max_length=100)
    email: str
    age: int = Field(ge=0, le=130)

def handle(raw: dict[str, object]) -> User:
    req = CreateUserRequest.model_validate(raw)   # raises ValidationError on bad input
    return User(id=next_id(), name=req.name, email=req.email)   # internal stdlib dataclass
```

`model_validate` (dict) and `model_validate_json` (bytes/str) do the parsing; a failure is a single
`ValidationError` with a precise report, caught at the boundary and turned into a 4xx / config error —
not an `AttributeError` deep in business logic.

## Discriminated unions — use `TypeAdapter`, not `.model_validate` on an alias

A tagged union of models is validated with **`TypeAdapter`**. An `Annotated[A | B, Field(discriminator=…)]`
alias is a **type expression**, not a model — it has no `.model_validate`.

```python
from typing import Annotated, Literal
from pydantic import BaseModel, Field, TypeAdapter

class TaskCreated(BaseModel):
    type: Literal["TaskCreated"]
    title: str

class TaskCancelled(BaseModel):
    type: Literal["TaskCancelled"]
    reason: str

TaskEvent = Annotated[
    TaskCreated | TaskCancelled,
    Field(discriminator="type"),
]
adapter: TypeAdapter[TaskCreated | TaskCancelled] = TypeAdapter(TaskEvent)

def parse_event(raw: object) -> TaskCreated | TaskCancelled:
    return adapter.validate_python(raw)
```

Alternatives that also work: a single `RootModel[Annotated[…]]`, or validate each arm yourself after
reading the discriminant. What does **not** work:

```python
# WRONG — AttributeError / mypy attr-defined: union aliases have no model_validate
TaskEvent.model_validate(raw)
```

## Why pydantic *only* at the edge

- **Runtime validation is exactly what a boundary needs** and what stdlib dataclasses don't do — types,
  ranges, formats, coercion, custom validators.
- **But it should not leak inward.** If every internal function takes a `BaseModel`, you've coupled the
  core to a validation library and pay validation cost on data that's already valid. Convert to a
  stdlib dataclass (or keep the model but treat it as validated) at the boundary and pass that.
- The core stays framework-agnostic and cheap; the edge stays strict.

## What belongs in a boundary model

- **Field constraints** — `Field(gt=0)`, `min_length`, `max_length`, `pattern`.
- **Format types** — `EmailStr`, `AnyUrl`, `datetime` (pydantic parses ISO strings).
- **Custom validation** — `@field_validator` / `@model_validator` for cross-field rules.
- **Settings** — `pydantic-settings` (`BaseSettings`) for env/`.env` config, so environment parsing is
  typed and validated the same way as request bodies.

```python
from pydantic import field_validator

class Config(BaseModel):
    workers: int
    max_workers: int

    @field_validator("workers")
    @classmethod
    def positive(cls, v: int) -> int:
        if v < 1:
            raise ValueError("workers must be >= 1")
        return v
```

## When you don't need pydantic

- **Internal, already-trusted data** — a value your own code produced. Use a dataclass; validation there
  is redundant.
- **A cheap invariant on an internal type** — a `__post_init__` range check on a dataclass is enough; you
  don't need a validation library for it.
- **Zero-dependency constraints** — if the project must avoid the dependency, a hand-written parse
  function returning a dataclass (raising on bad input) keeps the same boundary discipline, just more
  verbosely. The principle — validate once, at the edge — is what matters; pydantic is the ergonomic
  default, not the requirement.
