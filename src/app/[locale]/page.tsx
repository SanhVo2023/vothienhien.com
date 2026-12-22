import { setRequestLocale } from 'next-intl/server';
import { getTranslations } from 'next-intl/server';
import HeroSection from '@/components/home/HeroSection';
import StatsSection from '@/components/home/StatsSection';
import PracticeAreasPreview from '@/components/home/PracticeAreasPreview';
import PublicationsPreview from '@/components/home/PublicationsPreview';
import TestimonialSection from '@/components/home/TestimonialSection';
import CTASection from '@/components/home/CTASection';
import JsonLd from '@/components/JsonLd';
import { SHORT_NAME_VN, SHORT_NAME_EN, parentBrandUrl } from '@/lib/address';
import { fetchPublishedCards, type PublicationCard } from '@/lib/publication-cards';
import { canonicalPublicationSlug } from '@/lib/publication-slugs';

type Props = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'meta' });
  return {
    // `absolute` so the root template's brand suffix isn't appended on top of the
    // brand already in defaultTitle (avoids redundant double-branding + keeps the
    // EN home title free of Vietnamese diacritics).
    title: { absolute: t('defaultTitle') },
    description: t('defaultDescription'),
    alternates: {
      // Per-locale canonical (the EN homepage previously canonicalized to the
      // VI root, collapsing it out of the index — QA-VTH-055/117).
      canonical: `https://vothienhien.com/${locale}`,
      languages: {
        vi: 'https://vothienhien.com/vi',
        en: 'https://vothienhien.com/en',
        'x-default': 'https://vothienhien.com/vi',
      },
    },
    openGraph: {
      title: t('defaultTitle'),
      description: t('defaultDescription'),
      url: `https://vothienhien.com/${locale}`,
      siteName: 'Vo Thien Hien - Attorney at Law',
      locale: locale === 'vi' ? 'vi_VN' : 'en_US',
      type: 'website',
      images: [
        {
          url: '/images/legacy/og-default-a229973b.webp',
          width: 1200,
          height: 630,
          alt: 'Võ Thiện Hiển — Jurion & Partners',
        },
      ],
    },
  };
}

export default async function HomePage({ params }: Props) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isVi = locale === 'vi';

  // Published articles decide which teaser cards may show (drafts must never
  // be linked). If the CMS cannot be read, the teaser section is left out.
  let published: PublicationCard[] = [];
  try {
    published = await fetchPublishedCards(isVi ? 'vi' : 'en');
  } catch (error) {
    console.error('[home] publications teaser unavailable:', error);
  }

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'Vo Thien Hien - Managing Partner',
      alternateName: 'Luật sư Võ Thiện Hiển',
      url: 'https://vothienhien.com',
      inLanguage: ['vi', 'en'],
      publisher: {
        '@type': 'Person',
        name: 'Vo Thien Hien',
        alternateName: 'Võ Thiện Hiển',
        jobTitle: 'Managing Partner',
        worksFor: {
          '@type': 'LegalService',
          name: isVi ? SHORT_NAME_VN : SHORT_NAME_EN,
          url: parentBrandUrl(locale),
        },
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: locale === 'vi' ? 'Trang chủ' : 'Home',
          item: 'https://vothienhien.com',
        },
      ],
    },
  ];

  return (
    <>
      <JsonLd data={jsonLd} />
      <HeroSection />
      <StatsSection />
      <PracticeAreasPreview />
      <PublicationsPreview
        publishedDates={Object.fromEntries(published.map((a) => [canonicalPublicationSlug(a.slug), a.date]))}
        latest={published.slice(0, 6)}
      />
      <TestimonialSection />
      <CTASection />
    </>
  );
}
