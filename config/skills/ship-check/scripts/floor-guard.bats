#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

setup() {
    SCRIPT="${BATS_TEST_DIRNAME}/floor-guard"
    cd "$BATS_TEST_TMPDIR" || exit 1
    git init -q repo
    cd repo || exit 1
    git config user.email t@example.invalid
    git config user.name t
    mkdir tests
    printf 'def f():\n    return 1\n' >app.py
    printf 'def test_f():\n    assert f() == 1\n    assert f() != 2\n' >tests/test_app.py
    printf 'def test_g():\n    assert True\n' >tests/test_other.py
    git add -A
    git commit -qm base
    git tag base
}

@test "--help goes to stdout and exits 0" {
    run --separate-stderr "$SCRIPT" --help
    [[ "$status" -eq 0 ]]
    [[ "$output" == Usage:* ]]
    [[ -z "$stderr" ]]
}

@test "--version prints the constant name" {
    ln -s "$SCRIPT" renamed
    run --separate-stderr ./renamed --version
    [[ "$status" -eq 0 ]]
    [[ "$output" = "floor-guard 0.3.0" ]]
}

@test "an unknown option is a usage error, exit 2" {
    run --separate-stderr "$SCRIPT" --bogus
    [[ "$status" -eq 2 ]]
    [[ -z "$output" ]]
    [[ "$stderr" = "floor-guard: error: unknown option: --bogus"$'\n'"Try 'floor-guard --help' for more information." ]]
}

@test "--base without a value is a usage error" {
    run --separate-stderr "$SCRIPT" --base
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"requires a value"* ]]
}

@test "outside a git work tree it cannot run, exit 2" {
    cd "$BATS_TEST_TMPDIR"
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"not inside a git work tree"* ]]
}

@test "without origin/HEAD or --base it cannot run, exit 2" {
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"pass --base"* ]]
}

@test "an unchanged tree is clean" {
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "an added suppression is flagged with its location, never its text" {
    printf 'def f():\n    return 1  # noqa: E501 hunter2\n' >app.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[silenced-checker] app.py:2" ]]
    [[ "$stderr" != *hunter2* ]]
}

@test "removing a suppression is silent" {
    printf 'x = 1  # noqa\n' >lib.py
    git add lib.py
    git commit -qm noqa
    git tag base2
    printf 'x = 1\n' >lib.py
    run --separate-stderr "$SCRIPT" --base base2
    [[ "$status" -eq 0 ]]
}

@test "a skip in an untracked file is flagged" {
    printf 'import pytest\n\n@pytest.mark.skip\ndef test_h():\n    pass\n' >tests/test_new.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[test-made-easier] tests/test_new.py:3" ]]
}

@test "a deleted test file is flagged" {
    git rm -q tests/test_other.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[test-deleted] tests/test_other.py:0" ]]
}

@test "an assertion removed from a surviving test is flagged" {
    printf 'def test_f():\n    assert f() == 1\n' >tests/test_app.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[assertion-removed] tests/test_app.py:3" ]]
}

@test "an assertion rewritten in place is not flagged" {
    printf 'def test_f():\n    assert f() == 1\n    assert f() != 3\n' >tests/test_app.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
}

@test "a stub is flagged as unfinished work" {
    printf 'def f():\n    raise NotImplementedError\n' >app.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[unfinished-work] app.py:2" ]]
}

@test "--exclude skips a matching path" {
    mkdir -p "vendor dir"
    printf 'x = 1  # type: ignore\n' >"vendor dir/lib.py"
    run --separate-stderr "$SCRIPT" --base base --exclude 'vendor dir/**'
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "an untracked file with a non-ASCII name is scanned" {
    printf 'y = 1  # noqa\n' >tëst.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[silenced-checker] tëst.py:1" ]]
}

@test "an untracked nested repo is skipped out loud, not read as clean silently" {
    git init -q sub
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"skipped sub/"* ]]
}

