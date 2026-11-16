'use client';

import { useState } from 'react';
import { isAxiosError } from 'axios';
import { toast } from 'sonner';
import axiosClient from '@/lib/axios';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const EMPTY = { old_password: '', new_password: '', new_password2: '' };

type FieldErrors = Partial<Record<string, string[]>>;

export function ChangePasswordForm() {
    const [form, setForm] = useState(EMPTY);
    const [errors, setErrors] = useState<FieldErrors>({});
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setErrors({});
        try {
            await axiosClient.post('/auth/change-password/', form);
            toast.success('Password changed');
            setForm(EMPTY);
        } catch (error) {
            setErrors(isAxiosError<FieldErrors>(error) ? (error.response?.data ?? {}) : {});
            toast.error('Could not change your password');
        } finally {
            setSaving(false);
        }
    };

    const field = (name: keyof typeof EMPTY, label: string, autoComplete: string) => (
        <div className="space-y-1.5">
            <Label htmlFor={name}>{label}</Label>
            <Input
                id={name}
                type="password"
                required
                autoComplete={autoComplete}
                value={form[name]}
                onChange={(e) => setForm({ ...form, [name]: e.target.value })}
                aria-invalid={Boolean(errors[name])}
            />
            {errors[name]?.map((message) => (
                <p key={message} className="text-sm text-red-600">
                    {message}
                </p>
            ))}
        </div>
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Change password</CardTitle>
                <CardDescription>Use at least 8 characters, and avoid common passwords.</CardDescription>
            </CardHeader>
            <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                    {field('old_password', 'Current password', 'current-password')}
                    <div className="grid gap-4 sm:grid-cols-2">
                        {field('new_password', 'New password', 'new-password')}
                        {field('new_password2', 'Confirm new password', 'new-password')}
                    </div>
                    <div className="flex justify-end">
                        <Button type="submit" disabled={saving}>
                            {saving ? 'Saving...' : 'Change password'}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
}
