import type { Metadata } from 'next';
import { CheckoutView } from '@/components/checkout/CheckoutView';

export const metadata: Metadata = {
    title: 'Checkout - E-Shop',
};

export default function CheckoutPage() {
    return (
        <div className="container mx-auto px-4 py-12">
            <h1 className="mb-8 text-3xl font-bold">Checkout</h1>
            <CheckoutView />
        </div>
    );
}
