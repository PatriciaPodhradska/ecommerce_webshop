import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
    images: {
        remotePatterns: [
            { protocol: 'http', hostname: 'localhost', port: '8000', pathname: '/media/**' },
            { protocol: 'http', hostname: '127.0.0.1', port: '8000', pathname: '/media/**' },
        ],
        // Product images are served by Django on localhost; Next 16 blocks local IPs by default.
        dangerouslyAllowLocalIP: process.env.NODE_ENV === 'development',
    },
};

export default nextConfig;
