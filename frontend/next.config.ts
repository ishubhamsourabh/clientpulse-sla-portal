import type { NextConfig } from 'next';

function resolveInternalApiBaseUrl(): string {
  const raw = (
    process.env.INTERNAL_API_URL || 'https://clientpulse-api-9ru7.onrender.com/api'
  ).replace(/\/+$/, '');
  return raw.endsWith('/api') ? raw : `${raw}/api`;
}

const nextConfig: NextConfig = {
  output: 'standalone',
  reactStrictMode: true,
  async rewrites() {
    const internalApiBase = resolveInternalApiBaseUrl();
    return [
      {
        source: '/api/:path*',
        destination: `${internalApiBase}/:path*`
      }
    ];
  }
};

export default nextConfig;
