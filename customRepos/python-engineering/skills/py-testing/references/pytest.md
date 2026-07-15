# pytest — runtime tests

Structure, naming, fixtures, and parametrization. Source: <https://docs.pytest.org/>.

## AAA, one behavior, a name that states it

```python
def test_discount_applies_percentage_off_price() -> None:
    # Arrange
    price = Decimal("100")
    rate = 0.20
    # Act
    result = discount(price, rate)
    # Assert
    assert result == Decimal("80.00")
```

- **Arrange–Act–Assert**, visibly. One behavior per test — if the name needs "and," split it.
- **Descriptive names** that read as the behavior under test: `test_find_returns_none_when_no_match`,
  `test_parse_raises_on_empty_input`. The name is documentation.
- **Plain `assert`** — pytest rewrites assertions to show both operands on failure, so you don't need
  `assertEqual`-style methods. `assert result == expected`, not a helper.

## Fixtures for setup

```python
import pytest

@pytest.fixture
def store() -> UserStore:
    return UserStore(backend=InMemoryBackend())

def test_store_persists_a_user(store: UserStore) -> None:
    store.add(User(id=1, name="Ada"))
    assert store.get(1).name == "Ada"
```

- A fixture is requested by naming it as a parameter; annotate the parameter with the fixture's return
  type so the test body stays typed.
- Scope with `@pytest.fixture(scope="module"|"session")` for expensive setup; `yield` inside a fixture to
  add teardown.
- **`tmp_path`** (a `Path` to a unique temp dir) and **`monkeypatch`** (patch env vars, attributes,
  `os.chdir`) are built-in fixtures — use them instead of touching the real filesystem or global state.

## `parametrize` instead of copy-paste

```python
@pytest.mark.parametrize(
    ("value", "expected"),
    [
        ("admin", True),
        ("editor", True),
        ("superuser", False),
        ("", False),
    ],
)
def test_is_role(value: str, expected: bool) -> None:
    assert is_role(value) is expected
```

One test, many cases; a failure names the case that broke. Add `ids=[...]` for readable case labels.
Reserve `@pytest.mark.parametrize` for genuine input/output variation — not to hide several *different*
behaviors in one test.

## Testing that something raises

```python
def test_parse_rejects_empty() -> None:
    with pytest.raises(ValueError, match="empty"):
        parse("")
```

Assert the exception **type** and, with `match`, a fragment of the message — half a function's contract
is what it *rejects*. Don't wrap the call in a bare `try/except` in a test; `pytest.raises` is the
assertion.

## What to unit-test

- Pure functions, transforms, parsers, and the narrow logic of a class — the code with branches and edge
  cases.
- The **error branches**, not only the happy path: empty input, `None`, boundary values, the raised
  exception.
- Do not test the language or the stdlib; test *your* logic. A test that only asserts a dataclass stores
  what you passed it is testing `@dataclass`, not you.
