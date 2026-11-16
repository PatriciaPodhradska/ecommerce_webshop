from decimal import Decimal

TAX_RATE = Decimal('0.10')
SHIPPING_COST = Decimal('0.00')
CENT = Decimal('0.01')


def price_breakdown(subtotal):
    """Single source of truth for cart and order totals."""
    subtotal = Decimal(subtotal).quantize(CENT)
    tax = (subtotal * TAX_RATE).quantize(CENT)
    return {
        'subtotal': subtotal,
        'shipping_cost': SHIPPING_COST,
        'tax': tax,
        'tax_rate': TAX_RATE,
        'total': subtotal + SHIPPING_COST + tax,
    }


def item_issue(product, quantity):
    """Why a cart line can't be checked out, or None if it can."""
    if not product.is_active:
        return 'unavailable'
    if product.stock == 0:
        return 'out_of_stock'
    if quantity > product.stock:
        return 'insufficient_stock'
    return None
