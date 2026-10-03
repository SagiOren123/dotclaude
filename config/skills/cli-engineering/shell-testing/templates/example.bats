#!/usr/bin/env bats
# Bats tests for a CLI script. Run: bats example.bats
#
# `run --separate-stderr` needs bats-core 1.5.0. Declare it, or bats prints BW02.

bats_require_minimum_version 1.5.0

setup() {
    # BATS_TEST_DIRNAME is this file's directory; resolve the script relative to it.
    SCRIPT="${BATS_TEST_DIRNAME}/../examples/greet"
    # BATS_TEST_TMPDIR is created per test and removed afterwards.
    cd "$BATS_TEST_TMPDIR" || exit 1
}

# --- the interface contract ------------------------------------------------

@test "--help goes to stdout and exits 0" {
    run --separate-stderr "$SCRIPT" --help
    [ "$status" -eq 0 ]
    [[ "$output" == *Usage:* ]]
    [ -z "$stderr" ]
}

@test "an unknown option goes to stderr and exits EX_USAGE" {
    run --separate-stderr "$SCRIPT" --bogus
    [ "$status" -eq 64 ]
    [ -z "$output" ]
    [[ "$stderr" == *"unknown option"* ]]
}

@test "no operand is a usage error" {
    run "$SCRIPT"
    [ "$status" -eq 64 ]
}

@test "-- stops option parsing" {
    run "$SCRIPT" -- -weird
    [ "$status" -eq 0 ]
    [ "$output" = "-weird" ]
}

# --- the data path ---------------------------------------------------------

@test "the operand is echoed on stdout" {
    run "$SCRIPT" hello
    [ "$status" -eq 0 ]
    [ "$output" = "hello" ]
}

@test "stdout stays clean when stderr is discarded" {
    run bash -c "'$SCRIPT' hello 2>/dev/null"
    [ "$output" = "hello" ]
}

# --- edge cases ------------------------------------------------------------

@test "an operand containing spaces survives" {
    run "$SCRIPT" "two words"
    [ "$output" = "two words" ]
}

@test "an operand containing a newline survives" {
    run "$SCRIPT" "$(printf 'a\nb')"
    [ "${lines[0]}" = "a" ]
    [ "${lines[1]}" = "b" ]
}

@test "an empty operand is accepted" {
    run "$SCRIPT" ""
    [ "$status" -eq 0 ]
}
