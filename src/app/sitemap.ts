import type { MetadataRoute } from 'next';
import { getPayload } from '@/lib/payload';
import { localizedPublicationSlug } from '@/lib/publication-slugs';

// Built per request from the CMS (Cloudflare D1), so it always lists exactly
// the published articles.
export const dynamic = 'force-dynamic';

// Paired VN ↔ EN slugs for practice areas. Order matters — pairing is by
// index. When a new practice area is added it must be appended to BOTH
// arrays at the same position; if there's no EN equivalent yet, push the
// VN slug into both arrays.
const PRACTICE_AREA_SLUGS = [
  { vi: 'tranh-chap-dan-su', en: 'civil-disputes' },
  { vi: 'tranh-chap-thuong-mai', en: 'commercial-disputes' },
  { vi: 'tranh-chap-dat-dai', en: 'land-disputes' },
  { vi: 'hon-nhan-gia-dinh', en: 'family-law' },
  { vi: 'luat-doanh-nghiep', en: 'corporate-law' },
  { vi: 'tranh-chap-lao-dong', en: 'labor-disputes' },
  { vi: 'luat-hinh-su', en: 'criminal-defense' },
  { vi: 'tranh-tung-tai-toa-an', en: 'court-litigation' },
  { vi: 'trong-tai-thuong-mai', en: 'commercial-arbitration' },
] as const;

// Top-level static routes, paired VN ↔ EN (matches src/i18n/routing.ts).
const STATIC_ROUTES = [
  { vi: '/vi', en: '/en', priority: 1.0 },
  { vi: '/vi/gioi-thieu-luat-su', en: '/en/lawyer-profile', priority: 0.9 },
  { vi: '/vi/linh-vuc-hanh-nghe', en: '/en/practice-areas', priority: 0.8 },
  { vi: '/vi/vu-viec-tieu-bieu', en: '/en/representative-experience', priority: 0.7 },
  { vi: '/vi/bai-viet-chuyen-mon', en: '/en/legal-insights', priority: 0.7 },
  { vi: '/vi/quan-diem-nghe-luat', en: '/en/professional-perspective', priority: 0.6 },
  { vi: '/vi/lien-he', en: '/en/contact', priority: 0.8 },
  { vi: '/vi/chinh-sach-bao-mat', en: '/en/privacy-policy', priority: 0.3 },
] as const;

async function fetchPublicationSlugs(): Promise<{ slug: string; hasEn: boolean }[]> {
  // Published articles only (overrideAccess:false applies the read rule, which
  // hides drafts). locale=all tells which articles have an English translation:
  // Vietnamese-only articles are not served under /en (they 301 to the VI URL),
  // so their /en/legal-insights URLs stay out of the sitemap.
  const payload = await getPayload();
  const result = await payload.find({
    collection: 'publications',
    locale: 'all',
    depth: 0,
    pagination: false,
    overrideAccess: false,
    select: { slug: true, title: true },
  });
  return result.docs
    .filter((d) => Boolean(d.slug))
    .map((d) => {
      const title = d.title as unknown as { en?: string } | undefined;
      return { slug: d.slug, hasEn: Boolean(title?.en?.trim()) };
    });
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://vothienhien.com';
  const now = new Date();
  const entries: MetadataRoute.Sitemap = [];

  // Static routes — emit one entry per locale with alternates pointing both ways.
  for (const route of STATIC_ROUTES) {
    const changeFrequency: 'weekly' | 'monthly' = route.priority >= 0.8 ? 'weekly' : 'monthly';
    const alternates = {
      languages: {
        vi: `${siteUrl}${route.vi}`,
        en: `${siteUrl}${route.en}`,
      },
    };
    entries.push({ url: `${siteUrl}${route.vi}`, lastModified: now, changeFrequency, priority: route.priority, alternates });
    entries.push({ url: `${siteUrl}${route.en}`, lastModified: now, changeFrequency, priority: route.priority, alternates });
  }

  // Practice area detail pages.
  for (const pair of PRACTICE_AREA_SLUGS) {
    const alternates = {
      languages: {
        vi: `${siteUrl}/vi/linh-vuc-hanh-nghe/${pair.vi}`,
        en: `${siteUrl}/en/practice-areas/${pair.en}`,
      },
    };
    entries.push({ url: `${siteUrl}/vi/linh-vuc-hanh-nghe/${pair.vi}`, lastModified: now, changeFrequency: 'monthly', priority: 0.8, alternates });
    entries.push({ url: `${siteUrl}/en/practice-areas/${pair.en}`, lastModified: now, changeFrequency: 'monthly', priority: 0.8, alternates });
  }

  // Publication articles — single slug shared between VN/EN routes. The EN URL
  // is only emitted when the article actually has an English translation.
  const pubSlugs = await fetchPublicationSlugs();
  for (const { slug, hasEn } of pubSlugs) {
    // The six sample articles have older English URLs; use the one the page
    // itself declares as canonical.
    const enSlug = localizedPublicationSlug(slug, 'en');
    const alternates = {
      languages: {
        vi: `${siteUrl}/vi/bai-viet-chuyen-mon/${slug}`,
        ...(hasEn ? { en: `${siteUrl}/en/legal-insights/${enSlug}` } : {}),
      },
    };
    entries.push({ url: `${siteUrl}/vi/bai-viet-chuyen-mon/${slug}`, lastModified: now, changeFrequency: 'monthly', priority: 0.6, alternates });
    if (hasEn) {
      entries.push({ url: `${siteUrl}/en/legal-insights/${enSlug}`, lastModified: now, changeFrequency: 'monthly', priority: 0.6, alternates });
    }
  }

  return entries;
}
