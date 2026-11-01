# Testing Shell Scripts

Both bats-core and ShellSpec are installed. **Default to bats**: it is plain bash, with nothing to learn. Use ShellSpec when you want parameterized cases or its stdout/stderr matchers.

A test harness executes the script, so read it first (`SKILL.md`, "Read before you run"), and point it at a fixture in `$BATS_TEST_TMPDIR`, never at real data.

## What to test

A CLI's interface *is* its contract. Test the contract before the internals: those tests survive every rewrite.

| Invocation | Assert |
|---|---|
| `script --help`, `--version`, `--bogus` | what the Gate's probes in `SKILL.md` check, as assertions |
| `script` (no args, if required) | a usage error, the same shape as `--bogus` |
| `script -- -weird` | `-weird` treated as an operand, not a flag |
| `script "two words"` | argument survives as one word |

Then the data path, then the edge cases: empty string, embedded newline, leading hyphen, a path with a space.

## Start from a template

| File | What |
|---|---|
| `templates/example.bats` | The contract above in bats, green against `examples/greet` |
| `templates/example_spec.sh` | The same contract in ShellSpec, green |
| `.shellspec` | The project marker ShellSpec requires. Copy it to the project root. |
| `examples/greet` | A tiny conforming script the templates test against |
| `tests/lib.bats` | A real suite for `lib/`, including the `INT` and `TERM` signal tests |

From this skill's directory:

```bash
bats templates/example.bats
shellspec templates/example_spec.sh
```

## Choosing a framework

| | bats-core | shellspec |
|---|---|---|
| Syntax | `@test "name" { … }`, plain bash | `Describe`/`It`/`When`/`The`, a DSL |
| Assertions | bash `[ ]` / `[[ ]]` | readable matchers |
| stdout/stderr split | `run --separate-stderr` (≥ 1.5.0) | `The stdout` / `The stderr` |
| Parameterized cases | write a loop, or repeat | `Parameters` block |
| Setup cost | none | needs a `.shellspec` file |

## bats

```bash
bats tests/            # run every .bats file in a directory
bats tests/lib.bats    # one file
bats --tap tests/      # TAP output, for CI
bats --filter 'help'   # only tests whose name matches
```

**`run --separate-stderr` needs bats-core 1.5.0.** Declare it once at the top, or bats prints `BW02` on every run:

```bash
bats_require_minimum_version 1.5.0
```

**`$output` merges stdout and stderr** unless you pass `--separate-stderr`, after which `$output` is stdout and `$stderr` is stderr. Without it the stream contract cannot be tested at all.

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

### Signals

**A background job starts with `SIGINT` ignored, and bash cannot trap a signal ignored at startup.** In a non-interactive shell such as bats, `bash script & kill -INT $!` never fires the script's `INT` trap, and it exits 0 whatever traps it installs. Why a script needs that trap at all: [anti-patterns.md](anti-patterns.md). Reset the disposition before `exec`:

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

`SIGTERM` is not ignored this way and needs no reset.

The trap runs only once the foreground child exits, so keep that child short: signal a script that is in `sleep 5` and the test waits five seconds.

Assert the observable effect as well as the status: the temp file is gone, the lock is released.

## ShellSpec

```bash
shellspec                       # every spec under spec/
shellspec templates/x_spec.sh   # one file
shellspec --format documentation
```

**A `.shellspec` file must exist at the project root.** Without one, ShellSpec warns `Not a shellspec project directory` and runs specs under the shell that runs `shellspec` itself: `/bin/sh`, which is dash on Debian and Ubuntu. Your bashisms then fail for reasons that have nothing to do with the script under test. The file needs one line:

```
--shell bash
```

`$SHELLSPEC_PROJECT_ROOT` resolves paths. Wrap the script under test in a function so `When run` has something to call:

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

`The output` is stdout and stderr combined. `The stdout` and `The stderr` are separate. Prefer the separate ones: they are what makes the stream contract testable.

## Testing a script that has no tests

Before changing a script whose behavior is unclear, pin the behavior you have:

1. Capture what it does now — stdout, stderr, exit status, files touched — for the invocations you care about.
2. Write those observations as tests. They are **characterization** tests: they assert current behavior, not correct behavior.
3. Now change the script. A failing characterization test means you changed something you did not mean to.

Edit a characterization test to match new behavior only after deciding, deliberately, that the old behavior was wrong.

## Destructive scripts need overridable roots

A script whose targets are hardcoded `$HOME`-relative paths (`"${HOME}/.config/Foo"`) cannot be tested without mocking `$HOME` (fragile: anything else that reads `$HOME` still hits the real tree) or running `rm -rf` against the developer's files.

Default to the conventional location for normal use, but accept an override, so bats can point every destructive call at `$BATS_TEST_TMPDIR`:

```bash
config_path=${HOME}/.config/JetBrains
# …
--config-path) config_path=$2; shift 2 ;;
```

The suite never touches `$HOME`: every destructive test passes `--config-path` (and its peers) a throwaway fixture.

```bash
setup() {
    cd "$BATS_TEST_TMPDIR" || exit 1
    mkdir -p fixture && touch fixture/a fixture/b
}
```

## Coverage

There is no useful line-coverage tool for bash. Coverage means: every flag exercised, every exit code produced, every error branch reached. Enumerate them from `--help` and from the `case` statement, and check them off.

An error branch no test can reach is either dead code or unreachable by construction. Both are findings: report them.

## Before you commit

Run the Gate in `SKILL.md`. Static analysis goes first: it fails faster, and its findings are cheaper to fix.

Exclude `*_spec.sh` and `*.bats` from `shellcheck` and `shfmt`: they are DSLs, not bash. `shellcheck` reports `SC2286` on a ShellSpec `''` line, and `shfmt` strips the indentation both rely on.

To run the checks on every commit in a project, start from the sample pre-commit config at `~/gitClones/dotclaude/config/skills/cli-engineering/tooling/pre-commit-config.yaml`. To run them on every shell file Claude Code edits, use the hook in `tooling/hooks/` beside it; setup is in `tooling/setup.md`.
