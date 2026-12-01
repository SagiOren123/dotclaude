# Sources

| Question | Authority |
|---|---|
| Behavior: syntax, `with`, `match`, the data model | Language Reference, <https://docs.python.org/3/reference/> |
| A stdlib module, function, or class | Library Reference, <https://docs.python.org/3/library/> |
| Which version added or changed it | What's New, <https://docs.python.org/3/whatsnew/>; cite it for every version claim |
| A static-typing rule (assignability, variance, narrowing) | The typing specification, <https://typing.python.org/en/latest/spec/>, which supersedes per-PEP prose |
| An exact guarantee or rationale | The PEP itself, with status Final, <https://peps.python.org/> |
| A tool option | uv <https://docs.astral.sh/uv/>, ruff <https://docs.astral.sh/ruff/>, mypy <https://mypy.readthedocs.io/>, pyright <https://microsoft.github.io/pyright/>, pyrefly <https://pyrefly.org/>, pydantic <https://docs.pydantic.dev/>; date any "current version" claim |

When unsure of a typing rule, reproduce it in a scratch file under `mypy --strict` before stating it.
