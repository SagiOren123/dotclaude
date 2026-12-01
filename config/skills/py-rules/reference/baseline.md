# Baseline

## Deferred annotations

PEP 649/749 (default in 3.14) evaluate annotations lazily, so `def build() -> Widget:` works with `Widget` defined later in the module, unquoted. `from __future__ import annotations` switches annotations back to *strings*: it changes what `__annotations__` and `annotationlib.get_annotations` return at runtime, which dataclasses, pydantic, and any framework reading annotations raw can see (`typing.get_type_hints` still resolves the strings).
