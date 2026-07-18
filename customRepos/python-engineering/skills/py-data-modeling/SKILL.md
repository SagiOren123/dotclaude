---
name: py-data-modeling
description: Model data so illegal states are unrepresentable and validate external input at the boundary. Use when asked to design a dataclass or model, replace a dict or a pile of booleans with a real type, prevent contradictory states with a union of variants, model an enum, choose between dataclass/NamedTuple/TypedDict/pydantic, or validate external data at an edge.
---

# Python Data Modeling

Produces models you can trust at a glance: fields that can't contradict each other, a closed set of
variants you can `match` exhaustively, and external input validated once at the edge into a type the
rest of the code can rely on.

The rules are in `~/gitClones/dotclaude/customRepos/python-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/python-engineering/skills/py-reference/`. This skill is
how to apply them.

## Start here

1. **Stdlib-first for internal models.** `@dataclass(frozen=True, slots=True)` for records, `Enum`/
   `StrEnum` for a named value set, `NamedTuple` for a lightweight positional pair. Frozen by default —
   mutability is a decision you justify. `references/dataclasses-and-enums.md`.
2. **Model so illegal states are unrepresentable.** Before adding a second optional field or boolean,
   ask whether a **union of variants** says it better — then `match` exhaustively so a new variant that
   isn't handled fails the type check. `references/illegal-states.md`.
3. **Validate external data at the boundary.** Untrusted input — an HTTP body, a config file, an env var
   — is parsed and validated **once, at the edge**, with `pydantic` v2, into a trusted internal type.
   The core stays stdlib; pydantic does not leak into every signature. `references/boundary-validation.md`.
4. **Pick the right container.** dataclass (methods + named fields), `NamedTuple` (immutable positional),
   `TypedDict` (a dict you don't own the shape of), `Enum` (named constants), pydantic (validation at an
   edge). `references/dataclasses-and-enums.md`.
5. **Check `anti-patterns.md`**, then run `checklist.md`.

## The decisions this skill exists to get right

| Question | Answer | Where |
|---|---|---|
| Where do I put this record? | Frozen slotted dataclass; `NamedTuple` if immutable + positional | `references/dataclasses-and-enums.md` |
| Booleans/optionals, or a union? | A union of variants if the combinations aren't all valid | `references/illegal-states.md` |
| Bare string/int constants? | `Enum`/`StrEnum`/`IntEnum` | `references/dataclasses-and-enums.md` |
| Validate this input where? | Once, at the boundary, with pydantic (`model_validate` / **`TypeAdapter`** for unions) → internal stdlib type | `references/boundary-validation.md` |
| dataclass or pydantic? | dataclass internally; pydantic only where data crosses a trust boundary | `references/boundary-validation.md` |
| Discriminated JSON union? | `TypeAdapter(Annotated[A \| B, Field(discriminator=…)])` — not `.model_validate` on the alias | `references/boundary-validation.md` |

## References

| File | Covers |
|---|---|
| `references/dataclasses-and-enums.md` | `@dataclass` options (frozen/slots/kw_only), `__post_init__`, `Enum`/`StrEnum`, `NamedTuple`, vs `TypedDict` |
| `references/illegal-states.md` | Union-of-variants modeling, discriminated dataclasses, exhaustive `match`, `assert_never` |
| `references/boundary-validation.md` | pydantic v2 at the edge, `TypeAdapter` for discriminated unions, parse-don't-validate, keeping the core stdlib |

## Verify

The model makes the bad state impossible, and `match` proves you handled every case:

```python
from dataclasses import dataclass
from typing import assert_never

@dataclass(frozen=True, slots=True)
class Loading: ...
@dataclass(frozen=True, slots=True)
class Failed:
    error: str
@dataclass(frozen=True, slots=True)
class Loaded:
    data: bytes

State = Loading | Failed | Loaded          # no way to be Loaded without data, or hold an error while Loading

def render(s: State) -> str:
    match s:
        case Loading():        return "…"
        case Failed(error=e):  return f"error: {e}"
        case Loaded(data=d):   return f"{len(d)} bytes"
        case _ as unreachable: assert_never(unreachable)   # a new variant breaks this line at check time
```

Run `mypy --strict`. Adding a fourth variant without a `case` fails at `assert_never` — that is the test.
