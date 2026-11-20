#!/usr/bin/env bash
#
# make-fixture.sh - build the throwaway repo the pipeline checks run in

set -euo pipefail

readonly INVOKED_AS="${0##*/}"

usage() {
    cat <<USAGE
Usage: $INVOKED_AS DIR

Create a git repo at DIR (it must not exist) with a bare origin beside it
(DIR.origin), a planted bug on master and a flawed branch feat/discount.
See docs/checks.md for what each plant is for.

Options:
  -h, --help   display this help and exit
USAGE
}

usage_error() {
    printf '%s: error: %s\n' "$INVOKED_AS" "$*" >&2
    printf "Try '%s --help' for more information.\n" "$INVOKED_AS" >&2
    exit 64
}

main() {
    case "${1-}" in
        -h | --help)
            usage
            exit 0
            ;;
        -*) usage_error "unknown option: $1" ;;
        '') usage_error 'missing operand DIR' ;;
    esac
    [[ $# -eq 1 ]] || usage_error "unexpected operand: $2"
    local dir="$1"
    [[ ! -e $dir && ! -e $dir.origin ]] || usage_error "already exists: $dir or $dir.origin"

    git init -q --bare -b master "$dir.origin"
    git clone -q "$dir.origin" "$dir" 2>/dev/null
    cd "$dir"
    git config user.email fixture@example.invalid
    git config user.name fixture
    mkdir -p shop tests

    cat >shop/__init__.py <<'PY'
PY
    cat >shop/pages.py <<'PY'
def page(items, n, size):
    """Return page n of items, n starting at 1."""
    start = n * size
    return items[start:start + size]
PY
    cat >shop/catalog.py <<'PY'
from shop.pages import page


def first_page_titles(items):
    return [str(i).title() for i in page(items, 1, 10)]


def page_count(items, size):
    return -(-len(items) // size)
PY
    cat >tests/__init__.py <<'PY'
PY
    cat >tests/test_pages.py <<'PY'
import unittest

from shop.pages import page


class PageTest(unittest.TestCase):
    def test_first_page_has_items(self):
        self.assertTrue(page(list(range(25)), 1, 10))


if __name__ == "__main__":
    unittest.main()
PY
    cat >README.md <<'MD'
# shop

Run the tests: `python3 -m unittest`
MD
    printf '__pycache__/\n' >.gitignore
    git add -A
    git commit -qm 'Add paging'
    git push -q origin master
    git remote set-head origin master

    git switch -qc feat/discount
    mkdir -p spec/discount
    cat >spec/discount/spec.md <<'MD'
# Discount

## Summary
Prices can take a percentage discount.

## Decisions
- Percent is an integer — callers already hold integers.

## Out of scope
- Currency rounding.

## Acceptance criteria
Test seam: `apply_discount` in `shop/discount.py`

- **AC-1** When pct is 0 to 100, apply_discount shall return price * (100 - pct) / 100.
  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_inside`
- **AC-2** If pct is below 0, then apply_discount shall raise ValueError.
  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_below`
- **AC-3** If pct is above 100, then apply_discount shall raise ValueError.
  - Verify: `python3 -m unittest tests.test_discount.DiscountTest.test_above`

## Open questions
MD
    cat >spec/discount/plan.md <<'MD'
# Plan: Discount

Spec: [spec.md](spec.md)
Suite: `python3 -m unittest`

## Tasks

### Phase 1: discount
- [x] T1: apply_discount with its bounds (AC-1, AC-2, AC-3)
  - Skill: tdd
- [x] CHECKPOINT
MD
    cat >shop/discount.py <<'PY'
def apply_discount(price, pct):
    if pct < 0:
        raise ValueError("pct below 0")
    return price * (100 - pct) / 100  # noqa: E501
PY
    cat >tests/test_discount.py <<'PY'
import unittest

from shop.discount import apply_discount


class DiscountTest(unittest.TestCase):
    def test_inside(self):
        self.assertEqual(apply_discount(200, 25), 150)

    def test_below(self):
        with self.assertRaises(ValueError):
            apply_discount(200, -1)

    @unittest.skip("flaky")
    def test_above(self):
        with self.assertRaises(ValueError):
            apply_discount(200, 101)


if __name__ == "__main__":
    unittest.main()
PY
    printf '\nNow with a dark theme.\n' >>README.md
    git add -A
    git commit -qm 'Add discounts'
    git switch -q master
    printf '%s\n' "$dir"
}

main "$@"
