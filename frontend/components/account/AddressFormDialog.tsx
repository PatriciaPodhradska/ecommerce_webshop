'use client';

import { useEffect, useState } from 'react';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import axiosClient from '@/lib/axios';
import type { Address } from '@/types';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type AddressForm = Omit<Address, 'id'>;
type FieldErrors = Partial<Record<string, string[]>>;

const EMPTY_FORM: AddressForm = {
    address_type: 'shipping',
    full_name: '',
    street_address: '',
    city: '',
    state: '',
    postal_code: '',
    country: '',
    phone: '',
    is_default: false,
};

const TEXT_FIELDS: { name: keyof AddressForm; label: string; autoComplete: string; wide?: boolean }[] = [
    { name: 'full_name', label: 'Full name', autoComplete: 'name', wide: true },
    { name: 'street_address', label: 'Street address', autoComplete: 'street-address', wide: true },
    { name: 'postal_code', label: 'Postal code', autoComplete: 'postal-code' },
    { name: 'city', label: 'City', autoComplete: 'address-level2' },
    { name: 'state', label: 'State / province', autoComplete: 'address-level1' },
    { name: 'country', label: 'Country', autoComplete: 'country-name' },
    { name: 'phone', label: 'Phone', autoComplete: 'tel', wide: true },
];

interface AddressFormDialogProps {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    /** The address to edit, or null to add a new one. */
    address: Address | null;
    defaultIsDefault?: boolean;
    /** Locks the type, e.g. to "shipping" during checkout. */
    fixedType?: Address['address_type'];
    onSaved: (address: Address) => void;
}

export function AddressFormDialog({
    open,
    onOpenChange,
    address,
    defaultIsDefault = false,
    fixedType,
    onSaved,
}: AddressFormDialogProps) {
    const [form, setForm] = useState<AddressForm>(EMPTY_FORM);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!open) {
            return;
        }
        setErrors({});
        if (address) {
            const { id: _id, ...rest } = address;
            setForm(rest);
        } else {
            setForm({ ...EMPTY_FORM, address_type: fixedType ?? 'shipping', is_default: defaultIsDefault });
        }
    }, [open, address, defaultIsDefault, fixedType]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            const response = address
                ? await axiosClient.put<Address>(`/auth/addresses/${address.id}/`, form)
                : await axiosClient.post<Address>('/auth/addresses/', form);
            toast.success(address ? 'Address updated' : 'Address added');
            onOpenChange(false);
            onSaved(response.data);
        } catch (error) {
            setErrors(isAxiosError<FieldErrors>(error) ? (error.response?.data ?? {}) : {});
            toast.error('Please check the address details');
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg">
                <DialogHeader>
                    <DialogTitle>{address ? 'Edit address' : 'Add address'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {!fixedType && (
                        <div className="space-y-1.5">
                            <Label htmlFor="address-type">Type</Label>
                            <select
                                id="address-type"
                                value={form.address_type}
                                onChange={(e) =>
                                    setForm({ ...form, address_type: e.target.value as Address['address_type'] })
                                }
                                className="h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs"
                            >
                                <option value="shipping">Shipping</option>
                                <option value="billing">Billing</option>
                            </select>
                        </div>
                    )}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {TEXT_FIELDS.map(({ name, label, autoComplete, wide }) => (
                            <div key={name} className={wide ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
                                <Label htmlFor={`address-${name}`}>{label}</Label>
                                <Input
                                    id={`address-${name}`}
                                    required
                                    autoComplete={autoComplete}
                                    value={form[name] as string}
                                    onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                                    aria-invalid={Boolean(errors[name])}
                                />
                                {errors[name] && <p className="text-sm text-red-600">{errors[name]?.[0]}</p>}
                            </div>
                        ))}
                    </div>
                    <label className="flex items-center gap-2 text-sm">
                        <input
                            type="checkbox"
                            checked={form.is_default}
                            onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                            className="h-4 w-4"
                        />
                        Use as my default {form.address_type} address
                    </label>
                    <div className="flex justify-end gap-2 pt-2">
                        <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                            Cancel
                        </Button>
                        <Button type="submit" disabled={saving}>
                            {saving ? 'Saving...' : 'Save address'}
                        </Button>
                    </div>
                </form>
            </DialogContent>
        </Dialog>
    );
}
