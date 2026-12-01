#!/usr/bin/env bats
# Tests for config/hooks/lint-edit. Run from the repo root: bats tests/

bats_require_minimum_version 1.5.0

setup() {
    HOOK="${BATS_TEST_DIRNAME}/../config/hooks/lint-edit"
    STUBS="$BATS_TEST_TMPDIR/stubs"
    cd "$BATS_TEST_TMPDIR" || exit 1
    # shellcheck disable=SC2016 # literal script text, not an expansion
    printf '#!/usr/bin/env bash\nset -euo pipefail\nprintf "%%s\\n" "$1"\n' >clean
    # shellcheck disable=SC2016 # literal script text, not an expansion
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
    for tool in bash jq shellcheck shfmt dirname head; do
        [[ " $* " == *" $tool "* ]] || ln -sf "$(type -P "$tool")" "$dir/$tool"
    done
    printf '%s\n' "$dir"
}

# stub <path> <body> — write an executable bash stub.
stub() {
    mkdir -p "$(dirname "$1")"
    printf '#!/usr/bin/env bash\n%s\n' "$2" >"$1"
    chmod +x "$1"
}

@test "--help prints usage to stdout and exits 0" {
    run --separate-stderr "$HOOK" --help
    [[ "$status" -eq 0 ]]
    [[ "$output" == Usage:* ]]
    [[ -z "$stderr" ]]
}

@test "--version prints the constant name" {
    run --separate-stderr "$HOOK" --version
    [[ "$status" -eq 0 ]]
    [[ "$output" = "lint-edit 1.1.0" ]]
}

@test "an unknown argument is a usage error" {
    run --separate-stderr "$HOOK" --bogus
    [[ "$status" -eq 64 ]]
    [[ -z "$output" ]]
    [[ "$stderr" == *"Try 'lint-edit --help'"* ]]
}

@test "a clean script exits 0 with nothing on stderr" {
    hook_input clean
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 0 ]]
    [[ -z "$stderr" ]]
}

@test "a shellcheck finding exits 2 with the finding on stderr" {
    hook_input lint
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *SC2086* ]]
}

@test "bad JSON on stdin exits 65" {
    printf 'not json' >in.json
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 65 ]]
    [[ "$stderr" == *"bad hook JSON"* ]]
}

@test "missing jq exits 69 instead of passing silently" {
    hook_input lint
    run --separate-stderr env PATH="$(path_without jq)" "$HOOK" <in.json
    [[ "$status" -eq 69 ]]
    [[ "$stderr" == *"jq not found"* ]]
}

@test "missing shfmt exits 69, not a false reformat finding" {
    hook_input clean
    run --separate-stderr env PATH="$(path_without shfmt)" "$HOOK" <in.json
    [[ "$status" -eq 69 ]]
    [[ "$stderr" == *"shfmt not found"* ]]
    [[ "$stderr" != *"would reformat"* ]]
}

@test "missing shellcheck exits 69" {
    hook_input clean
    run --separate-stderr env PATH="$(path_without shellcheck)" "$HOOK" <in.json
    [[ "$status" -eq 69 ]]
    [[ "$stderr" == *"shellcheck not found"* ]]
}

@test "a file no linter covers stays silent even without the linters" {
    hook_input README.md
    run --separate-stderr env PATH="$(path_without shellcheck shfmt)" "$HOOK" <in.json
    [[ "$status" -eq 0 ]]
    [[ -z "$stderr" ]]
}

@test "a clean .bats file passes in the bats dialect" {
    printf '#!/usr/bin/env bats\n\n@test "x" {\n    [[ 1 -eq 1 ]]\n}\n' >t.bats
    hook_input t.bats
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 0 ]]
    [[ -z "$stderr" ]]
}

@test "a .bats file gets the Gate's optional checks" {
    printf '#!/usr/bin/env bats\n\n@test "x" {\n    [ 1 -eq 1 ]\n}\n' >t.bats
    hook_input t.bats
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *SC2292* ]]
}

@test "a .py file outside any project stays silent" {
    printf 'x = 1\n' >loose.py
    hook_input loose.py
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 0 ]]
    [[ -z "$stderr" ]]
}

@test "a .py project without ruff in its .venv exits 69" {
    mkdir -p py/src && : >py/pyproject.toml && printf 'x = 1\n' >py/src/m.py
    hook_input py/src/m.py
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 69 ]]
    [[ "$stderr" == *"no ruff in"*"run uv sync there"* ]]
}

@test "a ruff finding exits 2 with the finding on stderr" {
    mkdir -p py/src && : >py/pyproject.toml && printf 'import os\n' >py/src/m.py
    # shellcheck disable=SC2016 # literal stub script text, not an expansion
    stub py/.venv/bin/ruff '[[ $1 == check ]] && { printf "src/m.py:1:8: F401 unused\n"; exit 1; }; exit 0'
    hook_input py/src/m.py
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *F401* ]]
}

@test "a .rs file outside any crate stays silent" {
    printf 'fn main() {}\n' >loose.rs
    hook_input loose.rs
    run --separate-stderr "$HOOK" <in.json
    [[ "$status" -eq 0 ]]
    [[ -z "$stderr" ]]
}

@test "a crate without cargo on PATH exits 69" {
    mkdir -p rs/src && : >rs/Cargo.toml && printf 'fn main() {}\n' >rs/src/main.rs
    hook_input rs/src/main.rs
    run --separate-stderr env PATH="$(path_without)" "$HOOK" <in.json
    [[ "$status" -eq 69 ]]
    [[ "$stderr" == *"cargo with rustfmt and clippy not found"* ]]
}

@test "a clippy finding exits 2 with the finding on stderr" {
    mkdir -p rs/src && : >rs/Cargo.toml && printf 'fn main() { let x = 1; }\n' >rs/src/main.rs
    # shellcheck disable=SC2016 # literal stub script text, not an expansion
    stub "$STUBS/cargo" '[[ $1 == clippy && $2 != --version ]] && { printf "src/main.rs:1:17: error: unused variable\n" >&2; exit 101; }; exit 0'
    hook_input rs/src/main.rs
    run --separate-stderr env PATH="$STUBS:$(path_without)" "$HOOK" <in.json
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"unused variable"* ]]
}
