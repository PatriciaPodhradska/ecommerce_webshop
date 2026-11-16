'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Headset, Package, UserCog } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import axiosClient from '@/lib/axios';
import type { ApiResponse, Order } from '@/types';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { OrderStatusBadge } from '@/components/account/OrderStatusBadge';
import { formatDate, formatPrice } from '@/lib/utils';

const SECTIONS = [
    {
        href: '/account/orders',
        title: 'Order History',
        description: 'Track, review and cancel your orders.',
        icon: Package,
    },
    {
        href: '/account/profile',
        title: 'Account & Profile',
        description: 'Update your personal details and addresses.',
        icon: UserCog,
    },
    {
        href: '/account/support',
        title: 'Customer Support',
        description: 'Get help and chat with our team.',
        icon: Headset,
    },
];

export default function AccountOverviewPage() {
    const { user } = useAuth();
    const [recentOrders, setRecentOrders] = useState<Order[]>([]);
    const [orderCount, setOrderCount] = useState(0);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        axiosClient
            .get<ApiResponse<Order>>('/orders/')
            .then((response) => {
                setRecentOrders(response.data.results.slice(0, 3));
                setOrderCount(response.data.count);
            })
            .catch((error) => console.error('Error fetching orders:', error))
            .finally(() => setLoading(false));
    }, []);

    return (
        <div className="space-y-8">
            <div>
                <h2 className="text-xl font-semibold">
                    Welcome back{user?.first_name ? `, ${user.first_name}` : ''}!
                </h2>
                <p className="text-muted-foreground">
                    Member since {user?.date_joined ? formatDate(user.date_joined) : '—'}
                </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
                {SECTIONS.map(({ href, title, description, icon: Icon }) => (
                    <Link key={href} href={href} className="group">
                        <Card className="h-full transition-shadow group-hover:shadow-md">
                            <CardContent className="space-y-2 pt-6">
                                <Icon className="h-7 w-7 text-blue-600" />
                                <h3 className="font-semibold">{title}</h3>
                                <p className="text-sm text-muted-foreground">{description}</p>
                            </CardContent>
                        </Card>
                    </Link>
                ))}
            </div>

            <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                    <CardTitle>Recent orders</CardTitle>
                    {orderCount > 0 && (
                        <Link
                            href="/account/orders"
                            className="flex items-center gap-1 text-sm font-medium text-blue-600 hover:underline"
                        >
                            View all {orderCount}
                            <ArrowRight className="h-4 w-4" />
                        </Link>
                    )}
                </CardHeader>
                <CardContent>
                    {loading ? (
                        <p className="text-sm text-muted-foreground">Loading orders...</p>
                    ) : recentOrders.length === 0 ? (
                        <div className="py-6 text-center">
                            <p className="mb-3 text-muted-foreground">You haven't placed any orders yet.</p>
                            <Link href="/products" className="font-medium text-blue-600 hover:underline">
                                Start shopping
                            </Link>
                        </div>
                    ) : (
                        <ul className="divide-y">
                            {recentOrders.map((order) => (
                                <li key={order.id} className="flex items-center justify-between gap-4 py-3">
                                    <div>
                                        <p className="font-medium">#{order.order_number}</p>
                                        <p className="text-sm text-muted-foreground">
                                            {formatDate(order.created_at)} · {order.items.length}{' '}
                                            {order.items.length === 1 ? 'item' : 'items'}
                                        </p>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <OrderStatusBadge status={order.status} />
                                        <span className="font-semibold">{formatPrice(order.total)}</span>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </CardContent>
            </Card>
        </div>
    );
}
