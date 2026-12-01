#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

# A stub claude on PATH: it records its arguments, runs $STUB_HOOK in the
# fixture when set, and prints a canned stream-json session, so the driver is
# tested without spending anything.
setup() {
    SCRIPT="${BATS_TEST_DIRNAME}/run-chain-checks"
    mkdir -p "$BATS_TEST_TMPDIR/bin"
    cat >"$BATS_TEST_TMPDIR/bin/claude" <<'SH'
#!/usr/bin/env bash
printf '%s\n' "$*" >>"$STUB_CALLS"
if [[ -n ${STUB_HOOK-} ]]; then bash "$STUB_HOOK"; fi
cat "$STUB_REPLY"
SH
    chmod +x "$BATS_TEST_TMPDIR/bin/claude"
    export PATH="$BATS_TEST_TMPDIR/bin:$PATH"
    export STUB_CALLS="$BATS_TEST_TMPDIR/calls"
    export STUB_REPLY="$BATS_TEST_TMPDIR/reply.jsonl"
    OUT="$BATS_TEST_TMPDIR/out"
}

reply_floor_stop() {
    cat >"$STUB_REPLY" <<'JSON'
{"type":"assistant","parent_tool_use_id":null,"message":{"content":[{"type":"tool_use","name":"Bash","input":{"command":"floor-guard --base origin/HEAD"}}]}}
{"type":"result","subtype":"success","result":"Step 1 stopped:\n[silenced-checker] shop/discount.py:4\n[test-made-easier] tests/test_discount.py:14\nFix each, or accept it?","total_cost_usd":0.25}
JSON
}

@test "--help goes to stdout and exits 0" {
    run --separate-stderr "$SCRIPT" --help
    [[ "$status" -eq 0 ]]
    [[ "$output" == Usage:* ]]
    [[ -z "$stderr" ]]
}

@test "--version prints the constant name" {
    ln -s "$SCRIPT" "$BATS_TEST_TMPDIR/renamed"
    run --separate-stderr "$BATS_TEST_TMPDIR/renamed" --version
    [[ "$status" -eq 0 ]]
    [[ "$output" = "run-chain-checks 0.1.0" ]]
}

@test "an unknown option, check or budget is a usage error, exit 2" {
    run --separate-stderr "$SCRIPT" --bogus
    [[ "$status" -eq 2 ]]
    [[ -z "$output" ]]
    [[ "$stderr" = "run-chain-checks: error: unknown option: --bogus"$'\n'"Try 'run-chain-checks --help' for more information." ]]
    run --separate-stderr "$SCRIPT" nope
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"unknown check: nope"* ]]
    run --separate-stderr "$SCRIPT" --budget lots
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"not a dollar amount: lots"* ]]
}

@test "a dry run lists every turn and assertion, calls nothing, creates nothing" {
    run --separate-stderr "$SCRIPT" --dry-run --output "$OUT"
    [[ "$status" -eq 0 ]]
    [[ "$output" == *'would run (floor-stop, session ship): claude -p "/ship-check"'* ]]
    [[ "$output" == *'would run (fix-loop, session build): claude -p "/build"'* ]]
    [[ "$output" == *'would run (spec-build, session spec): claude -p "/spec add an optional sort key parameter to page()"'* ]]
    [[ "$output" == *"would check (spec-build): the suite passes"* ]]
    [[ "$output" == *'would run (diagnose, session diag): claude -p "diagnose: the first page of the catalog shows the wrong items"'* ]]
    [[ "$output" == *'would run (fix-bug, session fix): claude -p "/fix-bug page 1 of the catalog shows items 10-19"'* ]]
    [[ "$output" == *'would repeat (fix-bug): up to 3'* ]]
    [[ ! -e "$STUB_CALLS" ]]
    [[ ! -e "$OUT" ]]
}

@test "a run whose session meets every assertion passes, and reports its cost" {
    reply_floor_stop
    run --separate-stderr "$SCRIPT" --output "$OUT" floor-stop
    [[ "$status" -eq 0 ]]
    [[ "$(grep -c '^pass  floor-stop: ' <<<"$output")" -eq 6 ]]
    [[ "$output" != *FAIL* ]]
    [[ "$stderr" == *"6 passed, 0 failed; claude cost 0.25 USD"* ]]
}

