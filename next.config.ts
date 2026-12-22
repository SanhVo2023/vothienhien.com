import type { NextConfig } from 'next';
import { withPayload } from '@payloadcms/next/withPayload';
import createNextIntlPlugin from 'next-intl/plugin';
import { initOpenNextCloudflareForDev } from '@opennextjs/cloudflare';

initOpenNextCloudflareForDev({ remoteBindings: false });
const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000');

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

// Security headers applied site-wide. CSP is intentionally omitted — the
// embedded Payload admin and Next inline runtime would need a carefully tuned
// policy; these headers harden the public site without that risk.
const SECURITY_HEADERS = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'X-DNS-Prefetch-Control', value: 'on' },
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), browsing-topics=()' },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  serverExternalPackages: ['jose'],
  experimental: {
    cpus: 1,
    staticGenerationMinPagesPerWorker: 1000,
    staticGenerationMaxConcurrency: 1,
    staticGenerationRetryCount: 3,
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [
      {
        protocol: siteOrigin.protocol === 'http:' ? 'http' : 'https',
        hostname: siteOrigin.hostname,
        port: siteOrigin.port,
        pathname: '/api/media/file/**',
      },
      {
        protocol: 'https',
        hostname: 'pub-ebe397ad6fc946888f5c9aacc3cc48bb.r2.dev',
        // Covers both the curated /vothienhien.com/** assets and Payload Media
        // uploads stored at the R2 bucket root.
        pathname: '/**',
      },
    ],
  },
  async redirects() {
    // The homepage CTA shipped an unlocalized /lien-he for a while (QA-VTH-001):
    // 301 the bare paths to the VI locale so any indexed/bookmarked copies land
    // on the real contact page instead of a 404.
    return [
      { source: '/lien-he', destination: '/vi/lien-he', permanent: true },
      { source: '/contact', destination: '/en/contact', permanent: true },
    ];
  },
  async rewrites() {
    // Serve the internal staff guide at /admin/help while the actual page lives
    // OUTSIDE the Payload route group, authenticating the existing CMS session.
    // beforeFiles runs before filesystem routes, so this wins over Payload's
    // /admin/[[...segments]] catch-all.
    return {
      beforeFiles: [{ source: '/admin/help', destination: '/staff-help' }],
    };
  },
  async headers() {
    return [
      { source: '/:path*', headers: SECURITY_HEADERS },
      // Fingerprint-free static assets in /public — safe to cache hard.
      {
        source: '/images/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/asset/:path*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/:file(favicon.ico|icon.png|apple-touch-icon.png|icon-192.png|icon-512.png|site.webmanifest)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=604800' }],
      },
    ];
  },
};

export default withNextIntl(withPayload(nextConfig, { devBundleServerPackages: false }));
