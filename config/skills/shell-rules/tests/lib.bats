#!/usr/bin/env bats
# Tests for lib/. Run: bats tests/lib.bats
# shellcheck disable=SC1091 # lib/ is sourced through $LIB, which shellcheck cannot follow

bats_require_minimum_version 1.5.0
setup() {
    LIB="${BATS_TEST_DIRNAME}/../lib"
    . "$LIB/sysexits.sh"
    . "$LIB/color.sh"
    . "$LIB/log.sh"
    . "$LIB/require.sh"
    . "$LIB/prompt.sh"
    . "$LIB/cleanup.sh"
    . "$LIB/retry.sh"
    . "$LIB/table.sh"
}

@test "log_info writes to stderr, never stdout" {
    run --separate-stderr bash -c ". $LIB/color.sh; . $LIB/log.sh; log_info hi"
    [[ -z "$output" ]]
    [[ "$stderr" == *hi* ]]
}

@test "CLI_QUIET silences log_info" {
    run bash -c ". $LIB/color.sh; . $LIB/log.sh; CLI_QUIET=1 log_info hi 2>&1"
    [[ -z "$output" ]]
}

@test "usage_error prints the message and a --help pointer, and exits EX_USAGE" {
    run --separate-stderr bash -c ". $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; CLI_INVOKED_AS=tool; usage_error 'unknown option: --bogus'"
    [[ "$status" -eq 64 ]]
    [[ -z "$output" ]]
    [[ "$stderr" = "tool: error: unknown option: --bogus"$'\n'"Try 'tool --help' for more information." ]]
}

@test "color is disabled when stdout is not a TTY" {
    color_init 1
    [[ -z "$C_RED" ]]
}

@test "NO_COLOR disables color" {
    NO_COLOR=1 run color_supported 2
    [[ "$status" -ne 0 ]]
}

@test "TERM=dumb disables color" {
    TERM=dumb run color_supported 2
    [[ "$status" -ne 0 ]]
}

@test "require_command exits EX_UNAVAILABLE when missing" {
    run require_command definitely-not-a-real-command
    [[ "$status" -eq 69 ]]
}

@test "require_commands reports every missing command at once" {
    run require_commands bash nope1 nope2
    [[ "$output" == *nope1* ]]
    [[ "$output" == *nope2* ]]
}

@test "require_file exits EX_NOINPUT" {
    run require_file /nonexistent-path-xyz
    [[ "$status" -eq 66 ]]
}

@test "ask_yes_no refuses to hang without a TTY" {
    run bash -c ". $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/prompt.sh; ask_yes_no 'go?' </dev/null"
    [[ "$status" -eq 64 ]]
}

@test "CLI_ASSUME_YES answers yes without prompting" {
    CLI_ASSUME_YES=1 run ask_yes_no 'go?'
    [[ "$status" -eq 0 ]]
}

@test "retry reports failure after N attempts" {
    run retry 2 0 false
    [[ "$status" -ne 0 ]]
}

@test "retry succeeds once the command succeeds" {
    run retry 3 0 true
    [[ "$status" -eq 0 ]]
}

@test "retry with delay=0 does not kill the caller under set -e" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/retry.sh; retry 2 0 false 2>/dev/null || echo survived"
    [[ "$output" == *survived* ]]
}

@test "make_tempdir registers for cleanup and is removed on exit" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh; cleanup_init; make_tempdir d; printf '%s' \"\$d\""
    [[ -n "$output" ]]
    [[ ! -d "$output" ]]
}

@test "make_tempfile is removed on exit" {
    run bash -c "set -euo pipefail; . $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh; cleanup_init; make_tempfile f; printf '%s' \"\$f\""
    [[ -n "$output" ]]
    [[ ! -e "$output" ]]
}

@test "acquire_lock is mutually exclusive" {
    local dir
    dir="$(mktemp -d)"
    run acquire_lock "$dir/lock"
    [[ "$status" -eq 0 ]]
    run acquire_lock "$dir/lock"
    [[ "$status" -ne 0 ]]
    rm -rf "$dir"
}

@test "print_table passes tabs through with --plain" {
    run bash -c "printf 'A\tB\n' | CLI_PLAIN=1 bash -c '. $LIB/table.sh; print_table' | od -An -c | grep -c '\\\\t'"
    [[ "$output" -ge 1 ]]
}

@test "on SIGTERM, cleanup_init keeps the lock until the running child exits" {
    local d=$BATS_TEST_TMPDIR
    # The child records whether the lock still existed when it finished.
    cat >"$d/s.sh" <<EOF
. $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh
cleanup_init
require_lock "$d/lock"
bash -c 'touch "\$1/started"; sleep 1; if [[ -d \$1/lock ]]; then echo held; else echo released; fi > "\$1/seen"' _ "$d"
EOF
    bash "$d/s.sh" &
    local pid=$! st=0
    for _ in {1..50}; do
        [[ -e "$d/started" ]] && break
        sleep 0.1
    done
    kill -TERM "$pid"
    wait "$pid" 2>/dev/null || st=$?
    # Without the TERM trap the script exits at once and the child outlives it.
    for _ in {1..30}; do
        [[ -e "$d/seen" ]] && break
        sleep 0.1
    done
    [[ "$st" -eq 143 ]]
    [[ "$(cat "$d/seen")" = held ]]
}

@test "cleanup still runs when the script is signalled" {
    local marker="$BATS_TEST_TMPDIR/marker"
    cat >"$BATS_TEST_TMPDIR/c.sh" <<EOF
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
    [[ ! -e "$marker" ]]
}

@test "cleanup_init makes an interrupted script exit 130, not 0" {
    command -v perl >/dev/null || skip 'needs perl to un-ignore SIGINT'
    cat >"$BATS_TEST_TMPDIR/i.sh" <<EOF
. $LIB/sysexits.sh; . $LIB/color.sh; . $LIB/log.sh; . $LIB/cleanup.sh
cleanup_init
sleep 1
EOF
    # A background job starts with SIGINT ignored, and bash cannot trap a signal
    # ignored at startup; perl resets it to the default before exec.
    perl -e '$SIG{INT} = "DEFAULT"; exec @ARGV' bash "$BATS_TEST_TMPDIR/i.sh" &
    local pid=$!
    sleep 0.2
    kill -INT "$pid" 2>/dev/null || true
    local st=0
    wait "$pid" 2>/dev/null || st=$?
    [[ "$st" -eq 130 ]]
}
