import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ProductCatalog } from '@/components/products/ProductCatalog';
import { ProductGrid } from '@/components/products/ProductGrid';

export const metadata: Metadata = {
    title: 'Products - E-Shop',
};

export default function ProductsPage() {
    return (
        <div className="container mx-auto px-4 py-12">
            <h1 className="mb-8 text-3xl font-bold">All Products</h1>
            <Suspense fallback={<ProductGrid products={[]} loading />}>
                <ProductCatalog />
            </Suspense>
        </div>
    );
}
