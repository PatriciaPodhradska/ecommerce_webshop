import type { Metadata } from 'next';
import { CartView } from '@/components/cart/CartView';

export const metadata: Metadata = {
    title: 'Cart - E-Shop',
};

export default function CartPage() {
    return (
        <div className="container mx-auto px-4 py-12">
            <h1 className="mb-8 text-3xl font-bold">Shopping Cart</h1>
            <CartView />
        </div>
    );
}
