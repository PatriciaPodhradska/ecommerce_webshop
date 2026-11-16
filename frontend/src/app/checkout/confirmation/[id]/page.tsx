'use client';

import { use, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Loader2 } from 'lucide-react';
import axiosClient from '@/lib/axios';
import { AddressLines } from '@/components/account/AddressBook';
import { OrderStatusBadge } from '@/components/account/OrderStatusBadge';
import { buttonVariants } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { useAuth } from '@/contexts/AuthContext';
import { formatPrice } from '@/lib/utils';
import type { Order } from '@/types';

export default function OrderConfirmationPage({ params }: { params: Promise<{ id: string }> }) {
    const { id } = use(params);
    const router = useRouter();
    const { user, loading: authLoading } = useAuth();
    const [order, setOrder] = useState<Order | null>(null);
    const [notFound, setNotFound] = useState(false);

    useEffect(() => {
        if (authLoading) {
            return;
        }
        if (!user) {
            router.replace(`/account/login?next=/checkout/confirmation/${id}`);
            return;
        }
        axiosClient
            .get<Order>(`/orders/${id}/`)
            .then((response) => setOrder(response.data))
            .catch(() => setNotFound(true));
    }, [authLoading, user, id, router]);

    if (notFound) {
        return (
            <div className="container mx-auto px-4 py-24 text-center">
                <h1 className="mb-2 text-2xl font-bold">Order not found</h1>
                <Link href="/account/orders" className={buttonVariants()}>
                    Go to order history
                </Link>
            </div>
        );
    }

    if (!order) {
        return (
            <div className="flex items-center justify-center py-24 text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading your order...
            </div>
        );
    }

    return (
        <div className="container mx-auto max-w-2xl px-4 py-12">
            <div className="mb-8 text-center">
                <CheckCircle2 className="mx-auto mb-4 h-14 w-14 text-green-600" />
                <h1 className="mb-2 text-3xl font-bold">Thank you for your order!</h1>
                <p className="text-muted-foreground">
                    Order <span className="font-mono font-medium text-foreground">#{order.order_number}</span> has
                    been placed.
                </p>
            </div>

            <Card>
                <CardContent className="space-y-6">
                    <div className="flex items-center justify-between">
                        <span className="text-sm text-muted-foreground">Status</span>
                        <OrderStatusBadge status={order.status} />
                    </div>

                    <ul className="divide-y border-y">
                        {order.items.map((item) => (
                            <li key={item.id} className="flex justify-between gap-4 py-3 text-sm">
                                <span>
                                    {item.quantity} × {item.product.name}
                                </span>
                                <span className="font-medium">{formatPrice(item.subtotal)}</span>
                            </li>
                        ))}
                    </ul>

                    <dl className="space-y-1 text-sm">
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">Subtotal</dt>
                            <dd>{formatPrice(order.subtotal)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">Shipping</dt>
                            <dd>{Number(order.shipping_cost) === 0 ? 'Free' : formatPrice(order.shipping_cost)}</dd>
                        </div>
                        <div className="flex justify-between">
                            <dt className="text-muted-foreground">Tax</dt>
                            <dd>{formatPrice(order.tax)}</dd>
                        </div>
                        <div className="flex justify-between pt-1 text-base font-semibold">
                            <dt>Total</dt>
                            <dd>{formatPrice(order.total)}</dd>
                        </div>
                    </dl>

                    {order.shipping_address && (
                        <div>
                            <h2 className="mb-1 text-sm font-medium text-muted-foreground">Shipping to</h2>
                            <AddressLines address={order.shipping_address} />
                        </div>
                    )}
                </CardContent>
            </Card>

            <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                <Link href="/account/orders" className={buttonVariants()}>
                    View order history
                </Link>
                <Link href="/products" className={buttonVariants({ variant: 'outline' })}>
                    Continue shopping
                </Link>
            </div>
        </div>
    );
}
