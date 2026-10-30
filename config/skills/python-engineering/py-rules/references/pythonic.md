# Pythonic core

The idioms that separate Python-shaped code from a translation of another language. Source: the Zen
(PEP 20), PEP 8, and the Language Reference.

## EAFP over LBYL

**Easier to Ask Forgiveness than Permission.** Attempt the operation and handle the failure, rather than
checking every precondition first (Look Before You Leap). LBYL races — the world can change between the
check and the use — and it clutters the happy path.

```python
# LBYL — races, and verbose:
if key in config:
    value = config[key]
else:
    value = default

# EAFP — the intent, and atomic:
try:
    value = config[key]
except KeyError:
    value = default
```

**Catch the specific exception.** `except KeyError`, not `except Exception`, and never bare `except:`
(which also catches `KeyboardInterrupt`/`SystemExit`). A broad catch that logs-and-continues hides the
bug you needed to see. If you truly must catch broadly, re-raise or narrow — see
[`anti-patterns.md`](anti-patterns.md).

## Truthiness — but not for `None` or `0`

Empty containers and empty strings are falsy; use it: `if not items:` beats `if len(items) == 0:`. But
when a value could legitimately be `0`, `""`, or `[]`, test identity explicitly: `if value is None:`, not
`if not value:` — otherwise a valid `0` takes the `None` branch.

## Comprehensions and generators over accumulation loops

When a loop's whole body is "append a transform" or "append if a condition," it is a comprehension:

```python
# Instead of:
result = []
for u in users:
    if u.active:
        result.append(u.name)

# Write:
result = [u.name for u in users if u.active]
```

Use a **generator expression** (parentheses, or a `yield` function) when the sequence is large or you
consume it once — it never builds the intermediate list:

```python
total = sum(line.cost for line in invoice)          # no temporary list
first_match = next((u for u in users if u.admin), None)
```

Do not nest a comprehension three levels deep to prove a point — past two `for`/`if` clauses, a plain
loop reads better. Clarity wins.

## Unpacking, `enumerate`, `zip`

```python
first, *rest = values          # star-unpacking
for i, item in enumerate(items):        # not `for i in range(len(items))`
    ...
for name, score in zip(names, scores, strict=True):   # strict=True catches length mismatch
    ...
```

`range(len(x))` and manual index bookkeeping are almost always a missed `enumerate`/`zip`.

## f-strings, and t-strings for safe templating

**f-strings** are the default interpolation — `f"{user.name} scored {score:.1f}"`. Use `=` for debug
(`f"{value=}"`). Never build strings with `+` concatenation or `%`. Logging is the exception (ruff
`G004`): pass `%s` args (`log.info("%s took %.3fs", label, t)`) so formatting is skipped when the level
is off.

**t-strings** (PEP 750, Python 3.14) return a `Template` capturing the static and interpolated parts
*separately*, so a library can process them safely — the injection-resistant path for SQL/HTML/shell
where an f-string would eagerly build an unsafe string. Reach for a t-string when the interpolation
crosses a trust boundary and a t-string-aware API exists.

## The walrus `:=` — in moderation

Assignment-expressions shine in a `while` read loop or to avoid recomputing inside a comprehension:

```python
while (chunk := stream.read(8192)):
    process(chunk)
```

Do not use them to cram two ideas onto one line where two statements read better.
