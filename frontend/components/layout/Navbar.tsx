'use client';

import Link from 'next/link';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { Button, buttonVariants } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { ShoppingCart, User, Package, LogOut, Menu } from 'lucide-react';
import { useState } from 'react';

const mobileLinkClass = cn(buttonVariants({ variant: 'ghost' }), 'w-full justify-start');

export function Navbar() {
    const { user, logout, isAuthenticated } = useAuth();
    const { cart, setDrawerOpen } = useCart();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    return (
        <nav className="sticky top-0 z-50 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
            <div className="container mx-auto px-4">
                <div className="flex h-16 items-center justify-between">
                    {/* Logo */}
                    <Link href="/" className="text-2xl font-bold text-primary">
                        E-Shop
                    </Link>
                    
                    {/* Desktop Navigation */}
                    <div className="hidden md:flex md:items-center md:space-x-4">
                        <Link href="/products" className={buttonVariants({ variant: 'ghost' })}>
                            Products
                        </Link>
                        
                        {/* Cart Button */}
                        <Button
                            variant="ghost"
                            size="icon"
                            className="relative"
                            onClick={() => setDrawerOpen(true)}
                            aria-label={`Open cart, ${cart.total_items} ${cart.total_items === 1 ? 'item' : 'items'}`}
                        >
                            <ShoppingCart className="h-5 w-5" />
                            {cart.total_items > 0 && (
                                <Badge className="absolute -top-1 -right-1 h-5 w-5 p-0 flex items-center justify-center">
                                    {cart.total_items}
                                </Badge>
                            )}
                        </Button>
                        
                        {/* User Menu - Desktop */}
                        {isAuthenticated ? (
                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    render={<Button variant="ghost" size="icon" className="rounded-full" />}
                                    aria-label="Account menu"
                                >
                                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-primary-foreground">
                                        {user?.username?.charAt(0).toUpperCase() || 'U'}
                                    </div>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent align="end">
                                    <DropdownMenuGroup>
                                        <DropdownMenuLabel>{user?.username}</DropdownMenuLabel>
                                    </DropdownMenuGroup>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem>
                                        <Link href="/account" className="flex w-full items-center">
                                            <User className="mr-2 h-4 w-4" />
                                            My Account
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuItem>
                                        <Link href="/account/orders" className="flex w-full items-center">
                                            <Package className="mr-2 h-4 w-4" />
                                            My Orders
                                        </Link>
                                    </DropdownMenuItem>
                                    <DropdownMenuSeparator />
                                    <DropdownMenuItem onClick={logout}>
                                        <LogOut className="mr-2 h-4 w-4" />
                                        Logout
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        ) : (
                            <Link href="/account/login" className={buttonVariants({ variant: 'ghost' })}>
                                Login
                            </Link>
                        )}
                    </div>
                    
                    {/* Mobile menu button */}
                    <div className="flex md:hidden">
                        <Button 
                            variant="ghost" 
                            size="icon"
                            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                        >
                            <Menu className="h-6 w-6" />
                        </Button>
                    </div>
                </div>
                
                {/* Mobile Navigation */}
                {mobileMenuOpen && (
                    <div className="md:hidden border-t py-4 space-y-2">
                        <Link href="/products" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            Products
                        </Link>
                        <Link href="/cart" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
                            Cart ({cart.total_items})
                        </Link>
                        {isAuthenticated ? (
                            <>
                                <Link href="/account" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
                                    My Account
                                </Link>
                                <Link href="/account/orders" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
                                    My Orders
                                </Link>
                                <Button 
                                    variant="ghost" 
                                    className="w-full justify-start text-red-600"
                                    onClick={() => {
                                        logout();
                                        setMobileMenuOpen(false);
                                    }}
                                >
                                    Logout
                                </Button>
                            </>
                        ) : (
                            <Link href="/account/login" className={mobileLinkClass} onClick={() => setMobileMenuOpen(false)}>
                                Login
                            </Link>
                        )}
                    </div>
                )}
            </div>
        </nav>
    );
}