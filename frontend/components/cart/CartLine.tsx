'use client';

import Image from 'next/image';
import Link from 'next/link';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn, formatPrice } from '@/lib/utils';
import type { CartItem } from '@/types';

interface CartLineProps {
    item: CartItem;
    pending: boolean;
    compact?: boolean;
    onNavigate?: () => void;
    onQuantityChange: (quantity: number) => void;
    onRemove: () => void;
}

export function CartLine({ item, pending, compact = false, onNavigate, onQuantityChange, onRemove }: CartLineProps) {
    const { product, quantity, issue } = item;
    const unavailable = issue === 'unavailable';
    const href = `/products/${product.id}`;
    const image = product.image ? (
        <Image src={product.image} alt={product.name} fill sizes="96px" className="object-cover" />
    ) : (
        <span className="flex h-full items-center justify-center text-xs text-muted-foreground">No image</span>
    );
    const imageClass = cn('relative shrink-0 overflow-hidden rounded-md bg-muted', compact ? 'h-16 w-16' : 'h-24 w-24');

    return (
        <li className={cn('flex gap-4', compact ? 'py-4' : 'p-4')}>
            {unavailable ? (
                <div className={cn(imageClass, 'opacity-50')}>{image}</div>
            ) : (
                <Link href={href} className={imageClass} onClick={onNavigate}>
                    {image}
                </Link>
            )}

            <div
                className={cn(
                    'flex min-w-0 flex-1 flex-col gap-2',
                    !compact && 'sm:flex-row sm:items-start sm:justify-between',
                )}
            >
                <div className="min-w-0">
                    {unavailable ? (
                        <span className="line-clamp-1 font-medium text-muted-foreground">{product.name}</span>
                    ) : (
                        <Link href={href} className="line-clamp-1 font-medium hover:text-primary" onClick={onNavigate}>
                            {product.name}
                        </Link>
                    )}
                    <p className="text-sm text-muted-foreground">{formatPrice(product.price)} each</p>
                    <IssueMessage item={item} pending={pending} onQuantityChange={onQuantityChange} />
                </div>

                <div className={cn('flex items-center justify-between gap-4', !compact && 'sm:flex-col sm:items-end')}>
                    <div className="flex items-center rounded-md border">
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onQuantityChange(quantity - 1)}
                            disabled={pending || unavailable || quantity <= 1}
                            aria-label={`Decrease quantity of ${product.name}`}
                        >
                            <Minus />
                        </Button>
                        <span className="w-8 text-center text-sm tabular-nums" aria-live="polite">
                            {quantity}
                        </span>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => onQuantityChange(quantity + 1)}
                            disabled={pending || unavailable || quantity >= product.stock}
                            aria-label={`Increase quantity of ${product.name}`}
                        >
                            <Plus />
                        </Button>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="font-semibold">{formatPrice(item.subtotal)}</span>
                        <Button
                            variant="ghost"
                            size="icon-sm"
                            onClick={onRemove}
                            disabled={pending}
                            aria-label={`Remove ${product.name} from cart`}
                        >
                            <Trash2 />
                        </Button>
                    </div>
                </div>
            </div>
        </li>
    );
}

function IssueMessage({
    item,
    pending,
    onQuantityChange,
}: Pick<CartLineProps, 'item' | 'pending' | 'onQuantityChange'>) {
    switch (item.issue) {
        case 'unavailable':
            return (
                <p className="mt-1 text-sm font-medium text-destructive">
                    No longer available. Remove it to check out.
                </p>
            );
        case 'out_of_stock':
            return (
                <p className="mt-1 text-sm font-medium text-destructive">Out of stock. Remove it to check out.</p>
            );
        case 'insufficient_stock':
            return (
                <p className="mt-1 text-sm font-medium text-amber-600">
                    Only {item.product.stock} available.{' '}
                    <button
                        type="button"
                        className="underline underline-offset-2"
                        onClick={() => onQuantityChange(item.product.stock)}
                        disabled={pending}
                    >
                        Reduce to {item.product.stock}
                    </button>
                </p>
            );
        default:
            return null;
    }
}
