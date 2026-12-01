#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

setup() {
    SCRIPT="${BATS_TEST_DIRNAME}/make-fixture.sh"
    FLOOR_GUARD="${BATS_TEST_DIRNAME}/../../config/skills/ship-check/scripts/floor-guard"
    SPEC_STATE="${BATS_TEST_DIRNAME}/../../config/home/bin/spec-state"
    FIXTURE="$BATS_TEST_TMPDIR/shop"
}

@test "an existing DIR is refused" {
    mkdir "$FIXTURE"
    run --separate-stderr "$SCRIPT" "$FIXTURE"
    [[ "$status" -eq 64 ]]
    [[ "$stderr" == *"already exists"* ]]
}

@test "the flawed branch's spec and plan are in format, and read as built" {
    "$SCRIPT" "$FIXTURE" >/dev/null
    cd "$FIXTURE"
    git switch -q feat/discount
    run --separate-stderr "$SPEC_STATE" check
    [[ "$status" -eq 0 ]]
    run --separate-stderr "$SPEC_STATE"
    [[ "$output" = $'slug: discount\ndir: spec/discount\nstate: built' ]]
}

@test "floor-guard stops the flawed branch on exactly its two planted findings" {
    "$SCRIPT" "$FIXTURE" >/dev/null
    cd "$FIXTURE"
    git switch -q feat/discount
    run --separate-stderr "$FLOOR_GUARD"
    [[ "$status" -eq 1 ]]
    [[ "$output" = $'[silenced-checker] shop/discount.py:4\n[test-made-easier] tests/test_discount.py:14' ]]
}
