'use client';

import { useCallback, useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronDown, ChevronLeft, ChevronRight, Loader2, Package } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '@/lib/axios';
import type { ApiResponse, Order } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { OrderStatusBadge } from '@/components/account/OrderStatusBadge';
import { cn, formatDate, formatPrice } from '@/lib/utils';

const PAGE_SIZE = 20;
const CANCELLABLE = ['pending', 'processing'];

export default function OrderHistoryPage() {
    const [orders, setOrders] = useState<Order[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [page, setPage] = useState(1);
    const [loading, setLoading] = useState(true);
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [cancellingId, setCancellingId] = useState<number | null>(null);

    const fetchOrders = useCallback(async (pageNumber: number) => {
        setLoading(true);
        try {
            const response = await axiosClient.get<ApiResponse<Order>>('/orders/', {
                params: { page: pageNumber },
            });
            setOrders(response.data.results);
            setTotalCount(response.data.count);
        } catch (error) {
            console.error('Error fetching orders:', error);
            toast.error('Could not load your orders');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchOrders(page);
    }, [fetchOrders, page]);

    const cancelOrder = async (order: Order) => {
        if (!confirm(`Cancel order #${order.order_number}?`)) return;
        setCancellingId(order.id);
        try {
            await axiosClient.post(`/orders/${order.id}/cancel/`);
            toast.success('Order cancelled');
            await fetchOrders(page);
        } catch (error) {
            console.error('Error cancelling order:', error);
            toast.error('This order can no longer be cancelled');
        } finally {
            setCancellingId(null);
        }
    };

    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

    if (loading && orders.length === 0) {
        return (
            <div className="flex items-center py-12 text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading orders...
            </div>
        );
    }

    return (
        <div className="space-y-4">
            <div>
                <h2 className="text-xl font-semibold">Order History</h2>
                <p className="text-sm text-muted-foreground">
                    {totalCount === 0
                        ? 'No orders yet'
                        : `${totalCount} ${totalCount === 1 ? 'order' : 'orders'}`}
                </p>
            </div>

            {orders.length === 0 ? (
                <Card>
                    <CardContent className="py-12 text-center">
                        <Package className="mx-auto mb-3 h-10 w-10 text-muted-foreground" />
                        <p className="mb-4 text-muted-foreground">You haven't placed any orders yet.</p>
                        <Link href="/products">
                            <Button>Browse products</Button>
                        </Link>
                    </CardContent>
                </Card>
            ) : (
                orders.map((order) => {
                    const expanded = expandedId === order.id;
                    return (
                        <Card key={order.id} className="overflow-hidden py-0">
                            <button
                                type="button"
                                onClick={() => setExpandedId(expanded ? null : order.id)}
                                aria-expanded={expanded}
                                className="flex w-full flex-wrap items-center justify-between gap-4 p-4 text-left hover:bg-muted/50"
                            >
                                <div>
                                    <p className="font-semibold">#{order.order_number}</p>
                                    <p className="text-sm text-muted-foreground">
                                        Placed {formatDate(order.created_at)} · {order.items.length}{' '}
                                        {order.items.length === 1 ? 'item' : 'items'}
                                    </p>
                                </div>
                                <div className="flex items-center gap-4">
                                    <OrderStatusBadge status={order.status} />
                                    <span className="font-semibold">{formatPrice(order.total)}</span>
                                    <ChevronDown
                                        className={cn('h-4 w-4 transition-transform', expanded && 'rotate-180')}
                                    />
                                </div>
                            </button>

                            {expanded && (
                                <div className="space-y-6 border-t p-4">
                                    <ul className="divide-y">
                                        {order.items.map((item) => (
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
                                                <div className="flex-1">
                                                    <p className="font-medium">{item.product.name}</p>
                                                    <p className="text-sm text-muted-foreground">
                                                        {item.quantity} × {formatPrice(item.price)}
                                                    </p>
                                                </div>
                                                <span className="font-medium">{formatPrice(item.subtotal)}</span>
                                            </li>
                                        ))}
                                    </ul>

                                    <div className="grid gap-6 sm:grid-cols-2">
                                        <div className="text-sm">
                                            <h4 className="mb-2 font-semibold">Shipping address</h4>
                                            {order.shipping_address ? (
                                                <address className="not-italic text-muted-foreground">
                                                    {order.shipping_address.full_name}
                                                    <br />
                                                    {order.shipping_address.street_address}
                                                    <br />
                                                    {order.shipping_address.postal_code} {order.shipping_address.city}
                                                    <br />
                                                    {order.shipping_address.country}
                                                </address>
                                            ) : (
                                                <p className="text-muted-foreground">Address no longer available</p>
                                            )}
                                            {order.notes && (
                                                <p className="mt-3 text-muted-foreground">
                                                    <span className="font-medium text-foreground">Notes:</span> {order.notes}
                                                </p>
                                            )}
                                        </div>

                                        <dl className="space-y-1 text-sm">
                                            <div className="flex justify-between">
                                                <dt className="text-muted-foreground">Subtotal</dt>
                                                <dd>{formatPrice(order.subtotal)}</dd>
                                            </div>
                                            <div className="flex justify-between">
                                                <dt className="text-muted-foreground">Shipping</dt>
                                                <dd>
                                                    {Number(order.shipping_cost) === 0
                                                        ? 'Free'
                                                        : formatPrice(order.shipping_cost)}
                                                </dd>
                                            </div>
                                            <div className="flex justify-between">
                                                <dt className="text-muted-foreground">Tax</dt>
                                                <dd>{formatPrice(order.tax)}</dd>
                                            </div>
                                            <div className="flex justify-between border-t pt-1 font-semibold">
                                                <dt>Total</dt>
                                                <dd>{formatPrice(order.total)}</dd>
                                            </div>
                                        </dl>
                                    </div>

                                    {CANCELLABLE.includes(order.status) && (
                                        <div className="flex justify-end">
                                            <Button
                                                variant="destructive"
                                                size="sm"
                                                disabled={cancellingId === order.id}
                                                onClick={() => cancelOrder(order)}
                                            >
                                                {cancellingId === order.id ? 'Cancelling...' : 'Cancel order'}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </Card>
                    );
                })
            )}

            {totalPages > 1 && (
                <nav className="flex items-center justify-center gap-3 pt-4" aria-label="Pagination">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    <span className="text-sm text-muted-foreground">
                        Page {page} of {totalPages}
                    </span>
                    <Button
                        variant="outline"
                        size="sm"
                        disabled={page >= totalPages}
                        onClick={() => setPage(page + 1)}
                    >
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </nav>
            )}
        </div>
    );
}
