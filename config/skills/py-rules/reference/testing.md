# Testing

```python
result: User = load_untyped()        # passes: Any is accepted, nothing is checked
assert_type(load_untyped(), User)    # fails: Expression is of type "Any", not "User"
```

`assert_type` is a no-op at runtime and compares exact types. `reveal_type` is for debugging; remove it before committing. After writing a new pin, change the asserted type once and confirm mypy goes red.

Rejected misuse and brand separation, in a never-called function so nothing runs them:

```python
def _rejected_misuse(u: Branded[str, UserIdBrand]) -> None:
    parse_id(42)  # type: ignore[arg-type]  # a number is not a valid id
    take_order(u)  # type: ignore[arg-type]  # UserId is not OrderId
```

If a refactor widens `parse_id` or collapses the brands, the ignore becomes unused and `warn_unused_ignores` (in strict) fails the check.
