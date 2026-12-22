import type { Metadata, Viewport } from 'next';

// Absolute base for every canonical / OG / hreflang URL the app emits. Without
// this, Next leaves relative `alternates.canonical: '/vi/...'` unresolved and
// warns at build. In production NEXT_PUBLIC_SITE_URL is the live domain; locally
// it is localhost (fine for dev).
const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://vothienhien.com';
const OG_IMAGE =
  '/images/legacy/og-default-a229973b.webp';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: 'Luật sư Võ Thiện Hiển | Vo Thien Hien — Managing Partner, Jurion & Partners',
    template: '%s | Võ Thiện Hiển — Jurion & Partners',
  },
  description:
    'Luật sư Võ Thiện Hiển (Vo Thien Hien), Luật sư Điều hành Công ty Luật Jurion & Partners, hành nghề tranh tụng, tư vấn pháp lý doanh nghiệp và giải quyết tranh chấp tại Thành phố Hồ Chí Minh.',
  applicationName: 'Võ Thiện Hiển — Jurion & Partners',
  authors: [{ name: 'Vo Thien Hien' }],
  creator: 'Jurion & Partners',
  publisher: 'Jurion & Partners',
  keywords: [
    'Võ Thiện Hiển', 'Vo Thien Hien', 'luật sư Jurion & Partners',
    'luật sư tranh tụng', 'trọng tài thương mại', 'giải quyết tranh chấp',
    'attorney Vietnam', 'litigation lawyer Vietnam', 'arbitration', 'Jurion & Partners',
  ],
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-32.png', type: 'image/png', sizes: '32x32' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },
  manifest: '/site.webmanifest',
  robots: {
    index: process.env.APOLO_ENVIRONMENT === 'production',
    follow: process.env.APOLO_ENVIRONMENT === 'production',
    googleBot: {
      index: process.env.APOLO_ENVIRONMENT === 'production',
      follow: process.env.APOLO_ENVIRONMENT === 'production',
      'max-image-preview': 'large',
      'max-snippet': -1,
      'max-video-preview': -1,
    },
  },
  openGraph: {
    type: 'website',
    siteName: 'Võ Thiện Hiển — Jurion & Partners',
    locale: 'vi_VN',
    alternateLocale: ['en_US'],
    url: '/',
    title: 'Luật sư Võ Thiện Hiển | Vo Thien Hien — Managing Partner, Jurion & Partners',
    description:
      'Hơn 20 năm kinh nghiệm trong tố tụng, trọng tài và giải quyết tranh chấp tại Việt Nam.',
    images: [{ url: OG_IMAGE, width: 1200, height: 630, alt: 'Võ Thiện Hiển — Jurion & Partners' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Luật sư Võ Thiện Hiển — Managing Partner, Jurion & Partners',
    description:
      'Hơn 20 năm kinh nghiệm trong tố tụng, trọng tài và giải quyết tranh chấp tại Việt Nam.',
    images: [OG_IMAGE],
  },
};

export const viewport: Viewport = {
  themeColor: '#0A0A0A',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // No <html>/<body> here — each route group provides its own.
  // (payload) group: PayloadCMS RootLayout renders <html>
  // [locale] group: our layout renders <html> with fonts
  return children;
}
