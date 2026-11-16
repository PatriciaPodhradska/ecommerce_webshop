'use client';

import { useState } from 'react';
import { useCart } from '@/contexts/CartContext';

export function useCartLineActions() {
    const { updateQuantity, removeItem } = useCart();
    const [pendingItemId, setPendingItemId] = useState<number | null>(null);

    const run = async (itemId: number, action: () => Promise<void>) => {
        setPendingItemId(itemId);
        try {
            await action();
        } catch {
            // CartContext already shows an error toast.
        } finally {
            setPendingItemId(null);
        }
    };

    return {
        pendingItemId,
        changeQuantity: (itemId: number, quantity: number) => run(itemId, () => updateQuantity(itemId, quantity)),
        remove: (itemId: number) => run(itemId, () => removeItem(itemId)),
    };
}
