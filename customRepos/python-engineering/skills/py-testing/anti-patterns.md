# py-testing Anti-Patterns

Each is a test that runs green and looks like coverage. Each verifies less than it appears to — or
nothing.

## Asserting on an `Any`, which passes against everything

```python
def test_load() -> None:
    result = load_untyped()          # returns Any
    assert_type(result, User)        # ← passes under mypy no matter what result really is
```

`Any` satisfies every type assertion and every `isinstance`. The test proves nothing. Pin the concrete
type only after narrowing/validating, and let `--strict`'s `warn_return_any` flag the leak at the source.

## A test with no real assertion

```python
def test_process() -> None:
    process(data)                    # ← ran it; asserted nothing
```

Executing the code is not testing it — this only catches an exception, not a wrong result. Assert the
output, the state change, or the raised error.

## Testing the language instead of your logic

```python
def test_user_stores_fields() -> None:
    u = User(id=1, name="Ada")
    assert u.id == 1 and u.name == "Ada"     # ← testing @dataclass, not your code
```

This verifies that `@dataclass` assigns fields — which is Python's job, already tested. Spend the test on
*your* branches and edge cases.

## Only the happy path

```python
def test_parse() -> None:
    assert parse("user_42") == "42"          # ← what about "", "order_1", None?
```

The bugs live in the error branches. Test the empty input, the wrong prefix, the boundary, and the raised
exception (`pytest.raises`) — half the contract is what the function *rejects*.

## `try/except` instead of `pytest.raises`

```python
def test_rejects_empty() -> None:
    try:
        parse("")
    except ValueError:
        pass                          # ← passes even if parse("") never raises
    else:
        pass
```

If `parse("")` doesn't raise, this test still passes — it asserts nothing. Use
`with pytest.raises(ValueError):`, which *fails* when the exception doesn't happen.

## The type check not run in CI

Runtime tests are green, `mypy` is only ever run in someone's editor — so a type regression ships. The
type layer is only coverage if the checker **runs in the pipeline**. Put `mypy --strict src tests` in the test job
next to `pytest`.

## A type test that can never fail

```python
def test_return_type() -> None:
    assert_type(parse_id("user_1"), object)   # ← everything is an object; always passes
```

Asserting against too-wide a type (`object`, or the type it already obviously is) makes the assertion
unfalsifiable. Assert the exact type, and sanity-check it by breaking the type once and confirming `mypy`
goes red.

## Order-dependent tests sharing mutable state

```python
_cache: dict[str, int] = {}          # ← module-level state two tests both touch

def test_a() -> None: _cache["x"] = 1
def test_b() -> None: assert "x" in _cache    # passes only if test_a ran first
```

Tests must be independent and order-free. Use a fixture that builds fresh state per test; never share a
mutable module global between tests.
