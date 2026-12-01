# Tests

- Without `bats_require_minimum_version 1.5.0`, a file that uses `run --separate-stderr` makes bats print `BW02` on every run. Without `--separate-stderr`, `$output` merges both streams and the stream contract cannot be tested.
- Resolve the script under test from `$BATS_TEST_DIRNAME`, never from the caller's cwd. A bare command in a test aborts it on failure (bats runs tests under `set -e`); use `run` to get `$status`.
- **Signals in bats.** `bash script & kill -INT $!` never fires the script's `INT` trap ([Signals](streams-and-exit.md#signals)). Reset the `SIGINT` disposition before `exec`, keep the foreground child short (the trap waits for it), and assert the effect as well as the status (temp file gone, lock released). `SIGTERM` needs no reset.

  ```bash
  @test "an interrupted script exits 130" {
      perl -e '$SIG{INT} = "DEFAULT"; exec @ARGV' bash "$SCRIPT" &
      local pid=$! st=0
      sleep 0.2
      kill -INT "$pid" 2>/dev/null || true
      wait "$pid" 2>/dev/null || st=$?
      [ "$st" -eq 130 ]
  }
  ```

- **ShellSpec** without a `.shellspec` at the project root warns `Not a shellspec project directory` and runs specs under `/bin/sh` (dash on Debian and Ubuntu), so bashisms fail for reasons unrelated to the script. Wrap the script in a function so `When run` can call it: `greet() { "${SHELLSPEC_PROJECT_ROOT}/examples/greet" "$@"; }`. `The output` merges both streams.
- ShellSpec's DSL breaks the linters: ShellCheck reports SC2286 on a `''` line, and `shfmt` strips the indentation it relies on. Bats does not: ShellCheck parses `@test` blocks, and `shfmt` reads the bats dialect from the `.bats` extension (checked with ShellCheck 0.11 and shfmt 3.14), so the Gate's checks apply to tests too.
- Starting points: `templates/example.bats` and `templates/example_spec.sh` (the interface contract, green against `examples/greet`), `.shellspec` and `.shellcheckrc` (copy to the project root; the second sets `source-path` and the Gate's three `-o` checks, so a plain `shellcheck -x` matches the Gate), and `tests/lib.bats` (a real suite, including the `INT` and `TERM` tests). `tooling/` holds a sample pre-commit config; the shared `~/.claude/hooks/lint-edit` hook runs the checks on every shell file Claude Code edits. `tooling/setup.md` explains both.
