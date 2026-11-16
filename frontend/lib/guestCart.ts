export interface GuestCartLine {
    product_id: number;
    quantity: number;
}

const STORAGE_KEY = 'guest_cart';

export function readGuestCart(): GuestCartLine[] {
    try {
        const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
        if (!Array.isArray(parsed)) {
            return [];
        }
        return parsed.filter(
            (line): line is GuestCartLine =>
                Number.isInteger(line?.product_id) && Number.isInteger(line?.quantity) && line.quantity > 0,
        );
    } catch {
        return [];
    }
}

export function writeGuestCart(lines: GuestCartLine[]) {
    if (lines.length === 0) {
        localStorage.removeItem(STORAGE_KEY);
    } else {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    }
}

export function setGuestQuantity(lines: GuestCartLine[], productId: number, quantity: number): GuestCartLine[] {
    if (quantity <= 0) {
        return lines.filter((line) => line.product_id !== productId);
    }
    if (!lines.some((line) => line.product_id === productId)) {
        return [...lines, { product_id: productId, quantity }];
    }
    return lines.map((line) => (line.product_id === productId ? { ...line, quantity } : line));
}