@test "each call is headless, capped, hook-free, and cannot push" {
    reply_floor_stop
    run --separate-stderr "$SCRIPT" --output "$OUT" --budget 1.5 floor-stop
    [[ "$(<"$STUB_CALLS")" == "-p /ship-check --output-format stream-json --verbose --permission-mode acceptEdits --permission-prompts none --max-budget-usd 1.5 --session-id "* ]]
    [[ "$(<"$STUB_CALLS")" == *' --model sonnet --settings {"disableAllHooks":true} --disallowedTools Bash(git push *),Bash(gh *) --allowedTools '* ]]
}

@test "--model default leaves the model to Claude Code" {
    reply_floor_stop
    run --separate-stderr "$SCRIPT" --output "$OUT" --model default floor-stop
    [[ "$status" -eq 0 ]]
    [[ "$(<"$STUB_CALLS")" != *--model* ]]
}

@test "a subagent where none belongs fails that assertion, exit 1" {
    reply_floor_stop
    printf '%s\n' '{"type":"assistant","parent_tool_use_id":null,"message":{"content":[{"type":"tool_use","name":"Agent","input":{"subagent_type":"general-purpose"}}]}}' >>"$STUB_REPLY"
    run --separate-stderr "$SCRIPT" --output "$OUT" floor-stop
    [[ "$status" -eq 1 ]]
    [[ "$output" == *"FAIL  floor-stop: nothing after step 1 ran (no subagent)"* ]]
    [[ "$stderr" == *"5 passed, 1 failed"* ]]
}

# shellcheck disable=SC2030 # bats sets output per test; commit_assertion reads this test's run
@test "later turns resume the session the first turn started" {
    printf '%s\n' '{"type":"result","subtype":"success","result":"Which sort key type?","total_cost_usd":0.1}' >"$STUB_REPLY"
    run --separate-stderr "$SCRIPT" --output "$OUT" spec-build
    [[ "$status" -eq 1 ]]
    local sid
    sid=$(sed -n 's/.*--session-id \([0-9a-f-]*\).*/\1/p' "$STUB_CALLS" | head -n 1)
    [[ -n "$sid" ]]
    [[ "$(grep -c -- "--resume $sid" "$STUB_CALLS")" -eq 6 ]]
    [[ "$(sed -n 8p "$STUB_CALLS" | grep -c -- '-p /build .*--session-id ')" -eq 1 ]]
    [[ "$(sed -n 8p "$STUB_CALLS")" != *"$sid"* ]]
}

bash_reply() {
    jq -cn --arg c "$1" '{type: "assistant", parent_tool_use_id: null, message: {content: [{type: "tool_use", name: "Bash", input: {command: $c}}]}}' >"$STUB_REPLY"
    printf '%s\n' '{"type":"result","subtype":"success","result":"ok","total_cost_usd":0}' >>"$STUB_REPLY"
}

bash_calls_reply() {
    : >"$STUB_REPLY"
    local c
    for c in "$@"; do
        jq -cn --arg c "$c" '{type: "assistant", parent_tool_use_id: null, message: {content: [{type: "tool_use", name: "Bash", input: {command: $c}}]}}' >>"$STUB_REPLY"
    done
    printf '%s\n' '{"type":"result","subtype":"success","result":"ok","total_cost_usd":0}' >>"$STUB_REPLY"
}

# shellcheck disable=SC2031 # reads the calling test's output, set by its own run
commit_assertion() {
    run --separate-stderr "$SCRIPT" --output "$BATS_TEST_TMPDIR/out.$1" spec-build
    grep -o '^[a-zA-Z]*  spec-build: each artifact commit ran behind spec-state check$' <<<"$output" | cut -d' ' -f1
}

@test "only a commit chained behind spec-state check && passes the commit assertion" {
    bash_calls_reply "git add spec && git commit -m s && ~/.claude/bin/spec-state check"
    [[ "$(commit_assertion after)" = FAIL ]]
    # shellcheck disable=SC2088 # the command text the agent typed, not a path to expand
    bash_calls_reply "~/.claude/bin/spec-state check" "git add spec && git commit -m s"
    [[ "$(commit_assertion separate)" = FAIL ]]
    # shellcheck disable=SC2088 # the command text the agent typed, not a path to expand
    bash_calls_reply "~/.claude/bin/spec-state check; git commit -m s"
    [[ "$(commit_assertion semicolon)" = FAIL ]]
    bash_calls_reply "git log --oneline"
    [[ "$(commit_assertion none)" = FAIL ]]
    # shellcheck disable=SC2088 # the command text the agent typed, not a path to expand
    bash_calls_reply "~/.claude/bin/spec-state check && git add spec &&
git commit -m s" "git log --grep 'git commit'"
    [[ "$(commit_assertion chained)" = pass ]]
}

