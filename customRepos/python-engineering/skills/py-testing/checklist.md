# py-testing Checklist

- [ ] **AAA structure**, one behavior per test, a **descriptive name** stating the behavior.
- [ ] **Plain `assert`** with a real assertion on output/state/exception — no test that merely runs the code.
- [ ] **Error branches tested**, not just the happy path — empty/`None`/boundary inputs, and raised exceptions via **`pytest.raises`** (with `match`).
- [ ] **`@pytest.mark.parametrize`** for input/output variation; **fixtures** for setup; **`tmp_path`/`monkeypatch`** instead of real FS/env.
- [ ] **The type check runs in CI** (`mypy --strict src tests`, or pyright strict on the same paths) next to `pytest` — a type regression fails the build.
- [ ] **`typing.assert_type`** pins public return types; the asserted type is **exact**, not `object`/`Any`.
- [ ] **No assertion on an `Any` value** — guarded where `Any` could leak; misuse-rejection pinned with `# type: ignore[code]` that self-cleans.
- [ ] **Coverage is a floor** (`--cov-report=term-missing`), not proof — assertions are sharp; trivia isn't padded for a number.
- [ ] **`hypothesis`** used where a property holds across an input space (round-trips, invariants, idempotence).
- [ ] **Tests are independent and order-free** — no shared mutable module state.
- [ ] **`uv run pytest` and `uv run mypy --strict src tests` both green** — `src`-only mypy is not enough.
