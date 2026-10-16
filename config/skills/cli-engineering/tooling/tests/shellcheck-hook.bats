#!/usr/bin/env bats
# Tests for hooks/shellcheck-hook. Run: bats tooling/tests/

bats_require_minimum_version 1.5.0

setup() {
    HOOK="${BATS_TEST_DIRNAME}/../hooks/shellcheck-hook"
    cd "$BATS_TEST_TMPDIR" || exit 1
    printf '#!/usr/bin/env bash\nset -euo pipefail\nprintf "%%s\\n" "$1"\n' >clean
    printf '#!/usr/bin/env bash\necho $1\n' >lint
    printf '# notes\n' >README.md
}

# hook_input <path> — write the JSON Claude Code sends on stdin to in.json.
hook_input() {
    printf '{"tool_input":{"file_path":"%s"}}' "$PWD/$1" >in.json
}

# path_without <tool>... — print a PATH holding every tool the hook needs except those named.
path_without() {
    local dir="$BATS_TEST_TMPDIR/bin" tool
    mkdir -p "$dir"
    for tool in bash jq shellcheck shfmt dirname head grep; do
        [[ " $* " == *" $tool "* ]] || ln -s "$(type -P "$tool")" "$dir/$tool"
    done
    printf '%s\n' "$dir"
}

@test "a clean script exits 0 with nothing on stderr" {
    hook_input clean
    run --separate-stderr "$HOOK" <in.json
    [ "$status" -eq 0 ]
    [ -z "$stderr" ]
}

@test "a shellcheck finding exits 2 with the finding on stderr" {
    hook_input lint
    run --separate-stderr "$HOOK" <in.json
    [ "$status" -eq 2 ]
    [[ "$stderr" == *SC2086* ]]
}

@test "bad JSON on stdin exits 65" {
    printf 'not json' >in.json
    run --separate-stderr "$HOOK" <in.json
    [ "$status" -eq 65 ]
    [[ "$stderr" == *"bad hook JSON"* ]]
}

@test "missing jq exits 69 instead of passing silently" {
    hook_input lint
    run --separate-stderr env PATH="$(path_without jq)" "$HOOK" <in.json
    [ "$status" -eq 69 ]
    [[ "$stderr" == *"jq not found"* ]]
}

@test "missing shfmt exits 69, not a false reformat finding" {
    hook_input clean
    run --separate-stderr env PATH="$(path_without shfmt)" "$HOOK" <in.json
    [ "$status" -eq 69 ]
    [[ "$stderr" == *"shfmt not found"* ]]
    [[ "$stderr" != *"would reformat"* ]]
}

@test "missing shellcheck exits 69" {
    hook_input clean
    run --separate-stderr env PATH="$(path_without shellcheck)" "$HOOK" <in.json
    [ "$status" -eq 69 ]
    [[ "$stderr" == *"shellcheck not found"* ]]
}

@test "a non-shell file stays silent even without the linters" {
    hook_input README.md
    run --separate-stderr env PATH="$(path_without shellcheck shfmt)" "$HOOK" <in.json
    [ "$status" -eq 0 ]
    [ -z "$stderr" ]
}
