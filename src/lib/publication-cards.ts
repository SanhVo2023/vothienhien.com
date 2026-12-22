import { getPayload } from '@/lib/payload'

/** One published article as the listing and home-page cards display it. */
export type PublicationCard = {
  slug: string
  title: string
  category: string
  date: string
  excerpt: string
  /** CMS featuredImage URL, when set. */
  image?: string
}

// Map Payload `category` enum to the display label for each locale.
const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  analysis: { vi: 'Phân tích', en: 'Analysis' },
  guide: { vi: 'Hướng dẫn', en: 'Guide' },
  commentary: { vi: 'Bình luận', en: 'Commentary' },
  'case-study': { vi: 'Nghiên cứu vụ việc', en: 'Case Study' },
}

function formatDate(iso: string | undefined, locale: 'vi' | 'en'): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return locale === 'vi'
    ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
    : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })
}

/**
 * Published articles, newest first, read straight from the CMS.
 * overrideAccess:false applies the collection's read rule, so visitors only
 * ever get published articles; drafts stay hidden.
 *
 * EN requests disable Payload's locale fallback so Vietnamese-only articles
 * are EXCLUDED from English pages instead of appearing untranslated under
 * English chrome (QA-VTH-016/030/038).
 */
export async function fetchPublishedCards(locale: 'vi' | 'en'): Promise<PublicationCard[]> {
  const payload = await getPayload()
  const result = await payload.find({
    collection: 'publications',
    locale,
    fallbackLocale: locale === 'en' ? false : undefined,
    depth: 1,
    pagination: false,
    sort: '-publishedDate',
    overrideAccess: false,
    // Card fields only: the article bodies are not needed here.
    select: { slug: true, title: true, category: true, publishedDate: true, excerpt: true, featuredImage: true },
  })
  return result.docs
    .filter((d) => Boolean(d.title?.trim()))
    .map((d) => {
      const media = d.featuredImage && typeof d.featuredImage === 'object' ? d.featuredImage : null
      return {
        slug: d.slug,
        title: (d.title ?? '').trim(),
        category: CATEGORY_LABELS[d.category ?? 'analysis']?.[locale] ?? d.category ?? '',
        date: formatDate(d.publishedDate ?? undefined, locale),
        excerpt: (d.excerpt ?? '').trim(),
        image: media?.url ?? undefined,
      }
    })
}
