import type { OrderStatus } from '@/types';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<OrderStatus, string> = {
    pending: 'bg-yellow-100 text-yellow-800',
    processing: 'bg-blue-100 text-blue-800',
    shipped: 'bg-indigo-100 text-indigo-800',
    delivered: 'bg-green-100 text-green-800',
    cancelled: 'bg-gray-100 text-gray-700',
    refunded: 'bg-purple-100 text-purple-800',
};

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
    return (
        <span
            className={cn(
                'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium capitalize',
                STATUS_STYLES[status],
            )}
        >
            {status}
        </span>
    );
}