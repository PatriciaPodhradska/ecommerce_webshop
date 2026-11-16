'use client';

import { useState } from 'react';
import Image from 'next/image';
import { Loader2, Minus, Plus, ShoppingCart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useCart } from '@/contexts/CartContext';
import { cn, formatPrice } from '@/lib/utils';
import type { Product } from '@/types';

const LOW_STOCK_THRESHOLD = 5;

interface ProductDetailProps {
    product: Product;
}

export function ProductDetail({ product }: ProductDetailProps) {
    const { cart, loading: cartLoading, addToCart } = useCart();
    const [selectedImage, setSelectedImage] = useState(0);
    const [quantity, setQuantity] = useState(1);
    const [adding, setAdding] = useState(false);

    const images = [product.image, ...product.images.map((image) => image.image)].filter(
        (src, index, all): src is string => Boolean(src) && all.indexOf(src) === index,
    );
    const activeImage = images[selectedImage] ?? images[0];

    const price = Number(product.price);
    const comparePrice = product.compare_price ? Number(product.compare_price) : 0;
    const discount = comparePrice > price ? Math.round((1 - price / comparePrice) * 100) : 0;

    const inCart = cart.items.find((item) => item.product.id === product.id)?.quantity ?? 0;
    const available = Math.max(product.stock - inCart, 0);
    const clampedQuantity = Math.min(quantity, Math.max(available, 1));

    const handleAddToCart = async () => {
        setAdding(true);
        try {
            await addToCart(product.id, clampedQuantity);
            setQuantity(1);
        } catch {
            // CartContext already shows an error toast.
        } finally {
            setAdding(false);
        }
    };

    return (
        <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
            <div className="space-y-4">
                <div className="relative aspect-square overflow-hidden rounded-lg bg-muted">
                    {activeImage ? (
                        <Image
                            src={activeImage}
                            alt={product.name}
                            fill
                            priority
                            sizes="(min-width: 768px) 50vw, 100vw"
                            className="object-cover"
                        />
                    ) : (
                        <div className="flex h-full items-center justify-center text-muted-foreground">
                            No image
                        </div>
                    )}
                    {discount > 0 && (
                        <Badge className="absolute top-3 left-3 bg-red-600 text-white">
                            -{discount}%
                        </Badge>
                    )}
                </div>

                {images.length > 1 && (
                    <div className="grid grid-cols-5 gap-2">
                        {images.map((src, index) => (
                            <button
                                key={src}
                                type="button"
                                onClick={() => setSelectedImage(index)}
                                aria-label={`Show image ${index + 1}`}
                                aria-pressed={index === selectedImage}
                                className={cn(
                                    'relative aspect-square overflow-hidden rounded-md border-2 bg-muted',
                                    index === selectedImage ? 'border-primary' : 'border-transparent',
                                )}
                            >
                                <Image src={src} alt="" fill sizes="96px" className="object-cover" />
                            </button>
                        ))}
                    </div>
                )}
            </div>

            <div className="flex flex-col">
                <div className="mb-2 flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">{product.category_name}</span>
                    {product.is_featured && <Badge>Featured</Badge>}
                </div>
                <h1 className="mb-4 text-3xl font-bold">{product.name}</h1>

                <div className="mb-4 flex items-baseline gap-3">
                    <span className="text-3xl font-bold text-primary">{formatPrice(product.price)}</span>
                    {discount > 0 && (
                        <span className="text-lg text-muted-foreground line-through">
                            {formatPrice(comparePrice)}
                        </span>
                    )}
                </div>

                <StockStatus stock={product.stock} />

                {product.description && (
                    <p className="mt-6 whitespace-pre-line text-muted-foreground">{product.description}</p>
                )}

                <div className="mt-8 space-y-3 border-t pt-6">
                    {!product.in_stock ? (
                        <Button size="lg" disabled className="w-full">
                            Out of stock
                        </Button>
                    ) : cartLoading ? (
                        <Button size="lg" disabled className="w-full">
                            <Loader2 className="animate-spin" />
                        </Button>
                    ) : available === 0 ? (
                        <Button size="lg" disabled className="w-full">
                            All available stock is in your cart
                        </Button>
                    ) : (
                        <div className="flex gap-3">
                            <div className="flex items-center rounded-md border">
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setQuantity(clampedQuantity - 1)}
                                    disabled={clampedQuantity <= 1}
                                    aria-label="Decrease quantity"
                                >
                                    <Minus />
                                </Button>
                                <span className="w-10 text-center tabular-nums" aria-live="polite">
                                    {clampedQuantity}
                                </span>
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    onClick={() => setQuantity(clampedQuantity + 1)}
                                    disabled={clampedQuantity >= available}
                                    aria-label="Increase quantity"
                                >
                                    <Plus />
                                </Button>
                            </div>
                            <Button size="lg" className="flex-1" onClick={handleAddToCart} disabled={adding}>
                                {adding ? <Loader2 className="animate-spin" /> : <ShoppingCart />}
                                Add to cart
                            </Button>
                        </div>
                    )}
                    {inCart > 0 && (
                        <p className="text-sm text-muted-foreground">
                            You have {inCart} in your cart.
                        </p>
                    )}
                </div>

                <dl className="mt-8 grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 border-t pt-6 text-sm">
                    <dt className="text-muted-foreground">SKU</dt>
                    <dd>{product.sku}</dd>
                    <dt className="text-muted-foreground">Category</dt>
                    <dd>{product.category_name}</dd>
                </dl>
            </div>
        </div>
    );
}

function StockStatus({ stock }: { stock: number }) {
    if (stock === 0) {
        return <p className="text-sm font-medium text-destructive">Out of stock</p>;
    }
    if (stock <= LOW_STOCK_THRESHOLD) {
        return <p className="text-sm font-medium text-amber-600">Only {stock} left in stock</p>;
    }
    return <p className="text-sm font-medium text-green-600">In stock</p>;
}
