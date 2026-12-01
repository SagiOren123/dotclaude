# Code

- **Truthiness.** `if not count: return "none"` sends a legitimate `0` down the `None` branch. `if not items:` is fine where empty is the case you mean.
- **t-strings** (PEP 750) return a `Template` holding the static and interpolated parts separately, so a library can escape the interpolations; an f-string has already built the unsafe string. Without a t-string-aware API, use the driver's parameters: `execute("… WHERE id = ?", (user_id,))`.
- **Import time.** Import-time side effects make import order load-bearing and slow every test that touches the module. A function-local import is for breaking a cycle or deferring a heavy optional dependency, not the default.
