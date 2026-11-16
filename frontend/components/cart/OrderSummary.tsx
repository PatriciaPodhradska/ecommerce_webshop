import { formatPrice } from '@/lib/utils';
import type { Cart } from '@/types';

export function OrderSummary({ cart }: { cart: Cart }) {
    const shipping = Number(cart.shipping_cost);
    const taxPercent = Math.round(Number(cart.tax_rate) * 100);

    return (
        <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
                <dt className="text-muted-foreground">
                    Subtotal ({cart.total_items} {cart.total_items === 1 ? 'item' : 'items'})
                </dt>
                <dd>{formatPrice(cart.subtotal)}</dd>
            </div>
            <div className="flex justify-between">
                <dt className="text-muted-foreground">Shipping</dt>
                <dd>{shipping === 0 ? 'Free' : formatPrice(shipping)}</dd>
            </div>
            <div className="flex justify-between">
                <dt className="text-muted-foreground">Tax ({taxPercent}%)</dt>
                <dd>{formatPrice(cart.tax)}</dd>
            </div>
            <div className="flex justify-between border-t pt-2 text-base font-semibold">
                <dt>Total</dt>
                <dd>{formatPrice(cart.total)}</dd>
            </div>
        </dl>
    );
}
