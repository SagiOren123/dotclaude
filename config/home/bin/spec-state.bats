#!/usr/bin/env bats

bats_require_minimum_version 1.5.0

setup() {
    SCRIPT="${BATS_TEST_DIRNAME}/spec-state"
    cd "$BATS_TEST_TMPDIR" || exit 1
    git init -q -b master repo
    cd repo || exit 1
    git config user.email t@example.invalid
    git config user.name t
    git commit -q --allow-empty -m base
    git switch -qc feat/discount
    mkdir -p spec/discount
}

write_spec() {
    cat >spec/discount/spec.md <<'MD'
# Discount

## Summary
Prices take a percentage discount.

## Acceptance criteria
Test seam: `apply_discount` in `shop/discount.py`

- **AC-1** When pct is 0 to 100, apply_discount shall return the discounted price.
  - Must not: change the type of the price.
  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_inside`
- **AC-2** If pct is above 100, then apply_discount shall raise ValueError.
  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_above`

## Open questions
MD
}

write_plan() {
    cat >spec/discount/plan.md <<'MD'
# Plan: Discount

Spec: [spec.md](spec.md)
Suite: `python3 -m unittest`

## Tasks

### Phase 1: discount
- [ ] T1: Apply the discount (AC-1)
  - Skill: tdd
- [ ] T2: Reject pct above 100 (AC-2)
  - Skill: tdd
- [ ] CHECKPOINT
MD
}

commit_all() {
    git add -A
    git commit -qm "$1"
}

tick() {
    sed -i "s/^- \[ \] $1/- [x] $1/" spec/discount/plan.md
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
    [[ "$output" = "spec-state 0.1.0" ]]
}

@test "an unknown option is a usage error, exit 2" {
    run --separate-stderr "$SCRIPT" --bogus
    [[ "$status" -eq 2 ]]
    [[ -z "$output" ]]
    [[ "$stderr" = "spec-state: error: unknown option: --bogus"$'\n'"Try 'spec-state --help' for more information." ]]
}

@test "an unknown command is a usage error" {
    run --separate-stderr "$SCRIPT" next
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"unknown command: next"* ]]
}

@test "outside a git work tree it cannot run, exit 2" {
    cd "$BATS_TEST_TMPDIR"
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"not inside a git work tree"* ]]
}

@test "on a branch without a prefix it cannot run" {
    git switch -q master
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"not on a feature branch: master"* ]]
}

@test "on a detached HEAD it cannot run" {
    git switch -q --detach
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"not on a branch"* ]]
}

@test "no spec is state none" {
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 0 ]]
    [[ "$output" = $'slug: discount\ndir: spec/discount\nstate: none' ]]
}

@test "an uncommitted spec is a draft" {
    write_spec
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 0 ]]
    [[ "$output" == *"state: spec-draft" ]]
}

@test "a committed spec with no plan is approved" {
    write_spec
    commit_all spec
    run --separate-stderr "$SCRIPT" status
    [[ "$output" == *"state: spec-approved" ]]
}

@test "an uncommitted change to an approved spec makes it a draft again" {
    write_spec
    write_plan
    commit_all both
    printf '\nMore.\n' >>spec/discount/spec.md
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *"state: spec-draft" ]]
}

@test "an uncommitted plan is a draft" {
    write_spec
    commit_all spec
    write_plan
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *"state: plan-draft" ]]
}

@test "a staged but uncommitted plan is still a draft" {
    write_spec
    commit_all spec
    write_plan
    git add spec/discount/plan.md
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *"state: plan-draft" ]]
}

@test "an approved plan names the next task with its skill, the commands of its criteria, and the suite" {
    write_spec
    write_plan
    commit_all both
    run --separate-stderr "$SCRIPT"
    [[ "$status" -eq 0 ]]
    [[ "$output" = "slug: discount
dir: spec/discount
state: building
next: T1: Apply the discount (AC-1)
skill: tdd
verify: python3 -m unittest tests.test_discount.DiscountTest.test_inside
suite: python3 -m unittest" ]]
}

@test "a ticked task moves next to the following box" {
    write_spec
    write_plan
    tick T1
    commit_all both
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *"next: T2: Reject pct above 100 (AC-2)"* ]]
    [[ "$output" == *"verify: python3 -m unittest tests.test_discount.DiscountTest.test_above"* ]]
}

@test "a CHECKPOINT box comes with the suite command only" {
    write_spec
    write_plan
    tick T1
    tick T2
    commit_all both
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *$'state: building\nnext: CHECKPOINT\nsuite: python3 -m unittest' ]]
}

@test "every box ticked is built" {
    write_spec
    write_plan
    tick T1
    tick T2
    tick CHECKPOINT
    commit_all both
    run --separate-stderr "$SCRIPT"
    [[ "$output" = $'slug: discount\ndir: spec/discount\nstate: built' ]]
}

@test "a task with no criteria brings its own verify command" {
    write_spec
    cat >spec/discount/plan.md <<'MD'
# Plan: Discount

Suite: `python3 -m unittest`

## Tasks

### Phase 1: discount
- [ ] T1: Add the module (no behavior)
  - Skill: direct edit
  - Verify: `python3 -c 'import shop.discount'`
- [ ] T2: Apply and bound the discount (AC-1, AC-2)
  - Skill: contract-first, tdd
- [ ] CHECKPOINT
MD
    commit_all both
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *$'skill: direct edit\nverify: python3 -c \'import shop.discount\'\nsuite:'* ]]
}