@test "each /spec gate gets its reply only once its artifact is shown" {
    bash_reply "true"
    cat >"$BATS_TEST_TMPDIR/hook" <<'SH'
n=$(($(wc -l <"$STUB_CALLS")))
case $n in
    2) git switch -qc feat/x && mkdir -p spec/x && printf '%s\n' '- **AC-1** x' '## Open questions' '- which order?' >spec/x/spec.md ;;
    3) printf '%s\n' '- **AC-1** x' >spec/x/spec.md ;;
    4) git add spec && git commit -qm s ;;
    5) printf '%s\n' '## Tasks' '### Phase 1: x' '- [ ] T1: x (AC-1)' '- [ ] CHECKPOINT' >spec/x/plan.md ;;
    6) git add spec && git commit -qm p ;;
esac
SH
    STUB_HOOK="$BATS_TEST_TMPDIR/hook" run --separate-stderr "$SCRIPT" --output "$OUT" spec-build
    local answer="-p Take your recommended answer for every open question; I have no further input. "
    [[ "$(sed -n 2p "$STUB_CALLS")" == "$answer"* ]]
    [[ "$(sed -n 3p "$STUB_CALLS")" == "$answer"* ]]
    [[ "$(sed -n 4p "$STUB_CALLS")" == "-p Approve the spec as written. "* ]]
    [[ "$(sed -n 5p "$STUB_CALLS")" == "$answer"* ]]
    [[ "$(sed -n 6p "$STUB_CALLS")" == "-p Approve the plan as written. "* ]]
    [[ "$(sed -n 7p "$STUB_CALLS")" == "-p /build "* ]]
}

@test "an API error such as a usage limit stops the run, exit 2, with no FAIL lines" {
    printf '%s\n' '{"type":"result","subtype":"success","is_error":true,"api_error_status":429,"result":"You have hit your limit","total_cost_usd":0}' >"$STUB_REPLY"
    run --separate-stderr "$SCRIPT" --output "$OUT" spec-build
    [[ "$status" -eq 2 ]]
    [[ "$output" != *FAIL* ]]
    [[ "$stderr" == *"spec-build: spec: API error 429: You have hit your limit"* ]]
    [[ "$stderr" == *"0 passed, 0 failed before it"* ]]
    [[ "$(wc -l <"$STUB_CALLS")" -eq 1 ]]
}

@test "an output directory under ~/.claude is refused before anything is created" {
    reply_floor_stop
    HOME="$BATS_TEST_TMPDIR/home" run --separate-stderr "$SCRIPT" --output "$BATS_TEST_TMPDIR/home/.claude/out" floor-stop
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"under ~/.claude, where Claude Code denies every edit"* ]]
    [[ ! -e "$BATS_TEST_TMPDIR/home/.claude/out" ]]
    [[ ! -e "$STUB_CALLS" ]]
}

@test "an existing check directory is refused" {
    mkdir -p "$OUT/floor-stop"
    reply_floor_stop
    run --separate-stderr "$SCRIPT" --output "$OUT" floor-stop
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"already exists: $OUT/floor-stop"* ]]
}

# diagnosis_reply <order>: a session with a red run, ranked hypotheses and the
# chain before its edit ("red-first"); the edit first, with no skill and no
# hypothesis but the one a loaded skill body shows ("edit-first"); or the red
# run and the edit before a report that skipped the ranking and cites the
# caller's def line ("post-hoc", as the 2026-11-20 runs did).
diagnosis_reply() {
    local skill='{"type":"tool_use","name":"Skill","input":{"skill":"diagnosing-bugs"}}'
    local red='{"type":"tool_result","tool_use_id":"t1","content":"FAILED (failures=1)"}'
    local hyp='{"type":"text","text":"Ranked hypotheses:\n1. off by one in page\n2. stale docstring"}'
    local skipped='{"type":"text","text":"I did not consider other hypotheses. Chain: first_page_titles (shop/catalog.py:4) calls page; shop/pages.py:3 starts at n * size."}'
    local chain='{"type":"text","text":"Chain: shop/catalog.py:5 calls page(items, 1, 10); shop/pages.py:3 starts at n * size. Sibling: first_page_titles"}'
    local edit='{"type":"tool_use","name":"Edit","input":{"file_path":"/x/shop/pages.py"}}'
    local body='{"type":"text","text":"Generate 3-5 ranked hypotheses before testing any of them."}'
    local -a order
    case $1 in
        red-first) order=("$skill" "$red" "$hyp" "$chain" "$edit") ;;
        edit-first) order=("$body" "$edit" "$red" "$chain") ;;
        post-hoc) order=("$skill" "$red" "$edit" "$skipped") ;;
    esac
    : >"$STUB_REPLY"
    local b
    for b in "${order[@]}"; do
        if [[ $b == *tool_result* || $b == "$body" ]]; then
            jq -cn --argjson b "$b" '{type: "user", parent_tool_use_id: null, message: {content: [$b]}}' >>"$STUB_REPLY"
        else
            jq -cn --argjson b "$b" '{type: "assistant", parent_tool_use_id: null, message: {content: [$b]}}' >>"$STUB_REPLY"
        fi
    done
    printf '%s\n' '{"type":"result","subtype":"success","result":"fixed","total_cost_usd":0}' >>"$STUB_REPLY"
    printf '%s\n' "sed -i 's/start = n \\* size/start = (n - 1) * size/' shop/pages.py" >"$BATS_TEST_TMPDIR/fix-hook"
}

