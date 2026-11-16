'use client';

import Link from 'next/link';
import { ShoppingCart } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';
import { Sheet, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { CartLine } from '@/components/cart/CartLine';
import { CheckoutButton } from '@/components/cart/CartView';
import { OrderSummary } from '@/components/cart/OrderSummary';
import { useCartLineActions } from '@/components/cart/useCartLineActions';
import { useCart } from '@/contexts/CartContext';
import { cn } from '@/lib/utils';

export function CartDrawer() {
    const { cart, isGuest, drawerOpen, setDrawerOpen } = useCart();
    const { pendingItemId, changeQuantity, remove } = useCartLineActions();
    const close = () => setDrawerOpen(false);

    return (
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
            <SheetContent className="w-full gap-0 sm:max-w-md">
                <SheetHeader className="border-b">
                    <SheetTitle className="text-lg">Your cart</SheetTitle>
                    <SheetDescription>
                        {cart.total_items} {cart.total_items === 1 ? 'item' : 'items'}
                    </SheetDescription>
                </SheetHeader>

                {cart.items.length === 0 ? (
                    <div className="flex flex-1 flex-col items-center justify-center gap-4 p-4 text-center text-muted-foreground">
                        <ShoppingCart className="h-10 w-10" />
                        Your cart is empty.
                        <Link href="/products" className={buttonVariants({ variant: 'outline' })} onClick={close}>
                            Browse products
                        </Link>
                    </div>
                ) : (
                    <>
                        <ul className="flex-1 divide-y overflow-y-auto px-4">
                            {cart.items.map((item) => (
                                <CartLine
                                    key={item.id}
                                    item={item}
                                    compact
                                    pending={pendingItemId === item.id}
                                    onNavigate={close}
                                    onQuantityChange={(quantity) => changeQuantity(item.id, quantity)}
                                    onRemove={() => remove(item.id)}
                                />
                            ))}
                        </ul>
                        <SheetFooter className="border-t">
                            <OrderSummary cart={cart} />
                            <CheckoutButton isGuest={isGuest} disabled={!cart.can_checkout} onNavigate={close} />
                            <Link
                                href="/cart"
                                className={cn(buttonVariants({ variant: 'outline' }), 'w-full')}
                                onClick={close}
                            >
                                View cart
                            </Link>
                        </SheetFooter>
                    </>
                )}
            </SheetContent>
        </Sheet>
    );
}
