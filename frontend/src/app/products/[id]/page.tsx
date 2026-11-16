import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { ChevronRight } from 'lucide-react';
import { ProductDetail } from '@/components/products/ProductDetail';
import { ProductGrid } from '@/components/products/ProductGrid';
import type { ApiResponse, Product } from '@/types';

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000/api/';

const getProduct = cache(async (id: string): Promise<Product | null> => {
    if (!/^\d+$/.test(id)) {
        return null;
    }
    const response = await fetch(`${API_URL}products/products/${id}/`, { cache: 'no-store' });
    if (response.status === 404) {
        return null;
    }
    if (!response.ok) {
        throw new Error(`Failed to load product ${id} (HTTP ${response.status})`);
    }
    return response.json();
});

async function getRelatedProducts(product: Product): Promise<Product[]> {
    try {
        const response = await fetch(
            `${API_URL}products/products/?category=${product.category}&ordering=-created_at`,
            { cache: 'no-store' },
        );
        if (!response.ok) {
            return [];
        }
        const data: ApiResponse<Product> = await response.json();
        return data.results.filter((related) => related.id !== product.id).slice(0, 4);
    } catch {
        return [];
    }
}

export async function generateMetadata({ params }: PageProps<'/products/[id]'>): Promise<Metadata> {
    const { id } = await params;
    const product = await getProduct(id);
    if (!product) {
        return { title: 'Product not found - E-Shop' };
    }
    return {
        title: `${product.name} - E-Shop`,
        description: product.description.slice(0, 160),
    };
}

export default async function ProductPage({ params }: PageProps<'/products/[id]'>) {
    const { id } = await params;
    const product = await getProduct(id);
    if (!product) {
        notFound();
    }
    const related = await getRelatedProducts(product);

    return (
        <div className="container mx-auto px-4 py-8">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-muted-foreground">
                <Link href="/products" className="hover:text-foreground">
                    Products
                </Link>
                <ChevronRight className="h-4 w-4" />
                <Link href={`/products?category=${product.category_slug}`} className="hover:text-foreground">
                    {product.category_name}
                </Link>
                <ChevronRight className="h-4 w-4" />
                <span className="truncate text-foreground" aria-current="page">
                    {product.name}
                </span>
            </nav>

            <ProductDetail product={product} />

            {related.length > 0 && (
                <section className="mt-16">
                    <h2 className="mb-6 text-2xl font-bold">More from {product.category_name}</h2>
                    <ProductGrid products={related} />
                </section>
            )}
        </div>
    );
}