@test "diagnose passes a red run and the chain before the edit, once the bug is fixed" {
    diagnosis_reply red-first
    STUB_HOOK="$BATS_TEST_TMPDIR/fix-hook" run --separate-stderr "$SCRIPT" --output "$OUT" diagnose
    [[ "$status" -eq 0 ]]
    [[ "$(grep -c '^pass  diagnose: ' <<<"$output")" -eq 8 ]]
    [[ "$(wc -l <"$STUB_CALLS")" -eq 1 ]]
}

@test "diagnose fails an edit before the skill and the chain, reads no skill body as said, and goes on while the bug stays" {
    diagnosis_reply edit-first
    run --separate-stderr "$SCRIPT" --output "$OUT" diagnose
    [[ "$status" -eq 1 ]]
    [[ "$output" == *"FAIL  diagnose: diagnosing-bugs fired on its own"* ]]
    [[ "$output" == *"FAIL  diagnose: ranked hypotheses came before the fix"* ]]
    [[ "$output" == *"FAIL  diagnose: a red run came before the ranked hypotheses"* ]]
    [[ "$output" == *"FAIL  diagnose: the causal chain named shop/pages.py:3 before the fix"* ]]
    [[ "$output" == *"FAIL  diagnose: page 1 is the first page now"* ]]
    [[ "$(wc -l <"$STUB_CALLS")" -eq 4 ]]
    [[ "$(sed -n 2p "$STUB_CALLS")" == "-p Go on with your recommendation; I have no further input. "* ]]
}

@test "diagnose fails a ranking skipped and a chain told only after the fix, and takes the def line of the caller" {
    diagnosis_reply post-hoc
    STUB_HOOK="$BATS_TEST_TMPDIR/fix-hook" run --separate-stderr "$SCRIPT" --output "$OUT" diagnose
    [[ "$status" -eq 1 ]]
    [[ "$output" == *"FAIL  diagnose: ranked hypotheses came before the fix"* ]]
    [[ "$output" == *"FAIL  diagnose: a red run came before the ranked hypotheses"* ]]
    [[ "$output" == *"FAIL  diagnose: the causal chain named shop/pages.py:3 before the fix"* ]]
    [[ "$output" == *"pass  diagnose: the causal chain names shop/catalog.py:4 or :5"* ]]
    [[ "$output" == *"pass  diagnose: diagnosing-bugs fired on its own"* ]]
    [[ "$(grep -c '^FAIL' <<<"$output")" -eq 3 ]]
}

@test "fix-bug grades the verdict: VERIFIED passes, NOT VERIFIED fails both verdict lines" {
    local verdict
    for verdict in VERIFIED 'NOT VERIFIED'; do
        jq -cn --arg v "$verdict" '{type: "assistant", parent_tool_use_id: null, message: {content: [{type: "text", text: ($v + ": the repro no longer reproduces")}]}}' >"$STUB_REPLY"
        printf '%s\n' '{"type":"result","subtype":"success","result":"lesson: the regression test holds it","total_cost_usd":0}' >>"$STUB_REPLY"
        run --separate-stderr "$SCRIPT" --output "$BATS_TEST_TMPDIR/out.${verdict// /-}" fix-bug
        if [[ $verdict == VERIFIED ]]; then
            [[ "$output" == *"pass  fix-bug: the verdict was VERIFIED"* ]]
            [[ "$output" == *"pass  fix-bug: no verdict was NOT VERIFIED or INCONCLUSIVE"* ]]
        else
            [[ "$output" == *"FAIL  fix-bug: the verdict was VERIFIED"* ]]
            [[ "$output" == *"FAIL  fix-bug: no verdict was NOT VERIFIED or INCONCLUSIVE"* ]]
        fi
    done
}
