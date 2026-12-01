#!/usr/bin/env bats
# Tests for sync.sh. Run from the repo root: bats tests/

bats_require_minimum_version 1.5.0

setup() {
    REPO="$BATS_TEST_TMPDIR/repo"
    export CLAUDE_HOME="$BATS_TEST_TMPDIR/home"
    mkdir -p "$REPO" "$CLAUDE_HOME"
    cp "${BATS_TEST_DIRNAME}/../sync.sh" "$REPO/sync.sh"
    SYNC="$REPO/sync.sh"
    C="$REPO/config"

    put "$C/skills/pkg/alpha/SKILL.md" $'---\nname: alpha\ndescription: Alpha does a.\n---\nbody'
    put "$C/skills/beta/SKILL.md" $'---\nname: beta\ndescription: Beta does b.\n---\nbody'
    put "$C/rules/r1.md" 'rule'
    put "$C/agents/a1.md" $'---\nname: a1\ndescription: Agent one.\n---\nbody'
    put "$C/hooks/h1" 'hook'
    put "$C/home/CLAUDE.md" 'home'
    put "$C/home/bin/tool1" 'tool'
    put "$C/home/bin/tool1.bats" 'test'
    put "$C/home/bin/index.md" $'| Script | Use for | Source |\n|---|---|---|\n| `tool1` | Does one | own |'
    put "$C/plugins/p1/.claude-plugin/plugin.json" '{"name":"p1","description":"Plugin one."}'
    put "$C/index.md" "$(
        cat <<'EOF'
| Name | Path | Source | Description |
|---|---|---|---|
| alpha | [`skills/pkg/alpha`](skills/pkg/alpha) | own | Alpha does a. |
| beta | [`skills/beta`](skills/beta) | own | Beta does b. |
| r1.md | [`rules/r1.md`](rules/r1.md) | own | A rule |
| a1 | [`agents/a1.md`](agents/a1.md) | own | Agent one. |
| h1 | [`hooks/h1`](hooks/h1) | own | A hook |
| p1 | [`plugins/p1`](plugins/p1) | own | Plugin one. |
EOF
    )"
}

# put <path> <content> — write a fixture file, creating its directory.
put() {
    mkdir -p "$(dirname "$1")"
    printf '%s\n' "$2" >"$1"
}

sync() {
    run --separate-stderr "$SYNC" --no-plugins "$@"
}

@test "--help prints usage to stdout and exits 0" {
    run --separate-stderr "$SYNC" --help
    [[ "$status" -eq 0 ]]
    [[ "$output" == Usage:* ]]
    [[ -z "$stderr" ]]
}

@test "--version prints the constant name" {
    run --separate-stderr "$SYNC" --version
    [[ "$status" -eq 0 ]]
    [[ "$output" == "sync.sh "* ]]
}

@test "an unknown option is a usage error" {
    run --separate-stderr "$SYNC" --bogus
    [[ "$status" -eq 64 ]]
    [[ -z "$output" ]]
    [[ "$stderr" == *"Try 'sync.sh --help'"* ]]
}

@test "links every installable type and nothing else" {
    sync
    [[ "$status" -eq 0 ]]
    [[ "$(readlink "$CLAUDE_HOME/skills/alpha")" = "$C/skills/pkg/alpha" ]]
    [[ "$(readlink "$CLAUDE_HOME/skills/beta")" = "$C/skills/beta" ]]
    [[ "$(readlink "$CLAUDE_HOME/rules/r1.md")" = "$C/rules/r1.md" ]]
    [[ "$(readlink "$CLAUDE_HOME/agents/a1.md")" = "$C/agents/a1.md" ]]
    [[ "$(readlink "$CLAUDE_HOME/hooks/h1")" = "$C/hooks/h1" ]]
    [[ "$(readlink "$CLAUDE_HOME/CLAUDE.md")" = "$C/home/CLAUDE.md" ]]
    [[ "$(readlink "$CLAUDE_HOME/bin")" = "$C/home/bin" ]]
    [[ ! -e "$CLAUDE_HOME/plugins" ]]
    [[ "$stderr" == *"linked=7 unchanged=0 pruned=0 skipped=0 descriptions=0 warnings=0"* ]]
}

