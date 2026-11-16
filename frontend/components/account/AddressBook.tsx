'use client';

import { useCallback, useEffect, useState } from 'react';
import { MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import axiosClient from '@/lib/axios';
import type { Address, ApiResponse } from '@/types';
import { AddressFormDialog } from '@/components/account/AddressFormDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export function AddressBook() {
    const [addresses, setAddresses] = useState<Address[]>([]);
    const [loading, setLoading] = useState(true);
    const [dialogOpen, setDialogOpen] = useState(false);
    const [editing, setEditing] = useState<Address | null>(null);

    const fetchAddresses = useCallback(async () => {
        try {
            const response = await axiosClient.get<ApiResponse<Address>>('/auth/addresses/');
            setAddresses(response.data.results);
        } catch (error) {
            console.error('Error fetching addresses:', error);
            toast.error('Could not load your addresses');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAddresses();
    }, [fetchAddresses]);

    const openDialog = (address?: Address) => {
        setEditing(address ?? null);
        setDialogOpen(true);
    };

    const deleteAddress = async (address: Address) => {
        if (!confirm(`Delete the address for ${address.full_name}?`)) return;
        try {
            await axiosClient.delete(`/auth/addresses/${address.id}/`);
            toast.success('Address deleted');
            await fetchAddresses();
        } catch (error) {
            console.error('Error deleting address:', error);
            toast.error('Could not delete this address');
        }
    };

    return (
        <Card>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
                <div className="space-y-1.5">
                    <CardTitle>Addresses</CardTitle>
                    <CardDescription>Saved shipping and billing addresses for checkout.</CardDescription>
                </div>
                <Button size="sm" onClick={() => openDialog()}>
                    <Plus className="h-4 w-4" />
                    Add address
                </Button>
            </CardHeader>
            <CardContent>
                {loading ? (
                    <p className="text-sm text-muted-foreground">Loading addresses...</p>
                ) : addresses.length === 0 ? (
                    <div className="py-6 text-center text-muted-foreground">
                        <MapPin className="mx-auto mb-2 h-8 w-8" />
                        You haven't saved any addresses yet.
                    </div>
                ) : (
                    <ul className="grid gap-4 sm:grid-cols-2">
                        {addresses.map((address) => (
                            <li key={address.id} className="rounded-lg border p-4">
                                <div className="mb-2 flex items-center gap-2">
                                    <Badge variant="outline" className="capitalize">
                                        {address.address_type}
                                    </Badge>
                                    {address.is_default && <Badge>Default</Badge>}
                                </div>
                                <AddressLines address={address} />
                                <div className="mt-3 flex gap-2">
                                    <Button variant="outline" size="sm" onClick={() => openDialog(address)}>
                                        <Pencil className="h-4 w-4" />
                                        Edit
                                    </Button>
                                    <Button variant="destructive" size="sm" onClick={() => deleteAddress(address)}>
                                        <Trash2 className="h-4 w-4" />
                                        Delete
                                    </Button>
                                </div>
                            </li>
                        ))}
                    </ul>
                )}
            </CardContent>

            <AddressFormDialog
                open={dialogOpen}
                onOpenChange={setDialogOpen}
                address={editing}
                defaultIsDefault={addresses.length === 0}
                onSaved={fetchAddresses}
            />
        </Card>
    );
}

export function AddressLines({ address }: { address: Address }) {
    return (
        <address className="text-sm not-italic">
            <span className="font-medium">{address.full_name}</span>
            <br />
            {address.street_address}
            <br />
            {address.postal_code} {address.city}
            {address.state && `, ${address.state}`}
            <br />
            {address.country}
            <br />
            <span className="text-muted-foreground">{address.phone}</span>
        </address>
    );
}
