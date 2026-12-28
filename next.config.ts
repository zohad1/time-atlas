import type { NextConfig } from 'next';

const YEAR_IN_SECONDS = 31_536_000;

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  devIndicators: false,
  // The API reads these files at runtime, so they must be bundled with the server functions.
  outputFileTracingIncludes: { '/api/v1/**': ['./data/**', './public/data/**'] },
  async headers() {
    return [
      {
        // Data paths carry a version (/data/v1/…), so browsers may keep them forever.
        source: '/:folder(data|relief)/:path*',
        headers: [{ key: 'Cache-Control', value: `public, max-age=${YEAR_IN_SECONDS}, immutable` }],
      },
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ],
      },
    ];
  },
};

export default config;
