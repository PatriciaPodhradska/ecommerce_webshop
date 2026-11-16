'use client';

import { useState } from 'react';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import { useAuth } from '@/contexts/AuthContext';
import axiosClient from '@/lib/axios';
import type { User } from '@/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type FieldErrors = Partial<Record<string, string[]>>;

export function ProfileForm() {
    const { user, updateUser } = useAuth();
    const [form, setForm] = useState({
        username: user?.username ?? '',
        first_name: user?.first_name ?? '',
        last_name: user?.last_name ?? '',
        phone: user?.phone ?? '',
    });
    const [errors, setErrors] = useState<FieldErrors>({});
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            const response = await axiosClient.patch<User>('/auth/profile/', form);
            updateUser(response.data);
            toast.success('Profile updated');
        } catch (error) {
            setErrors(isAxiosError<FieldErrors>(error) ? (error.response?.data ?? {}) : {});
            toast.error('Could not update your profile');
        } finally {
            setSaving(false);
        }
    };

    const field = (name: keyof typeof form, label: string, type = 'text') => (
        <div className="space-y-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Input
                id={name}
                type={type}
                value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                aria-invalid={Boolean(errors[name])}
            />
            {errors[name] && <p className="text-sm text-red-600">{errors[name]?.[0]}</p>}
        </div>
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Personal details</CardTitle>
                <CardDescription>This information is used for your orders and deliveries.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" value={user?.email ?? ''} disabled />
                        <p className="text-xs text-muted-foreground">
                            Your email is your login and can't be changed here.
                        </p>
                    </div>
                    {field('username', 'Username')}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {field('first_name', 'First name')}
                        {field('last_name', 'Last name')}
                    </div>
                    {field('phone', 'Phone', 'tel')}
                    <div className="flex justify-end">
                        <Button type="submit" disabled={saving}>
                            {saving ? 'Saving...' : 'Save changes'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
