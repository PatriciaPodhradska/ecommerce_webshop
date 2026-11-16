export interface User {
    id: number;
    email: string;
    username: string;
    first_name: string;
    last_name: string;
    phone?: string;
    avatar?: string;
    is_verified: boolean;
    date_joined: string;
    is_staff?: boolean; 
    is_superuser?: boolean;
}

export interface Category {
    id: number;
    name: string;
    slug: string;
    description?: string;
    image?: string;
    parent?: number;
    children?: Category[];
}

export interface Product {
    id: number;
    name: string;
    slug: string;
    description: string;
    price: string;
    compare_price?: string;
    category: number;
    category_name: string;
    category_slug: string;
    stock: number;
    in_stock: boolean;
    sku: string;
    image?: string;
    images: ProductImage[];
    is_featured: boolean;
    created_at: string;
}

export interface ProductImage {
    id: number;
    image: string;
    is_primary: boolean;
}

export type CartItemIssue = 'unavailable' | 'out_of_stock' | 'insufficient_stock';

export interface CartItem {
    id: number;
    product: Product;
    quantity: number;
    subtotal: string;
    issue: CartItemIssue | null;
    created_at: string | null;
}

export interface Cart {
    id: number;
    items: CartItem[];
    total_items: number;
    subtotal: string;
    shipping_cost: string;
    tax: string;
    tax_rate: string;
    total: string;
    can_checkout: boolean;
    created_at: string | null;
    updated_at: string | null;
}

export interface Address {
    id: number;
    address_type: 'shipping' | 'billing';
    full_name: string;
    street_address: string;
    city: string;
    state: string;
    postal_code: string;
    country: string;
    phone: string;
    is_default: boolean;
}

export type OrderStatus = 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded';

export interface OrderItem {
    id: number;
    product: Product;
    quantity: number;
    price: string;
    subtotal: string;
}

export interface Order {
    id: number;
    order_number: string;
    status: OrderStatus;
    subtotal: string;
    shipping_cost: string;
    tax: string;
    total: string;
    shipping_address: Address | null;
    notes: string;
    items: OrderItem[];
    created_at: string;
}

export interface ApiResponse<T> {
    count: number;
    next: string | null;
    previous: string | null;
    results: T[];
}