@test "it reads the branch's spec from a subdirectory" {
    write_spec
    commit_all spec
    mkdir sub
    cd sub
    run --separate-stderr "$SCRIPT"
    [[ "$output" == *"state: spec-approved" ]]
}

@test "check with no spec cannot run" {
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 2 ]]
    [[ "$stderr" == *"no spec to check: spec/discount/spec.md"* ]]
}

@test "check passes a spec and plan in format" {
    write_spec
    write_plan
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 0 ]]
    [[ -z "$output" ]]
}

@test "check reads the spec alone while there is no plan" {
    write_spec
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 0 ]]
}

@test "a criterion whose Verify is not a command is flagged at the criterion" {
    write_spec
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    sed -i 's/^  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_above`/  - Verify: observe the error/' spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[missing-verify] spec/discount/spec.md:12" ]]
    [[ "$stderr" == *"1 finding(s)"* ]]
}

@test "a second Verify on one criterion is flagged" {
    write_spec
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    sed -i '11a\  - Verify: `true`' spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[extra-verify] spec/discount/spec.md:12" ]]
}

@test "a repeated criterion id is flagged" {
    write_spec
    sed -i '13a\- **AC-1** The system shall do it again.' spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[duplicate-ac] spec/discount/spec.md:14" ]]
}

@test "anything left under Open questions is flagged" {
    write_spec
    printf '%s\n' '- Should 100 be allowed?' >>spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[open-question] spec/discount/spec.md:16" ]]
}

@test "a spec with no criteria is flagged" {
    printf '# Discount\n\n## Acceptance criteria\n' >spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[no-criteria] spec/discount/spec.md:0" ]]
}

@test "a plan without a suite command is flagged" {
    write_spec
    write_plan
    sed -i '/^Suite:/d' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[no-suite] spec/discount/plan.md:0" ]]
}

@test "a criterion no task lists, and a task listing an unknown one, are flagged" {
    write_spec
    write_plan
    sed -i 's/(AC-2)/(AC-9)/' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = $'[unknown-ac] spec/discount/plan.md:11\n[uncovered-ac] spec/discount/spec.md:12' ]]
}

@test "two open tasks listing one criterion are flagged" {
    write_spec
    write_plan
    sed -i 's/(AC-2)/(AC-1, AC-2)/' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[shared-ac] spec/discount/plan.md:11" ]]
}

@test "a fix task may list a criterion a ticked task already lists" {
    write_spec
    write_plan
    tick T1
    sed -i 's/^- \[ \] CHECKPOINT/- [ ] T3: Fix the rounding (AC-1)\n  - Skill: tdd\n- [ ] CHECKPOINT/' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 0 ]]
}

@test "a task without a skill, without a proof, or with a second proof is flagged" {
    write_spec
    cat >spec/discount/plan.md <<'MD'
# Plan: Discount

Suite: `python3 -m unittest`

## Tasks

### Phase 1: discount
- [ ] T1: Apply the discount (AC-1)
- [ ] T2: Add the module
  - Skill: direct edit
- [ ] T3: Bound the discount (AC-2)
  - Skill: tdd
  - Verify: `true`
- [ ] CHECKPOINT
MD
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = $'[no-skill] spec/discount/plan.md:8\n[no-proof] spec/discount/plan.md:9\n[extra-verify] spec/discount/plan.md:11' ]]
}

@test "a CHECKPOINT that is not a box, and a phase that does not end in one, are flagged" {
    write_spec
    cat >spec/discount/plan.md <<'MD'
# Plan: Discount

Suite: `python3 -m unittest`

## Tasks

### Phase 1: apply
- [ ] T1: Apply the discount (AC-1)
  - Skill: tdd
CHECKPOINT

### Phase 2: bound
- [ ] T2: Bound the discount (AC-2)
  - Skill: tdd

## Risks
- none
MD
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = $'[bad-checkpoint] spec/discount/plan.md:10\n[phase-without-checkpoint] spec/discount/plan.md:12' ]]
}

@test "a CHECKPOINT box with more text is flagged" {
    write_spec
    write_plan
    sed -i 's/^- \[ \] CHECKPOINT$/- [ ] CHECKPOINT: run the suite/' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[bad-checkpoint] spec/discount/plan.md:13" ]]
}

@test "a fifth phase is flagged" {
    write_spec
    {
        # shellcheck disable=SC2016 # literal Markdown text, not an expansion
        printf '# Plan: Discount\n\nSuite: `true`\n\n## Tasks\n'
        printf '\n### Phase %s\n- [ ] T%s: Step %s (AC-1)\n  - Skill: tdd\n- [ ] CHECKPOINT\n' 1 1 1
        local n
        for n in 2 3 4 5; do
            # shellcheck disable=SC2016 # literal Markdown text, not an expansion
            printf '\n### Phase %s\n- [ ] T%s: Step %s\n  - Skill: direct edit\n  - Verify: `true`\n- [ ] CHECKPOINT\n' "$n" "$n" "$n"
        done
    } >spec/discount/plan.md
    sed -i 's/(AC-1)/(AC-1, AC-2)/' spec/discount/plan.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output" = "[too-many-phases] spec/discount/plan.md:$(grep -n '^### Phase 5' spec/discount/plan.md | cut -d: -f1)" ]]
}

@test "findings name the location, never the text" {
    write_spec
    # shellcheck disable=SC2016 # literal Markdown text, not an expansion
    sed -i 's/^  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_above`/  - Verify: hunter2/' spec/discount/spec.md
    run --separate-stderr "$SCRIPT" check
    [[ "$status" -eq 1 ]]
    [[ "$output$stderr" != *hunter2* ]]
}
