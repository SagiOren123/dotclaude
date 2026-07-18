---
name: py-testing
description: Test Python at both the value level and the type level — pytest for runtime, and the type check (mypy --strict) run as part of the suite so a type regression fails a test, not a consumer. Use when asked to write or fix pytest tests, structure tests in AAA, add fixtures or parametrized cases, assert a type with assert_type, make the type check part of the suite, guard against asserting on Any, or add hypothesis property-based tests.
---

# Python Testing

Produces two kinds of coverage that back each other up: runtime tests that a value is right, and the
**type check run as part of the suite** so that a change to a public type breaks the build in your repo
rather than surprising a consumer downstream.

The rules are in `~/gitClones/dotclaude/customRepos/python-engineering/CLAUDE.md`. The authority behind them is in `~/gitClones/dotclaude/customRepos/python-engineering/skills/py-reference/`. This skill is
how to apply them.

## Two layers

| Layer | Asks | Tool |
|---|---|---|
| Runtime | "Does this code produce the right value?" | `pytest` (`assert`) |
| Type | "Does this code produce the right *type*, and does the checker stay green?" | `mypy --strict` in CI, `typing.assert_type` |

Unlike a checker with an `expectTypeOf` runtime matcher, Python's type layer is enforced by running the
**type checker itself** in CI, with `assert_type`/`reveal_type` to pin specific types. `mypy` failing is
a failed test.

## Start here

1. **AAA, one behavior per test, descriptive names.** Arrange–Act–Assert; a name that states the
   behavior (`test_parse_id_strips_prefix`). Plain `assert` — pytest rewrites it into a rich failure
   message. `references/pytest.md`.
2. **`@pytest.mark.parametrize` instead of copy-pasted cases**, fixtures for shared setup, `tmp_path`/
   `monkeypatch` for filesystem and env. `references/pytest.md`.
3. **Run the type check as part of the suite.** `mypy --strict src tests` in CI next to `pytest`;
   `assert_type` in a test to pin a public return type. `references/type-check-as-test.md`.
4. **Never assert on `Any`.** A value that is `Any` satisfies every `assert_type`/`isinstance` and tests
   nothing — guard where `Any` could leak. `references/type-check-as-test.md`.
5. **Coverage as a floor, `hypothesis` for the space you can't enumerate.** Property-based tests find the
   edge cases parametrize misses. `references/coverage-and-property.md`.
6. **Check `anti-patterns.md`**, then run `checklist.md`.

## References

| File | Covers |
|---|---|
| `references/pytest.md` | AAA, naming, plain asserts, fixtures, `parametrize`, `tmp_path`/`monkeypatch`, exceptions with `pytest.raises` |
| `references/type-check-as-test.md` | `mypy` in CI as part of the suite, `assert_type`/`reveal_type`, the `Any` trap |
| `references/coverage-and-property.md` | Coverage targets and honesty, `hypothesis` property-based testing |

## Templates

| File | What |
|---|---|
| `templates/example_test.py` | A pytest file mixing runtime `assert`, `parametrize`, a fixture, `pytest.raises`, and a type-level `assert_type` on one small module |

## Verify

```python
import pytest
from typing import assert_type

@pytest.mark.parametrize(("raw", "expected"), [("user_42", "42"), ("user_", "")])
def test_parse_id_strips_prefix(raw: str, expected: str) -> None:
    assert parse_id(raw) == expected                 # runtime

def test_parse_id_type_is_str() -> None:
    assert_type(parse_id("user_1"), str)             # type: fails mypy if it drifts to Any/other
```

```bash
uv run pytest                      # runtime behavior
uv run mypy --strict src tests     # the type layer — assert_type lines are checked here
```

A type test that never fails when you break the type is not a test — change the asserted type once and
confirm `mypy` goes red. **`mypy src` alone is not the gate** — tests that pin types must be included.
