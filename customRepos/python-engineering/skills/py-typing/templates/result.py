# Recommended Result + ValidationError shape.
#
# Copy/adapt when a library returns structured success|failure instead of raising
# for expected validation errors. Not a dependency — a house pattern.
#
# Baseline: Python 3.14 (PEP 649/749 deferred annotations). On 3.12/3.13 only, add:
#   from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal, TypeIs

type PathSegment = str | int
type Path = Sequence[PathSegment]
type ErrorCode = Literal[
    "invalid_type",
    "too_small",
    "too_big",
    "invalid_literal",
    "unrecognized_keys",
    "invalid_union",
    "custom",
]


@dataclass(frozen=True, slots=True)
class ValidationError:
    path: Path
    code: ErrorCode
    message: str


@dataclass(frozen=True, slots=True)
class Ok[T]:
    value: T


@dataclass(frozen=True, slots=True)
class Err:
    errors: tuple[ValidationError, ...]


type Result[T] = Ok[T] | Err


def is_ok[T](r: Result[T]) -> TypeIs[Ok[T]]:
    return isinstance(r, Ok)


# Throw only for programmer bugs (assert / unexpected state), not for bad caller
# input at a validation boundary.
