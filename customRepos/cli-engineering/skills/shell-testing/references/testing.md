# Testing Shell Scripts

## What to test

A CLI's interface *is* its contract. Test the contract before the internals — those tests survive every rewrite.

**The six invocations that catch the most real bugs:**

| Invocation | Assert |
|---|---|
| `script --help` | stdout non-empty, stderr empty, exit 0 |
| `script --version` | stdout non-empty, exit 0, **constant** name |
| `script --bogus` | stdout empty, stderr non-empty, exit 64 |
| `script` (no args, if required) | usage on stderr, non-zero |
| `script -- -weird` | `-weird` treated as an operand, not a flag |
| `script "two words"` | argument survives as one word |

Then the data path, then the edge cases: empty string, embedded newline, leading hyphen, a path with a space.

## Choosing a framework

Both are installed. Both are fine.

| | bats-core | shellspec |
|---|---|---|
| Syntax | `@test "name" { … }`, plain bash | `Describe`/`It`/`When`/`The`, a DSL |
| Assertions | bash `[ ]` / `[[ ]]` | readable matchers |
| stdout/stderr split | `run --separate-stderr` (≥ 1.5.0) | `The stdout` / `The stderr` |
| Parameterized cases | write a loop, or repeat | `Parameters` block |
| Setup cost | none | needs a `.shellspec` file |

**Default to bats.** It is plain bash; there is nothing to learn. Reach for shellspec when you want parameterized cases or the stdout/stderr matchers read better.

## bats

```bash
bats tests/            # run every .bats file in a directory
bats tests/lib.bats    # one file
bats --tap tests/      # TAP output, for CI
bats --filter 'help'   # only tests whose name matches
```

### The things that will bite you

**`run --separate-stderr` needs bats-core 1.5.0.** Without a version declaration bats emits `BW02` and warns on every run. Declare it once at the top:

```bash
bats_require_minimum_version 1.5.0
```

**`$output` merges stdout and stderr** unless you pass `--separate-stderr`, after which `$output` is stdout and `$stderr` is stderr. Testing the stream contract without it is impossible.

**Use `$BATS_TEST_TMPDIR`,** created per test and removed afterwards. Never write to `/tmp` directly; parallel tests collide.

**`$BATS_TEST_DIRNAME`** is the directory of the `.bats` file. Resolve the script under test relative to it, never relative to the caller's `cwd`.

**`$status` and `$output` come from `run`.** A bare command in a test aborts on failure because bats runs with `set -e`.

```bash
@test "example" {
    run --separate-stderr "$SCRIPT" --bogus
    [ "$status" -eq 64 ]
    [ -z "$output" ]
    [[ "$stderr" == *"unknown option"* ]]
}
```

### Signals cannot be tested from a background job

A signal that was ignored when the shell started **cannot be trapped or reset**. Background jobs launched from a non-interactive shell inherit `SIGINT` as `SIG_IGN`. So a test like

```bash
bash script & kill -INT $!; wait $!    # asserts nothing: the INT trap never fires
```

will report exit 0 no matter what traps the script installs. `SIGTERM` is not ignored this way and can be tested:

```bash
@test "a terminated script exits 143" {
    bash "$BATS_TEST_TMPDIR/s.sh" &
    local pid=$!
    sleep 0.2
    kill -TERM "$pid" 2>/dev/null || true
    local st=0
    wait "$pid" 2>/dev/null || st=$?
    [ "$st" -eq 143 ]
}
```

Test the observable effect instead — that cleanup ran, that the temp file is gone — rather than the exit status of an untestable signal. `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-cli-authoring/tests/lib.bats` does exactly this, and says why in a comment.

Note also that bash **defers `SIGINT` until the foreground child completes**. A test that signals a script sleeping for 5 seconds waits 5 seconds.

## shellspec

```bash
shellspec                       # every spec under spec/
shellspec templates/x_spec.sh   # one file
shellspec --format documentation
```

**A `.shellspec` file must exist at the project root.** Without it shellspec warns, and runs your spec under `/bin/sh` rather than bash:

```
--shell bash
```

With it: `Running: /usr/sbin/bash`. Without it: `Running: /bin/sh`. Your bashisms will fail in ways that have nothing to do with the script under test.

`$SHELLSPEC_PROJECT_ROOT` resolves paths. Wrap the script under test in a function so `When run` has something to call.

```
Describe 'greet'
  greet() { "${SHELLSPEC_PROJECT_ROOT}/examples/greet" "$@"; }

  It 'rejects an unknown option'
    When run greet --bogus
    The status should equal 64
    The stdout should equal ''
    The stderr should include 'unknown option'
  End
End
```

`The output` is stdout and stderr combined. `The stdout` and `The stderr` are separate. Prefer the separate ones — they are what makes the stream contract testable.

## Testing a script that has no tests

Before changing a script whose behavior is unclear, pin the behavior you have:

1. Capture what it does now — stdout, stderr, exit status, files touched — for the invocations you care about.
2. Write those observations as tests. They are **characterization** tests: they assert current behavior, not correct behavior.
3. Now change the script. A failing characterization test means you changed something you did not mean to.

Do not "fix" a characterization test to match new behavior without deciding, deliberately, that the old behavior was wrong.

## Never execute an unreviewed script, even to test it

A script that does not handle `--help` ignores it and runs. `script --help` under a test harness will do whatever the script does — including `rm -rf`. Read it first. See `~/gitClones/dotclaude/customRepos/cli-engineering/skills/shell-script-review/`.

Run tests against a fixture directory, never against real data:

```bash
setup() {
    cd "$BATS_TEST_TMPDIR" || exit 1
    mkdir -p fixture && touch fixture/a fixture/b
}
```

### Destructive scripts need overridable roots

A script whose targets are hardcoded `$HOME`-relative paths (`"${HOME}/.config/Foo"`) cannot be tested without mocking `$HOME` (fragile — anything else that reads `$HOME` still hits the real tree) or running `rm -rf` against the developer's files. Neither is acceptable.

Default to the conventional location for normal use, but accept an override so bats can point every destructive call at `$BATS_TEST_TMPDIR`:

```bash
config_path=${HOME}/.config/JetBrains
# …
--config-path) config_path=$2; shift 2 ;;
```

The suite never touches `$HOME`. Every destructive test passes `--config-path` (and peers) at a throwaway fixture. Any script whose "real" location is a fixed OS/user convention should still take that location as a parameter for this reason alone.

## Coverage

There is no meaningful line-coverage tool for bash. Coverage here means: every flag exercised, every exit code produced, every error branch reached. Enumerate them from `--help` and from the `case` statement, and check them off.

If an error branch cannot be reached from any test, it is either dead code or the script cannot fail that way. Both are findings.

## Before you commit

```bash
shellcheck -x -P lib script lib/*.sh
shfmt -i 4 -ci -d script lib/*.sh
bats --tap tests/
```

Static analysis first: it fails faster and its findings are cheaper to fix.

Exclude `*_spec.sh` and `*.bats` from `shellcheck` and `shfmt` — they are DSLs, not bash. `shellcheck` reports `SC2286` on a ShellSpec `''` line, and `shfmt` strips the indentation both rely on.

Wire this with `../../tooling/pre-commit-config.yaml`. This package ships no CI workflow.
