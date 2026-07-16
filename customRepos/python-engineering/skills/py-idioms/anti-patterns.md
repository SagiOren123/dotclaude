# py-idioms Anti-Patterns

Each reads as reasonable and passes a casual review. Each is a bug, a hidden failure, or code fighting
the language.

## Bare `except` (or broad `except Exception`) that swallows

```python
try:
    result = risky()
except Exception:          # ← catches everything, including the bug you needed to see
    result = None
```

This hides `AttributeError`, `TypeError`, a typo — every programming error becomes a silent `None`. Catch
the **specific** exception you can handle (`except TimeoutError:`), and let the rest propagate. A bare
`except:` is worse still: it also eats `KeyboardInterrupt` and `SystemExit`.

## LBYL pre-check that races

```python
if os.path.exists(path):
    with open(path) as f:   # ← the file can vanish between the check and the open
        ...
```

The check and the use are not atomic. Just open it and catch `FileNotFoundError` — EAFP is both simpler
and correct.

## Truthiness test that eats a valid `0` / `""`

```python
def label(count: int | None) -> str:
    if not count:           # ← True for both None AND 0
        return "none"
    return str(count)
```

`0` is a legitimate count and takes the wrong branch. Test `if count is None:` when `None` is the case
you mean.

## `range(len(...))` instead of `enumerate`/`zip`

```python
for i in range(len(names)):
    print(i, names[i])      # ← index bookkeeping Python does for you
```

`for i, name in enumerate(names):`. If you are indexing two lists in lockstep, it's a `zip(..., strict=True)`.

## Manual accumulation loop that is a comprehension

```python
out = []
for x in xs:
    out.append(x * 2)       # ← the whole body is a transform
```

`out = [x * 2 for x in xs]`. And if you only `sum`/`any`/`next` over it, use a generator expression and
build no list at all.

## `os.path` string surgery

```python
full = os.path.join(base, sub, name + ".txt")   # ← stringly-typed paths
if os.path.splitext(full)[1] == ".txt": ...
```

`Path(base) / sub / f"{name}.txt"`, then `.suffix == ".txt"`. `pathlib` is typed, composable, and reads
as paths rather than strings.

## Mutable default argument

```python
def add(item, bucket=[]):   # ← the SAME list is shared across every call
    bucket.append(item)
    return bucket
```

The default is evaluated once at definition, so calls accumulate into one shared list. Use `None`:
`def add(item, bucket=None): bucket = [] if bucket is None else bucket`.

## String-building a query across a trust boundary

```python
cursor.execute(f"SELECT * FROM users WHERE id = {user_id}")   # ← injection
```

An f-string interpolates untrusted input straight into SQL. Use the driver's parameters
(`execute("… WHERE id = ?", (user_id,))`), or a t-string (3.14) with a t-string-aware API — the point of
t-strings is exactly this boundary.

## One 400+ line module that owns errors, results, and every constructor

```
schema.py   # ValidationError, Ok/Err, StringSchema, ObjectSchema, parse, …  ← navigation tax
```

Types can be perfect and the package still hard to work in. **Hard cap: 250 lines per `src` file.**
Extracting `errors.py` while leaving a 400+ line core is not done — split primitives / objects /
combinators until every file fits. Re-export only the public DSL from `__init__.py`. See
[`references/naming-and-structure.md`](references/naming-and-structure.md).
