# Coverage and property-based testing

Coverage as an honest floor, and `hypothesis` for the input space you can't enumerate by hand. Sources:
`pytest-cov` / `coverage.py`, <https://hypothesis.readthedocs.io/>.

## Coverage — a floor, not a target

```bash
uv run pytest --cov=src --cov-report=term-missing
```

```toml
[tool.coverage.report]
show_missing = true
# fail_under = 80        # gate CI on a minimum, once the suite is real
```

- Coverage tells you what code *ran*, not what was *verified*. 100% coverage with weak assertions proves
  little; 80% with sharp assertions on the branch logic proves a lot. Treat a percentage as a floor that
  stops coverage regressing, never as evidence the tests are good.
- **`--cov-report=term-missing`** shows the exact unhit lines — more useful than the headline number for
  finding the untested error branch.
- Don't chase the last few percent by testing trivia (a `__repr__`, a dataclass storing its fields).
  Spend the effort on the code with branches and edge cases.

## `hypothesis` — property-based testing

Where `parametrize` checks the cases *you* thought of, `hypothesis` generates hundreds and searches for a
counterexample, then **shrinks** it to the minimal failing input:

```python
from hypothesis import given, strategies as st

@given(st.text())
def test_parse_id_roundtrips(name: str) -> None:
    assert parse_id(f"user_{name}") == name        # holds for ALL strings, not a handful

@given(st.lists(st.integers()))
def test_sorted_is_idempotent(xs: list[int]) -> None:
    assert sorted(sorted(xs)) == sorted(xs)
```

Reach for it when a **property** should hold across a whole input space:

- **Round-trips** — `decode(encode(x)) == x`, parse/serialize, to/from JSON.
- **Invariants** — output always sorted; length preserved; result within a range.
- **Idempotence / commutativity** — applying twice equals once; order doesn't matter.
- **Model/oracle** — the fast implementation agrees with a slow obviously-correct one.

`hypothesis` finds the empty string, the `NaN`, the surrogate character, the huge list — the edge cases a
hand-written case list quietly omits. It complements example-based tests; it doesn't replace them (a
concrete `parametrize` case still documents the intended behavior most clearly). Property tests
supplement coverage of the input space; they don't change the coverage discipline above.
