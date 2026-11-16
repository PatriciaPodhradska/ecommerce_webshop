'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Headset, LayoutDashboard, Loader2, LogOut, Package, UserCog } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { cn } from '@/lib/utils';

const NAV_ITEMS = [
    { href: '/account', label: 'Overview', icon: LayoutDashboard },
    { href: '/account/orders', label: 'Order History', icon: Package },
    { href: '/account/profile', label: 'Account & Profile', icon: UserCog },
    { href: '/account/support', label: 'Customer Support', icon: Headset },
];

export default function AccountDashboardLayout({ children }: { children: React.ReactNode }) {
    const { user, loading, isAuthenticated, logout } = useAuth();
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.replace('/account/login');
        }
    }, [loading, isAuthenticated, router]);

    if (loading || !isAuthenticated) {
        return (
            <div className="flex min-h-[60vh] items-center justify-center text-muted-foreground">
                <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                Loading your account...
            </div>
        );
    }

    return (
        <div className="container mx-auto px-4 py-8">
            <div className="mb-8">
                <h1 className="text-3xl font-bold">My Account</h1>
                <p className="text-muted-foreground">
                    Signed in as {user?.email}
                </p>
            </div>

            <div className="flex flex-col gap-8 md:flex-row">
                <aside className="md:w-60 md:shrink-0">
                    <nav className="flex gap-1 overflow-x-auto md:flex-col" aria-label="Account">
                        {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
                            const active = pathname === href;
                            return (
                                <Link
                                    key={href}
                                    href={href}
                                    aria-current={active ? 'page' : undefined}
                                    className={cn(
                                        'flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium transition-colors',
                                        active
                                            ? 'bg-primary text-primary-foreground'
                                            : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                                    )}
                                >
                                    <Icon className="h-4 w-4" />
                                    {label}
                                </Link>
                            );
                        })}
                        <button
                            type="button"
                            onClick={logout}
                            className="flex items-center gap-2 whitespace-nowrap rounded-md px-3 py-2 text-sm font-medium text-red-600 transition-colors hover:bg-red-50 md:mt-4"
                        >
                            <LogOut className="h-4 w-4" />
                            Logout
                        </button>
                    </nav>
                </aside>

                <section className="min-w-0 flex-1">{children}</section>
            </div>
        </div>
    );
}
