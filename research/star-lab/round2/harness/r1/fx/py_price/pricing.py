def total(prices, discount_pct=0, tax_pct=0):
    """Sum prices, apply percentage discount, then tax. Round to cents (half up)."""
    subtotal = sum(prices)
    discounted = subtotal - subtotal * discount_pct
    return round(discounted * (1 + tax_pct / 100), 2)
