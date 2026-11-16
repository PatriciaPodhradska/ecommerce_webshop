import Link from 'next/link';
import { PackageX } from 'lucide-react';
import { buttonVariants } from '@/components/ui/button';

export default function ProductNotFound() {
    return (
        <div className="container mx-auto flex flex-col items-center px-4 py-24 text-center">
            <PackageX className="mb-4 h-12 w-12 text-muted-foreground" />
            <h1 className="mb-2 text-2xl font-bold">Product not found</h1>
            <p className="mb-6 text-muted-foreground">
                This product doesn&apos;t exist or is no longer available.
            </p>
            <Link href="/products" className={buttonVariants()}>
                Back to all products
            </Link>
        </div>
    );
}
