#!/usr/bin/env bats
# Tests for lib/. Run: bats tests/lib.bats


bats_require_minimum_version 1.5.0
setup() {
    LIB="${BATS_TEST_DIRNAME}/../lib"
    # shellcheck source=/dev/null
    . "$LIB/sysexits.sh"; . "$LIB/color.sh"; . "$LIB/log.sh"
    . "$LIB/require.sh"; . "$LIB/prompt.sh"; . "$LIB/cleanup.sh"
    . "$LIB/retry.sh";   . "$LIB/table.sh"
}

@test "log_info writes to stderr, never stdout" {
    run --separate-stderr bash -c ". $LIB/color.sh; . $LIB/log.sh; log_info hi"
    [ -z "$output" ]
    [[ "$stderr" == *hi* ]]
}

@test "CLI_QUIET silences log_info" {
    run bash -c ". $LIB/color.sh; . $LIB/log.sh; CLI_QUIET=1 log_info hi 2>&1"
    [ -z "$output" ]
}

@test "color is disabled when stdout is not a TTY" {
    color_init 1
    [ -z "$C_RED" ]
}

@test "NO_COLOR disables color" {
    NO_COLOR=1 run color_supported 2
    [ "$status" -ne 0 ]
}

@test "TERM=dumb disables color" {
    TERM=dumb run color_supported 2
    [ "$status" -ne 0 ]
}

@test "require_command exits EX_UNAVAILABLE when missing" {
    run require_command definitely-not-a-real-command
    [ "$status" -eq 69 ]
}

@test "require_commands reports every missing command at once" {
    run require_commands bash nope1 nope2
    [[ "$output" == *nope1* ]]
    [[ "$output" == *nope2* ]]
}

@test "require_file exits EX_NOINPUT" {
    run require_file /nonexistent-path-xyz
    [ "$status" -eq 66 ]
}

@test "ask_yes_no refuses to hang without a TTY" {
    run bash -c ". $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/prompt.sh; ask_yes_no 'go?' </dev/null"
    [ "$status" -eq 64 ]
}

@test "CLI_ASSUME_YES answers yes without prompting" {
    CLI_ASSUME_YES=1 run ask_yes_no 'go?'
    [ "$status" -eq 0 ]
}

@test "retry reports failure after N attempts" {
    run retry 2 0 false
    [ "$status" -ne 0 ]
}

@test "retry succeeds once the command succeeds" {
    run retry 3 0 true
    [ "$status" -eq 0 ]
}

@test "retry with delay=0 does not kill the caller under set -e" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/retry.sh; retry 2 0 false 2>/dev/null || echo survived"
    [[ "$output" == *survived* ]]
}

@test "make_tempdir registers for cleanup and is removed on exit" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh; cleanup_init; make_tempdir d; printf '%s' \"\$d\""
    [ -n "$output" ]
    [ ! -d "$output" ]
}

@test "make_tempfile is removed on exit" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh; cleanup_init; make_tempfile f; printf '%s' \"\$f\""
    [ -n "$output" ]
    [ ! -e "$output" ]
}

@test "acquire_lock is mutually exclusive" {
    local dir; dir="$(mktemp -d)"
    run acquire_lock "$dir/lock"
    [ "$status" -eq 0 ]
    run acquire_lock "$dir/lock"
    [ "$status" -ne 0 ]
    rm -rf "$dir"
}

@test "print_table passes tabs through with --plain" {
    run bash -c "printf 'A\tB\n' | CLI_PLAIN=1 bash -c '. $LIB/table.sh; print_table' | od -An -c | grep -c '\\\\t'"
    [ "$output" -ge 1 ]
}

@test "cleanup_init makes a terminated script exit 143, not 0" {
    cat > "$BATS_TEST_TMPDIR/s.sh" <<EOF
. $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh
cleanup_init
sleep 1
EOF
    bash "$BATS_TEST_TMPDIR/s.sh" &
    local pid=$!
    sleep 0.2
    kill -TERM "$pid" 2>/dev/null || true
    local st=0
    wait "$pid" 2>/dev/null || st=$?
    [ "$st" -eq 143 ]
}

@test "cleanup still runs when the script is signalled" {
    local marker="$BATS_TEST_TMPDIR/marker"
    cat > "$BATS_TEST_TMPDIR/c.sh" <<EOF
. $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh
cleanup_init
touch "$marker"
cleanup_register "$marker"
sleep 1
EOF
    bash "$BATS_TEST_TMPDIR/c.sh" &
    local pid=$!
    sleep 0.2
    kill -TERM "$pid" 2>/dev/null || true
    wait "$pid" 2>/dev/null || true
    [ ! -e "$marker" ]
}

# NOTE: there is deliberately no test asserting SIGINT -> 130.
# A signal that was ignored when the shell started cannot be trapped, and
# background jobs in a non-interactive shell inherit SIGINT as ignored. Under a
# test runner the INT trap therefore never fires, and the script exits 0. The
# behaviour is real (see anti-patterns.md) but not testable from a background job.
