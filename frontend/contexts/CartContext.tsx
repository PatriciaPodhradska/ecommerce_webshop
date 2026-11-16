'use client';

import { createContext, useState, useEffect, useContext, useCallback, type ReactNode } from 'react';
import { isAxiosError } from 'axios';
import axiosClient from '@/lib/axios';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import { type GuestCartLine, readGuestCart, setGuestQuantity, writeGuestCart } from '@/lib/guestCart';
import type { Cart } from '@/types';

interface CartContextType {
    cart: Cart;
    loading: boolean;
    isGuest: boolean;
    drawerOpen: boolean;
    setDrawerOpen: (open: boolean) => void;
    addToCart: (productId: number, quantity?: number) => Promise<void>;
    updateQuantity: (itemId: number, quantity: number) => Promise<void>;
    removeItem: (itemId: number) => Promise<void>;
    clearCart: () => Promise<void>;
    refreshCart: () => Promise<void>;
}

const EMPTY_CART: Cart = {
    id: 0,
    items: [],
    total_items: 0,
    subtotal: '0.00',
    shipping_cost: '0.00',
    tax: '0.00',
    tax_rate: '0.10',
    total: '0.00',
    can_checkout: false,
    created_at: null,
    updated_at: null,
};

const CartContext = createContext<CartContextType | undefined>(undefined);

function errorDetail(error: unknown, fallback: string) {
    const detail = isAxiosError<{ detail?: string }>(error) ? error.response?.data?.detail : undefined;
    return detail || fallback;
}

async function previewGuestCart(lines: GuestCartLine[]) {
    if (lines.length === 0) {
        return EMPTY_CART;
    }
    const response = await axiosClient.post<Cart>('/cart/preview/', { items: lines });
    return response.data;
}

// Mirrors the backend's add-to-cart messages, so guests see the same feedback.
function guestAddProblem(cart: Cart, productId: number, alreadyInCart: number) {
    const line = cart.items.find((item) => item.product.id === productId);
    if (!line || line.issue === 'unavailable') {
        return 'This product is no longer available.';
    }
    if (line.issue === 'out_of_stock') {
        return 'This item is out of stock.';
    }
    if (line.issue === 'insufficient_stock') {
        const available = Math.max(line.product.stock - alreadyInCart, 0);
        return available === 0
            ? 'You already have all available stock of this item in your cart.'
            : `Only ${available} more of this item can be added to your cart.`;
    }
    return null;
}

export function CartProvider({ children }: { children: ReactNode }) {
    const { user, loading: authLoading } = useAuth();
    const [cart, setCart] = useState<Cart>(EMPTY_CART);
    const [loading, setLoading] = useState(true);
    const [drawerOpen, setDrawerOpen] = useState(false);
    const isGuest = !user;

    const fetchCart = useCallback(async () => {
        try {
            if (localStorage.getItem('access_token')) {
                const response = await axiosClient.get<Cart>('/cart/');
                setCart(response.data);
            } else {
                setCart(await previewGuestCart(readGuestCart()));
            }
        } catch (error) {
            console.error('Error fetching cart:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    const mergeGuestCart = useCallback(async () => {
        const lines = readGuestCart();
        // Clear first so a repeated effect run can't merge the same items twice.
        writeGuestCart([]);
        try {
            const response = await axiosClient.post<Cart>('/cart/merge/', { items: lines });
            setCart(response.data);
            toast.success('Items you added before signing in are now in your cart.');
        } catch (error) {
            writeGuestCart(lines);
            console.error('Error merging guest cart:', error);
            await fetchCart();
        } finally {
            setLoading(false);
        }
    }, [fetchCart]);

    // Reload whenever the logged-in user changes, so the cart follows login and logout.
    useEffect(() => {
        if (authLoading) {
            return;
        }
        setLoading(true);
        if (user && readGuestCart().length > 0) {
            mergeGuestCart();
        } else {
            fetchCart();
        }
    }, [user, authLoading, fetchCart, mergeGuestCart]);

    const addToCart = async (productId: number, quantity: number = 1) => {
        if (isGuest) {
            const lines = readGuestCart();
            const alreadyInCart = lines.find((line) => line.product_id === productId)?.quantity ?? 0;
            const nextLines = setGuestQuantity(lines, productId, alreadyInCart + quantity);
            let preview: Cart;
            try {
                preview = await previewGuestCart(nextLines);
            } catch (error) {
                toast.error('Failed to add product to cart');
                throw error;
            }
            const problem = guestAddProblem(preview, productId, alreadyInCart);
            if (problem) {
                toast.error(problem);
                throw new Error(problem);
            }
            writeGuestCart(nextLines);
            setCart(preview);
            setDrawerOpen(true);
            return;
        }

        try {
            const response = await axiosClient.post<Cart>('/cart/add/', { product_id: productId, quantity });
            setCart(response.data);
            setDrawerOpen(true);
        } catch (error) {
            toast.error(errorDetail(error, 'Failed to add product to cart'));
            throw error;
        }
    };

    const updateQuantity = async (itemId: number, quantity: number) => {
        if (isGuest) {
            const line = cart.items.find((item) => item.id === itemId);
            if (line && quantity > line.product.stock) {
                const message = `Only ${line.product.stock} of this item are available.`;
                toast.error(message);
                throw new Error(message);
            }
            const nextLines = setGuestQuantity(readGuestCart(), itemId, quantity);
            writeGuestCart(nextLines);
            setCart(await previewGuestCart(nextLines));
            return;
        }

        try {
            const response = await axiosClient.put<Cart>(`/cart/update/${itemId}/`, { quantity });
            setCart(response.data);
        } catch (error) {
            toast.error(errorDetail(error, 'Failed to update cart'));
            throw error;
        }
    };

    const removeItem = async (itemId: number) => {
        try {
            if (isGuest) {
                const nextLines = setGuestQuantity(readGuestCart(), itemId, 0);
                writeGuestCart(nextLines);
                setCart(await previewGuestCart(nextLines));
            } else {
                const response = await axiosClient.delete<Cart>(`/cart/remove/${itemId}/`);
                setCart(response.data);
            }
            toast.success('Item removed from cart');
        } catch (error) {
            toast.error(errorDetail(error, 'Failed to remove item'));
            throw error;
        }
    };

    const clearCart = async () => {
        if (isGuest) {
            writeGuestCart([]);
            setCart(EMPTY_CART);
            return;
        }
        try {
            const response = await axiosClient.delete<Cart>('/cart/clear/');
            setCart(response.data);
        } catch (error) {
            toast.error(errorDetail(error, 'Failed to clear cart'));
            throw error;
        }
    };

    return (
        <CartContext.Provider value={{
            cart,
            loading,
            isGuest,
            drawerOpen,
            setDrawerOpen,
            addToCart,
            updateQuantity,
            removeItem,
            clearCart,
            refreshCart: fetchCart
        }}>
            {children}
        </CartContext.Provider>
    );
}

export function useCart() {
    const context = useContext(CartContext);
    if (context === undefined) {
        throw new Error('useCart must be used within a CartProvider');
    }
    return context;
}
