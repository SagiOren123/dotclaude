# Recommended Result + ValidationError shape.
#
# Copy/adapt when a library returns structured success|failure instead of raising
# for expected validation errors. Not a dependency — a house pattern.

import sys
from collections.abc import Sequence
from dataclasses import dataclass
from typing import Literal

# typing.TypeIs is 3.13+; on a 3.12 floor it comes from typing_extensions (a dependency there).
if sys.version_info >= (3, 13):
    from typing import TypeIs
else:
    from typing_extensions import TypeIs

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
