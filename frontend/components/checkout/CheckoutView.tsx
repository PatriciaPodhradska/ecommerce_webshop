'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import { Info, Loader2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '@/lib/axios';
import { AddressLines } from '@/components/account/AddressBook';
import { AddressFormDialog } from '@/components/account/AddressFormDialog';
import { OrderSummary } from '@/components/cart/OrderSummary';
import { Button, buttonVariants } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { cn, formatPrice } from '@/lib/utils';
import type { Address, ApiResponse, Order } from '@/types';

type CheckoutErrors = { detail?: string; address_id?: string[]; notes?: string[] };

function checkoutErrorMessage(error: unknown) {
    if (!isAxiosError<CheckoutErrors>(error)) {
        return 'Something went wrong. Please try again.';
    }
    const data = error.response?.data;
    return data?.detail || data?.address_id?.[0] || data?.notes?.[0] || 'Could not place your order. Please try again.';
}

export function CheckoutView() {
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const { cart, loading: cartLoading, refreshCart } = useCart();
    const [addresses, setAddresses] = useState<Address[] | null>(null);
    const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [notes, setNotes] = useState('');
    const [placing, setPlacing] = useState(false);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!authLoading && !user) {
            router.replace('/account/login?next=/checkout');
        }
    }, [authLoading, user, router]);

    const fetchAddresses = useCallback(async (selectId?: number) => {
        try {
            const response = await axiosClient.get<ApiResponse<Address>>('/auth/addresses/');
            const shipping = response.data.results.filter((address) => address.address_type === 'shipping');
            setAddresses(shipping);
            setSelectedAddressId((current) => {
                const wanted = selectId ?? current;
                if (wanted && shipping.some((address) => address.id === wanted)) {
                    return wanted;
                }
                return (shipping.find((address) => address.is_default) ?? shipping[0])?.id ?? null;
            });
        } catch (fetchError) {
            console.error('Error fetching addresses:', fetchError);
            toast.error('Could not load your addresses');
            setAddresses([]);
        }
    }, []);

    useEffect(() => {
        if (user) {
            fetchAddresses();
        }
    }, [user, fetchAddresses]);

    const placeOrder = async () => {
        if (!selectedAddressId) {
            return;
        }
        setPlacing(true);
        setError('');
        try {
            const response = await axiosClient.post<Order>('/orders/create/', {
                address_id: selectedAddressId,
                notes,
            });
            await refreshCart();
            router.push(`/checkout/confirmation/${response.data.id}`);
        } catch (placeError) {
            setError(checkoutErrorMessage(placeError));
            await refreshCart();
            setPlacing(false);
        }
    };

    if (authLoading || !user || cartLoading || placing) {
        return (
            <div className="flex items-center justify-center py-16 text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                {placing ? 'Placing your order...' : 'Loading checkout...'}
            </div>
        );
    }

    if (cart.items.length === 0) {
        return (
            <div className="rounded-lg border border-dashed px-4 py-16 text-center">
                <p className="mb-4 text-muted-foreground">Your cart is empty, so there&apos;s nothing to check out.</p>
                <Link href="/products" className={buttonVariants()}>
                    Browse products
                </Link>
            </div>
        );
    }

    const canPlaceOrder = cart.can_checkout && selectedAddressId !== null;

    return (
        <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
            <div className="space-y-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-4">
                        <CardTitle>1. Shipping address</CardTitle>
                        <Button variant="outline" size="sm" onClick={() => setDialogOpen(true)}>
                            <Plus className="h-4 w-4" />
                            Add address
                        </Button>
                    </CardHeader>
                    <CardContent>
                        {addresses === null ? (
                            <p className="text-sm text-muted-foreground">Loading addresses...</p>
                        ) : addresses.length === 0 ? (
                            <div className="py-4 text-center text-sm text-muted-foreground">
                                <p className="mb-3">Add a shipping address to continue.</p>
                                <Button onClick={() => setDialogOpen(true)}>Add shipping address</Button>
                            </div>
                        ) : (
                            <fieldset className="grid gap-3 sm:grid-cols-2">
                                <legend className="sr-only">Choose a shipping address</legend>
                                {addresses.map((address) => (
                                    <label
                                        key={address.id}
                                        className={cn(
                                            'flex cursor-pointer gap-3 rounded-lg border p-4 transition-colors',
                                            selectedAddressId === address.id
                                                ? 'border-primary ring-1 ring-primary'
                                                : 'hover:bg-muted/50',
                                        )}
                                    >
                                        <input
                                            type="radio"
                                            name="shipping-address"
                                            className="mt-1 h-4 w-4"
                                            checked={selectedAddressId === address.id}
                                            onChange={() => setSelectedAddressId(address.id)}
                                        />
                                        <AddressLines address={address} />
                                    </label>
                                ))}
                            </fieldset>
                        )}
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle>2. Order notes</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-1.5">
                        <Label htmlFor="order-notes">Anything we should know? (optional)</Label>
                        <Textarea
                            id="order-notes"
                            value={notes}
                            maxLength={1000}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="For example: leave the package with the neighbour."
                        />
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between gap-4">
                        <CardTitle>3. Review items</CardTitle>
                        <Link href="/cart" className={buttonVariants({ variant: 'link', size: 'sm' })}>
                            Edit cart
                        </Link>
                    </CardHeader>
                    <CardContent>
                        <ul className="divide-y">
                            {cart.items.map((item) => (
                                <li key={item.id} className="flex items-center gap-4 py-3">
                                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-muted">
                                        {item.product.image && (
                                            <Image
                                                src={item.product.image}
                                                alt={item.product.name}
                                                fill
                                                sizes="64px"
                                                className="object-cover"
                                            />
                                        )}
                                    </div>
                                    <div className="min-w-0 flex-1">
                                        <p className="line-clamp-1 font-medium">{item.product.name}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {item.quantity} × {formatPrice(item.product.price)}
                                        </p>
                                        {item.issue && (
                                            <p className="text-sm font-medium text-destructive">
                                                Needs attention in your cart
                                            </p>
                                        )}
                                    </div>
                                    <span className="font-medium">{formatPrice(item.subtotal)}</span>
                                </li>
                            ))}
                        </ul>
                    </CardContent>
                </Card>
            </div>

            <Card className="h-fit lg:sticky lg:top-24">
                <CardHeader>
                    <CardTitle>Order summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                    <OrderSummary cart={cart} />

                    <p className="flex gap-2 rounded-md bg-muted p-3 text-sm text-muted-foreground">
                        <Info className="mt-0.5 h-4 w-4 shrink-0" />
                        Online payment isn&apos;t connected yet. Your order is saved as pending until payment is added.
                    </p>

                    {!cart.can_checkout && (
                        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-800">
                            Some items can&apos;t be ordered right now.{' '}
                            <Link href="/cart" className="underline underline-offset-2">
                                Review your cart
                            </Link>
                            .
                        </p>
                    )}
                    {error && (
                        <p role="alert" className="rounded-md bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <Button size="lg" className="w-full" onClick={placeOrder} disabled={!canPlaceOrder}>
                        Place order · {formatPrice(cart.total)}
                    </Button>
                </CardContent>
            </Card>

            <AddressFormDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                address={null}
                fixedType="shipping"
                defaultIsDefault={addresses?.length === 0}
                onSaved={(address) => fetchAddresses(address.id)}
            />
        </div>
    );
}
