from pricing import total
def test_plain(): assert total([10, 5]) == 15
def test_discount(): assert total([100], discount_pct=10) == 90
def test_tax(): assert total([100], tax_pct=8) == 108
def test_both(): assert total([200], discount_pct=25, tax_pct=10) == 165
def test_half_up(): assert total([0.125]) == 0.13
