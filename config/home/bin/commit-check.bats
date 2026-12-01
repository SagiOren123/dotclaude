#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

setup() {
    SCRIPT="${BATS_TEST_DIRNAME}/commit-check"
    cd "$BATS_TEST_TMPDIR" || exit 1
}

msg() {
    printf '%s\n' "$@" >msg.txt
}

@test "--help prints usage to stdout and exits 0" {
    run --separate-stderr "$SCRIPT" --help
    [[ "$status" -eq 0 ]]
    [[ $output == Usage:* ]]
    [[ -z "$stderr" ]]
}

@test "--version prints the constant name" {
    run --separate-stderr "$SCRIPT" --version
    [[ "$status" -eq 0 ]]
    [[ "$output" = "commit-check 0.1.0" ]]
}

@test "an unknown option is a usage error" {
    run --separate-stderr "$SCRIPT" --bogus
    [[ "$status" -eq 64 ]]
    [[ -z "$output" ]]
    [[ $stderr == *"Try 'commit-check --help'"* ]]
}

@test "two files are a usage error" {
    msg 'docs: Fix it'
    run --separate-stderr "$SCRIPT" msg.txt msg.txt
    [[ "$status" -eq 64 ]]
}

@test "an unreadable file exits 66" {
    run --separate-stderr "$SCRIPT" missing.txt
    [[ "$status" -eq 66 ]]
    [[ $stderr == *"cannot read 'missing.txt'"* ]]
}

@test "a file named with a leading hyphen is read after --" {
    msg 'docs: Fix it'
    mv msg.txt ./-weird
    run --separate-stderr "$SCRIPT" -- -weird
    [[ "$status" -eq 0 ]]
}

@test "a good message has no findings" {
    msg 'fix(sync.sh): Prune links whose target moved' '' \
        'Body line.' '' \
        'Fixes: 0123456789ab ("feat(sync.sh): Link config")' \
        'Link: https://example.invalid/a/very/long/url/that/goes/well/past/the/seventy-two/limit'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "stdin is read when no file is given" {
    run --separate-stderr bash -c "printf 'nope\n' | '$SCRIPT'"
    [[ "$status" -eq 1 ]]
    [[ $output == *"[subject-format] line 1"* ]]
}

@test "the breaking-change marker is accepted" {
    msg 'refactor!: Drop the old flag'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 0 ]]
}

@test "an empty message is a finding" {
    msg '# only a comment' ''
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 1 ]]
    [[ $output == "[empty] line 0"* ]]
}

@test "a lowercase summary is a subject-format finding" {
    msg 'feat(x): add thing'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[subject-format]"* ]]
}

@test "an unknown type is a subject-format finding" {
    msg 'feature: Add thing'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[subject-format]"* ]]
}

@test "a long subject and a trailing period are findings" {
    msg "docs: $(printf 'A%.0s' {1..70})."
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[subject-length] line 1: 77 > 72"* ]]
    [[ $output == *"[subject-period]"* ]]
}

@test "a non-blank second line is a finding" {
    msg 'docs: Fix it' 'body right away'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[blank-line] line 2"* ]]
}

@test "a long body line is a finding, a long trailer is not" {
    msg 'docs: Fix it' '' "$(printf 'w %.0s' {1..40})" \
        "Closes: $(printf 'x%.0s' {1..80})"
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[body-wrap] line 3"* ]]
    [[ $output != *"line 4"* ]]
}

@test "a short-hash Fixes line is a finding" {
    msg 'fix: Repair it' '' 'Fixes: abc1234'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ $output == *"[fixes-format] line 3"* ]]
}

@test "comments and the scissors section are ignored" {
    msg 'docs: Fix it' '' '# a very long comment line that would otherwise break the seventy-two limit easily' \
        '# ------------------------ >8 ------------------------' \
        'diff --git a/x b/x and more text past the limit of seventy-two characters, surely'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 0 ]]
}

@test "merge and fixup subjects skip subject checks" {
    msg 'Merge branch x into y'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 0 ]]
    msg 'fixup! docs: Fix it'
    run --separate-stderr "$SCRIPT" msg.txt
    [[ "$status" -eq 0 ]]
}
