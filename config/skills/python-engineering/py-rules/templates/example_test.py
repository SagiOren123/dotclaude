"""A pytest file testing one small module at BOTH layers.

- runtime behavior with pytest ``assert`` (parametrized cases, a raised exception)
- the types with ``typing.assert_type`` and rejected-misuse ``# type: ignore`` lines

Run:  uv run pytest         (runs the runtime tests)
      uv run mypy --strict src tests  (checks the assert_type lines and the rejection ignores)

``typing.TypeIs`` is 3.13+; on a 3.12 floor it comes from ``typing_extensions`` (a dependency there).
``type Role = ...`` is PEP 695 syntax (3.12+).
"""

import sys
from typing import Literal, assert_type

import pytest

if sys.version_info >= (3, 13):
    from typing import TypeIs
else:
    from typing_extensions import TypeIs

# ── module under test ────────────────────────────────────────────────
ROLES: tuple[str, ...] = ("admin", "editor", "viewer")
type Role = Literal["admin", "editor", "viewer"]


def is_role(value: str) -> TypeIs[Role]:
    """Narrowing predicate: True (and narrows to Role) when value is a known role."""
    return value in ROLES


def parse_id(raw: str) -> str:
    """Strip the ``user_`` prefix, or raise if it is absent."""
    prefix = "user_"
    if not raw.startswith(prefix):
        raise ValueError(f"not a user id: {raw!r}")
    return raw.removeprefix(prefix)


# ── a fixture: shared, typed test data ───────────────────────────────
@pytest.fixture
def sample_ids() -> list[str]:
    return ["user_1", "user_2", "user_42"]


# ── runtime: does it produce the right value? ────────────────────────
@pytest.mark.parametrize("value", ["admin", "editor", "viewer"])
def test_is_role_accepts_known_roles(value: str) -> None:
    assert is_role(value)


def test_parse_id_strips_prefix_for_every_sample(sample_ids: list[str]) -> None:
    assert all(parse_id(s).isdigit() for s in sample_ids)


@pytest.mark.parametrize("value", ["superuser", "", "Admin"])
def test_is_role_rejects_unknown_roles(value: str) -> None:
    assert not is_role(value)


def test_parse_id_strips_prefix() -> None:
    assert parse_id("user_42") == "42"


def test_parse_id_raises_on_bad_prefix() -> None:
    with pytest.raises(ValueError, match="not a user id"):
        parse_id("order_1")


# ── type level: does it produce the right TYPE? ──────────────────────
def test_is_role_narrows_to_role() -> None:
    value = "admin"
    if is_role(value):
        assert_type(value, Role)  # inside the branch, str has narrowed to Role


def test_parse_id_return_type_is_str() -> None:
    assert_type(parse_id("user_1"), str)  # exactly str — not Any, not str | None


# ── type level: does it REJECT misuse? ───────────────────────────────
def _rejected_misuse() -> None:
    """Never called at runtime; exists so mypy verifies these calls are rejected.

    ``warn_unused_ignores`` (part of ``mypy --strict``) turns each line red if the misuse ever
    stops being an error — so these are real, self-cleaning assertions, the pytest-less analogue
    of TypeScript's ``@ts-expect-error``.
    """
    parse_id(42)  # type: ignore[arg-type]  # a number is not a valid id
    is_role(42)  # type: ignore[arg-type]  # is_role takes a str
