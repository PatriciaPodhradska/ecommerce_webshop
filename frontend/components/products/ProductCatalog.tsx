'use client';

import { useCallback, useEffect, useState } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import axiosClient from '@/lib/axios';
import type { ApiResponse, Category, Product } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ProductGrid } from './ProductGrid';

const PAGE_SIZE = 20;

const SORT_OPTIONS = [
    { value: 'newest', label: 'Newest', ordering: '-created_at' },
    { value: 'price-asc', label: 'Price: low to high', ordering: 'price' },
    { value: 'price-desc', label: 'Price: high to low', ordering: '-price' },
    { value: 'name', label: 'Name: A to Z', ordering: 'name' },
];

const selectClassName =
    'h-9 rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50';

export function ProductCatalog() {
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();

    const search = searchParams.get('search') ?? '';
    const category = searchParams.get('category') ?? '';
    const sort = searchParams.get('sort') ?? 'newest';
    const featured = searchParams.get('featured') === 'true';
    const page = Math.max(1, Number(searchParams.get('page')) || 1);

    const [products, setProducts] = useState<Product[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [categories, setCategories] = useState<Category[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [searchInput, setSearchInput] = useState(search);

    const updateParams = useCallback(
        (changes: Record<string, string | null>) => {
            const params = new URLSearchParams(searchParams.toString());
            for (const [key, value] of Object.entries(changes)) {
                if (value) params.set(key, value);
                else params.delete(key);
            }
            // Any filter change starts again from the first page.
            if (!('page' in changes)) params.delete('page');
            const query = params.toString();
            router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
        },
        [searchParams, pathname, router],
    );

    useEffect(() => {
        axiosClient
            .get<Category[]>('/products/categories/')
            .then((response) => setCategories(response.data))
            .catch((err) => console.error('Error fetching categories:', err));
    }, []);

    // Keep the input in sync when the URL changes via back/forward.
    useEffect(() => {
        setSearchInput(search);
    }, [search]);

    // Debounce typing so we don't hit the API on every keystroke.
    useEffect(() => {
        if (searchInput === search) return;
        const timeout = setTimeout(() => updateParams({ search: searchInput.trim() || null }), 400);
        return () => clearTimeout(timeout);
    }, [searchInput, search, updateParams]);

    useEffect(() => {
        const controller = new AbortController();
        const ordering = SORT_OPTIONS.find((option) => option.value === sort)?.ordering ?? '-created_at';

        setLoading(true);
        setError('');
        axiosClient
            .get<ApiResponse<Product>>('/products/products/', {
                params: {
                    page,
                    ordering,
                    search: search || undefined,
                    category__slug: category || undefined,
                    is_featured: featured ? 'true' : undefined,
                },
                signal: controller.signal,
            })
            .then((response) => {
                setProducts(response.data.results);
                setTotalCount(response.data.count);
            })
            .catch((err) => {
                if (controller.signal.aborted) return;
                // DRF answers 404 for a page number past the end.
                setError(err.response?.status === 404 ? 'That page does not exist.' : 'Could not load products.');
                setProducts([]);
                setTotalCount(0);
            })
            .finally(() => {
                if (!controller.signal.aborted) setLoading(false);
            });

        return () => controller.abort();
    }, [search, category, sort, featured, page]);

    const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
    const hasFilters = Boolean(search || category || featured);
    const firstItem = totalCount === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
    const lastItem = Math.min(page * PAGE_SIZE, totalCount);

    const goToPage = (newPage: number) => {
        updateParams({ page: newPage > 1 ? String(newPage) : null });
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    return (
        <div>
            <div className="mb-6 flex flex-col gap-3 md:flex-row md:items-center">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        type="search"
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Search products..."
                        className="pl-8"
                        aria-label="Search products"
                    />
                </div>

                <select
                    value={category}
                    onChange={(e) => updateParams({ category: e.target.value || null })}
                    className={selectClassName}
                    aria-label="Filter by category"
                >
                    <option value="">All categories</option>
                    {categories.map((cat) => (
                        <option key={cat.id} value={cat.slug}>
                            {cat.name}
                        </option>
                    ))}
                </select>

                <select
                    value={sort}
                    onChange={(e) => updateParams({ sort: e.target.value === 'newest' ? null : e.target.value })}
                    className={selectClassName}
                    aria-label="Sort products"
                >
                    {SORT_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>

                <label className="flex items-center gap-2 text-sm whitespace-nowrap">
                    <input
                        type="checkbox"
                        checked={featured}
                        onChange={(e) => updateParams({ featured: e.target.checked ? 'true' : null })}
                        className="h-4 w-4"
                    />
                    Featured only
                </label>
            </div>

            <div className="mb-4 flex items-center justify-between text-sm text-muted-foreground">
                <span>
                    {loading
                        ? 'Loading...'
                        : totalCount > 0
                          ? `Showing ${firstItem}–${lastItem} of ${totalCount} products`
                          : ''}
                </span>
                {hasFilters && (
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                            setSearchInput('');
                            router.push(pathname, { scroll: false });
                        }}
                    >
                        <X className="h-4 w-4" />
                        Clear filters
                    </Button>
                )}
            </div>

            {error ? (
                <div className="py-12 text-center">
                    <p className="mb-4 text-muted-foreground">{error}</p>
                    <Button variant="outline" onClick={() => goToPage(1)}>
                        Back to first page
                    </Button>
                </div>
            ) : (
                <ProductGrid products={products} loading={loading} />
            )}

            {!loading && !error && totalPages > 1 && (
                <nav className="mt-10 flex items-center justify-center gap-2" aria-label="Pagination">
                    <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => goToPage(page - 1)}>
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                    </Button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((number) => (
                        <Button
                            key={number}
                            variant={number === page ? 'default' : 'outline'}
                            size="icon-sm"
                            onClick={() => goToPage(number)}
                            aria-current={number === page ? 'page' : undefined}
                        >
                            {number}
                        </Button>
                    ))}
                    <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => goToPage(page + 1)}>
                        Next
                        <ChevronRight className="h-4 w-4" />
                    </Button>
                </nav>
            )}
        </div>
    );
}
