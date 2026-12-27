import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');
const apiProxyOrigin = process.env.API_PROXY_ORIGIN?.replace(/\/$/, '');

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  async rewrites() {
    return apiProxyOrigin
      ? [{ source: '/api/v1/:path*', destination: `${apiProxyOrigin}/api/v1/:path*` }]
      : [];
  },
};

export default withNextIntl(nextConfig);