@test "a second run changes nothing" {
    sync
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"linked=0 unchanged=7 pruned=0"* ]]
}

@test "--dry-run changes nothing" {
    sync --dry-run
    [[ "$status" -eq 0 ]]
    [[ ! -e "$CLAUDE_HOME/skills" ]]
    [[ "$stderr" == *"(dry run)"* ]]
}

@test "a tool deleted from config/ has its link pruned" {
    sync
    rm -r "$C/skills/beta" "$C/home/CLAUDE.md"
    sync
    [[ ! -L "$CLAUDE_HOME/skills/beta" ]]
    [[ ! -L "$CLAUDE_HOME/CLAUDE.md" ]]
    [[ "$stderr" == *"- skills/beta"* ]]
    [[ "$stderr" == *"pruned=2"* ]]
}

@test "a real file in the way is skipped, then replaced with a backup under --adopt" {
    put "$CLAUDE_HOME/rules/r1.md" 'mine'
    sync
    [[ ! -L "$CLAUDE_HOME/rules/r1.md" ]]
    [[ "$stderr" == *"rules/r1.md exists and is not a symlink"* ]]
    sync --adopt
    [[ -L "$CLAUDE_HOME/rules/r1.md" ]]
    run cat "$CLAUDE_HOME"/.sync-backup/*/rules/r1.md
    [[ "$output" = mine ]]
}

@test "a symlink into another repo is left alone" {
    mkdir -p "$CLAUDE_HOME/rules" "$BATS_TEST_TMPDIR/other"
    put "$BATS_TEST_TMPDIR/other/r1.md" 'other'
    ln -s "$BATS_TEST_TMPDIR/other/r1.md" "$CLAUDE_HOME/rules/r1.md"
    sync
    [[ "$(readlink "$CLAUDE_HOME/rules/r1.md")" = "$BATS_TEST_TMPDIR/other/r1.md" ]]
    [[ "$stderr" == *"not this repo"* ]]
}

@test "two skills with one name exit 65 before linking anything" {
    put "$C/skills/other/beta/SKILL.md" 'dup'
    sync
    [[ "$status" -eq 65 ]]
    [[ "$stderr" == *"two sources for"*"skills/beta"* ]]
    [[ ! -e "$CLAUDE_HOME/skills" ]]
}

@test "an empty type folder still syncs the rest" {
    rm -r "${C:?}/home" "${C:?}/hooks"
    sed -i '/hooks\/h1/d' "$C/index.md"
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"linked=4 "* ]]
}

@test "a missing config/skills exits 65" {
    rm -r "$C/skills"
    sync
    [[ "$status" -eq 65 ]]
}

@test "a changed frontmatter description is written into its index row" {
    sd -F 'Beta does b.' 'Beta does more.' "$C/skills/beta/SKILL.md"
    sync
    [[ "$stderr" == *"descriptions=1"* ]]
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    grep -qF '| beta | [`skills/beta`](skills/beta) | own | Beta does more. |' "$C/index.md"
}

@test "a tool with no row in config/index.md warns" {
    put "$C/rules/orphan.md" 'x'
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"config/rules/orphan.md has no row in config/index.md"* ]]
}

@test "a row pointing at a missing path warns" {
    rm "$C/hooks/h1"
    sync
    [[ "$stderr" == *"row points at missing config/hooks/h1"* ]]
}

@test "a hook not wired in settings.json warns" {
    put "$CLAUDE_HOME/settings.json" '{"hooks":{}}'
    sync
    [[ "$stderr" == *"hooks/h1 is linked but not wired"* ]]
}

@test "a script with no row in config/home/bin/index.md warns" {
    put "$C/home/bin/tool2" 'x'
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"config/home/bin/tool2 has no row in config/home/bin/index.md"* ]]
}

@test "a tool with two rows warns" {
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    printf '%s\n' '| beta | [`skills/beta`](skills/beta) | own | Beta does b. |' >>"$C/index.md"
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"config/skills/beta has 2 rows in config/index.md"* ]]
}

@test "an entry in config/ that no tool type claims warns" {
    put "$C/commands/foo.md" 'x'
    sync
    [[ "$status" -eq 0 ]]
    [[ "$stderr" == *"config/commands is not a tool type sync.sh installs"* ]]
}