@test "a path with a space is reported without git's trailing tab" {
    printf '@test "x" {\n    [ 1 -eq 1 ]\n}\n' >"tests/my test.bats"
    git add -A
    git commit -qm space
    git tag base2
    printf '@test "x" {\n    skip\n    [ 1 -eq 1 ]\n}\n' >"tests/my test.bats"
    run --separate-stderr "$SCRIPT" --base base2
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[test-made-easier] tests/my test.bats:2" ]]
}

@test "skip and todo calls outside a test file are not findings" {
    mkdir -p src
    printf 'fn f() { v.iter().skip(1); }\n' >src/lib.rs
    printf 'cursor.skip(10).todo(1)\n' >src/db.ts
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
}

@test "focused and skipped tests are flagged in their forms" {
    printf "it.only('a', () => {})\nit.skip('b', () => {})\n" >tests/a.test.ts
    printf 'class T:\n    def test_a(self):\n        self.skipTest("x")\n' >tests/test_skip.py
    mkdir -p src
    printf '#[test]\n#[ignore = "slow"]\nfn t() {}\n' >src/lib.rs
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" == *"[test-made-easier] tests/a.test.ts:1"* ]]
    [[ "$output" == *"[test-made-easier] tests/a.test.ts:2"* ]]
    [[ "$output" == *"[test-made-easier] tests/test_skip.py:3"* ]]
    [[ "$output" == *"[test-made-easier] src/lib.rs:2"* ]]
}

@test "a mention of NotImplementedError is not unfinished work" {
    printf 'try:\n    f()\nexcept NotImplementedError:\n    raise\n' >handler.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
}

@test "a bats-assert line removed from a test is flagged" {
    printf '@test "x" {\n    run true\n    assert_success\n    assert_output ""\n}\n' >tests/b.bats
    git add -A
    git commit -qm bats
    git tag base2
    printf '@test "x" {\n    run true\n    assert_success\n}\n' >tests/b.bats
    run --separate-stderr "$SCRIPT" --base base2
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[assertion-removed] tests/b.bats:4" ]]
}

@test "a test moved out of the test tree counts as deleted" {
    git mv tests/test_other.py other_moved.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[test-deleted] tests/test_other.py:0" ]]
}

@test "a tagged debug log left in is flagged" {
    printf 'def f():\n    print("[DEBUG-a4f2] f called")\n    return 1\n' >app.py
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[debug-log] app.py:2" ]]
}

@test "an allow-file line drops its rule on its path, and only that" {
    printf 'def f():\n    return 1  # noqa\n' >app.py
    printf 'x = 1  # noqa\n' >lib.py
    printf '# accepted findings\n\nsilenced-checker app.py fixture text, decided in review\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[silenced-checker] lib.py:1" ]]
    [[ "$stderr" == *"1 finding(s) allowed by .floor-guard-allow"* ]]
    [[ "$stderr" != *"matches no finding"* ]]
}

@test "allowing every finding is clean" {
    printf 'def f():\n    return 1  # noqa\n' >app.py
    printf 'silenced-checker app.py fixture text\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "an allow-file line for another rule keeps the finding" {
    printf 'def f():\n    return 1  # noqa\n' >app.py
    printf 'test-made-easier app.py not this rule\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[silenced-checker] app.py:2" ]]
    [[ "$stderr" == *".floor-guard-allow:1 matches no finding"* ]]
}

@test "an allow-file line without a reason cannot run, exit 2" {
    printf 'silenced-checker app.py\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *".floor-guard-allow:1: needs a rule, a path and a reason"* ]]
}

@test "an allow-file line with an unknown rule cannot run" {
    printf 'silenced app.py a typo\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *".floor-guard-allow:1: unknown rule: silenced"* ]]
}

@test "the allow file itself is not scanned" {
    printf 'silenced-checker app.py keeps a # noqa on purpose\n' >.floor-guard-allow
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "a pattern quoted in prose is not a finding" {
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    printf 'Add `# noqa` and `it.skip(` only with a reason; never `todo!()`.\n' >tests/NOTES.md
    printf 'skip\n' >notes.txt
    run --separate-stderr "$SCRIPT" --base base
    [[ "$status" -eq 0 ]]
}
