'use client';

import { type ReactNode, useState } from 'react';
import Link from 'next/link';
import { Loader2, ShoppingCart } from 'lucide-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CartLine } from '@/components/cart/CartLine';
import { OrderSummary } from '@/components/cart/OrderSummary';
import { useCartLineActions } from '@/components/cart/useCartLineActions';
import { useCart } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';

export function CartView() {
    const { cart, loading, isGuest, clearCart } = useCart();
    const { pendingItemId, changeQuantity, remove } = useCartLineActions();
    const [clearing, setClearing] = useState(false);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading your cart...
            </div>
        );
    }

    if (cart.items.length === 0) {
        return (
            <EmptyState
                title="Your cart is empty"
                description="Find something you like and add it to your cart."
                action={
                    <Link href="/products" className={buttonVariants()}>
                        Browse products
                    </Link>
                }
            />
        );
    }

    const handleClear = async () => {
        if (!confirm('Remove all items from your cart?')) {
            return;
        }
        setClearing(true);
        try {
            await clearCart();
        } catch {
            // CartContext already shows an error toast.
        } finally {
            setClearing(false);
        }
    };

    return (
        <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
            <div>
                <ul className="divide-y rounded-lg border">
                    {cart.items.map((item) => (
                        <CartLine
                            key={item.id}
                            item={item}
                            pending={pendingItemId === item.id || clearing}
                            onQuantityChange={(quantity) => changeQuantity(item.id, quantity)}
                            onRemove={() => remove(item.id)}
                        />
                    ))}
                </ul>
                <div className="mt-4 flex items-center justify-between">
                    <Link href="/products" className={buttonVariants({ variant: 'link' })}>
                        Continue shopping
                    </Link>
                    <Button variant="ghost" onClick={handleClear} disabled={clearing}>
                        {clearing && <Loader2 className="animate-spin" />}
                        Clear cart
                    </Button>
                </div>
            </div>

            <Card className="h-fit lg:sticky lg:top-24">
                <CardHeader>
                    <CardTitle>Order summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <OrderSummary cart={cart} />

                    {!cart.can_checkout && (
                        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
                            Some items can&apos;t be ordered right now. Update or remove them before checking out.
                        </p>
                    )}

                    <CheckoutButton isGuest={isGuest} disabled={!cart.can_checkout} />
                </CardContent>
            </Card>
        </div>
    );
}

export function CheckoutButton({
    isGuest,
    disabled,
    onNavigate,
}: {
    isGuest: boolean;
    disabled: boolean;
    onNavigate?: () => void;
}) {
    const className = cn(buttonVariants({ size: 'lg' }), 'w-full');
    if (disabled) {
        return (
            <Button size="lg" className="w-full" disabled>
                Checkout
            </Button>
        );
    }
    if (isGuest) {
        return (
            <div className="space-y-2">
                <Link href="/account/login?next=/checkout" className={className} onClick={onNavigate}>
                    Sign in to check out
                </Link>
                <p className="text-center text-xs text-muted-foreground">
                    Your cart is kept when you sign in.{' '}
                    <Link href="/account/register" className="underline underline-offset-2" onClick={onNavigate}>
                        Create an account
                    </Link>
                </p>
            </div>
        );
    }
    return (
        <Link href="/checkout" className={className} onClick={onNavigate}>
            Checkout
        </Link>
    );
}

function EmptyState({
    title,
    description,
    action,
}: {
    title: string;
    description: string;
    action: ReactNode;
}) {
    return (
        <div className="flex flex-col items-center rounded-lg border border-dashed px-4 py-16 text-center">
            <ShoppingCart className="mb-4 h-12 w-12 text-muted-foreground" />
            <h2 className="mb-2 text-xl font-semibold">{title}</h2>
            <p className="mb-6 max-w-sm text-muted-foreground">{description}</p>
            {action}
        </div>
    );
}
