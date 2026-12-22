import '../globals.css';
import type { Metadata, Viewport } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, setRequestLocale } from 'next-intl/server';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { routing } from '@/i18n/routing';
import { beVietnamPro, inter, playfairDisplay, cormorantGaramond } from '@/lib/fonts';
import Header from '@/components/layout/Header';
import Footer, { type FooterData } from '@/components/layout/Footer';
import BrowserCompat from '@/components/BrowserCompat';
import { getPayload } from '@/lib/payload';

type Props = {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
};

// Editable footer content from the CMS `footer` global, read through the Worker D1
// binding. A CMS failure falls back to null (the component has defaults for every field).
async function fetchFooter(locale: string): Promise<FooterData> {
  try {
    const payload = await getPayload();
    return await payload.findGlobal({ slug: 'footer', locale: locale === 'en' ? 'en' : 'vi',
      depth: 0, overrideAccess: false });
  } catch {
    return null;
  }
}

const GTM_ID = 'GTM-KVNHXDKV';
const GTM_INLINE = `window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`;

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

// Locale-aware title template so English pages never carry Vietnamese diacritics
// in the brand suffix ("Vo Thien Hien", not "Võ Thiện Hiển"). Overrides the
// root layout's template for every page under /[locale].
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isEn = locale === 'en';
  const brand = isEn ? 'Vo Thien Hien — Jurion & Partners' : 'Võ Thiện Hiển — Jurion & Partners';
  return {
    ...(process.env.APOLO_ENVIRONMENT !== 'production' ? { robots: { index: false, follow: false } } : {}),
    title: {
      template: `%s | ${brand}`,
      default: isEn
        ? 'Vo Thien Hien — Managing Partner, Jurion & Partners'
        : 'Luật sư Võ Thiện Hiển — Luật sư Điều hành, Jurion & Partners',
    },
  };
}

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export default async function LocaleLayout({ children, params }: Props) {
  // The footer comes from the runtime CMS, not the build database.
  await connection();
  const { locale } = await params;
  if (!routing.locales.includes(locale as 'vi' | 'en')) {
    notFound();
  }
  setRequestLocale(locale);
  const messages = await getMessages();
  const footerData = await fetchFooter(locale);

  return (
    <html lang={locale} suppressHydrationWarning>
      <head>
        <BrowserCompat locale={locale} />
        {/* Google Tag Manager (owner's container). Production only. */}
        {process.env.APOLO_ENVIRONMENT === 'production' ? (
          <>
            <script async src={`https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`} />
            <script dangerouslySetInnerHTML={{ __html: GTM_INLINE }} />
          </>
        ) : null}
      </head>
      <body
        className={`${beVietnamPro.variable} ${inter.variable} ${playfairDisplay.variable} ${cormorantGaramond.variable} antialiased`}
      >
        <NextIntlClientProvider messages={messages}>
          <Header locale={locale} />
          <main className="min-h-screen">{children}</main>
          <Footer locale={locale} data={footerData} />
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
