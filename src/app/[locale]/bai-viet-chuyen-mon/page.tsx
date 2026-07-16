import { Metadata } from 'next';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import Image from 'next/image';
import JsonLd from '@/components/JsonLd';
import SectionHeading from '@/components/ui/SectionHeading';
import GoldDivider from '@/components/ui/GoldDivider';
import { Link } from '@/i18n/navigation';
import { IMAGES } from '@/lib/images';

type Props = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ cat?: string; page?: string }>;
};

// Maps URL `?cat=...` slugs to the matching display label per locale. Keeping
// the URL slugs locale-agnostic so a `?cat=analysis` link works regardless of
// which locale the visitor lands in.
const CATEGORY_FILTERS: { slug: string; vi: string; en: string }[] = [
  { slug: 'analysis', vi: 'Phân tích', en: 'Analysis' },
  { slug: 'guide', vi: 'Hướng dẫn', en: 'Guide' },
  { slug: 'commentary', vi: 'Bình luận', en: 'Commentary' },
  { slug: 'case-study', vi: 'Nghiên cứu vụ việc', en: 'Case Study' },
];

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  const isVi = locale === 'vi';

  return {
    // No brand suffix here — the locale layout's title template appends it
    // (the old suffix produced a doubled name in every <title>).
    title: isVi ? 'Bài Viết Chuyên Môn' : 'Legal Insights',
    description: isVi
      ? 'Các bài viết phân tích pháp luật, hướng dẫn pháp lý và bình luận chuyên môn của Luật sư Võ Thiện Hiển.'
      : 'Legal analysis articles, legal guides, and professional commentary by Attorney Vo Thien Hien.',
    alternates: {
      canonical: isVi ? '/vi/bai-viet-chuyen-mon' : '/en/legal-insights',
      languages: {
        vi: '/vi/bai-viet-chuyen-mon',
        en: '/en/legal-insights',
      },
    },
    openGraph: {
      images: [{ url: IMAGES.bgLibrary.cdn, width: 1920, height: 1080 }],
    },
  };
}

// Fallback rotation used only when a slug-specific image isn't found in IMAGES.
// All six entries are DISTINCT so no two cards inside one visible grid row of
// six share a thumbnail (QA-VTH-059/066: land-dispute appeared twice per grid).
const articleThumbnails = [
  { src: IMAGES.articleLandDispute.cdn, alt: IMAGES.articleLandDispute.alt },
  { src: IMAGES.articleCorporateLaw.cdn, alt: IMAGES.articleCorporateLaw.alt },
  { src: IMAGES.articleLaborRights.cdn, alt: IMAGES.articleLaborRights.alt },
  { src: IMAGES.articleForeignInvestment.cdn, alt: IMAGES.articleForeignInvestment.alt },
  { src: IMAGES.articleDivorceInternational.cdn, alt: IMAGES.articleDivorceInternational.alt },
  { src: IMAGES.articleCriminalDefense.cdn, alt: IMAGES.articleCriminalDefense.alt },
];

// Per-slug image lookup — `IMAGES['article' + PascalCase(slug)]`, populated by
// tools/image-generator-ui /batch for the 58 SEO articles. Falls back to the
// index-cycling thumbnails for older sample articles whose images live under
// shorter keys (articleCorporateLaw, articleLandDispute, …).
function articleThumbForSlug(slug: string, index: number) {
  const key = ('article-' + slug)
    .split('-')
    .map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join('') as keyof typeof IMAGES;
  const direct = IMAGES[key];
  if (direct) return { src: direct.cdn, alt: direct.alt };
  return articleThumbnails[index % articleThumbnails.length];
}


const publications = {
  vi: [
    {
      slug: 'phan-tich-luat-dat-dai-2024',
      title: 'Phân tích những điểm mới của Luật Đất đai 2024',
      category: 'Phân tích',
      date: '15/03/2024',
      excerpt: 'Luật Đất đai 2024 có nhiều thay đổi quan trọng ảnh hưởng trực tiếp đến quyền sử dụng đất của người dân và doanh nghiệp. Bài viết phân tích các điểm mới nổi bật và tác động thực tiễn.',
      readTime: '8 phút đọc',
    },
    {
      slug: 'huong-dan-thanh-lap-doanh-nghiep',
      title: 'Hướng dẫn thủ tục thành lập doanh nghiệp tại Việt Nam 2024',
      category: 'Hướng dẫn',
      date: '28/02/2024',
      excerpt: 'Hướng dẫn chi tiết các bước thành lập doanh nghiệp tại Việt Nam, bao gồm lựa chọn loại hình, hồ sơ cần thiết và các lưu ý pháp lý quan trọng.',
      readTime: '10 phút đọc',
    },
    {
      slug: 'quyen-loi-nguoi-lao-dong-nghi-viec',
      title: 'Quyền lợi của người lao động khi bị đơn phương chấm dứt hợp đồng',
      category: 'Phân tích',
      date: '10/01/2024',
      excerpt: 'Phân tích quyền lợi mà người lao động được hưởng khi bị người sử dụng lao động đơn phương chấm dứt hợp đồng lao động trái pháp luật.',
      readTime: '7 phút đọc',
    },
    {
      slug: 'binh-luan-an-le-tranh-chap-dat',
      title: 'Bình luận án lệ về tranh chấp quyền sử dụng đất',
      category: 'Bình luận',
      date: '20/12/2023',
      excerpt: 'Bình luận chuyên sâu về án lệ mới được công bố liên quan đến tranh chấp quyền sử dụng đất giữa các hộ gia đình tại khu vực nông thôn.',
      readTime: '9 phút đọc',
    },
    {
      slug: 'huong-dan-ly-hon-thuan-tinh',
      title: 'Hướng dẫn thủ tục ly hôn thuận tình tại Việt Nam',
      category: 'Hướng dẫn',
      date: '05/11/2023',
      excerpt: 'Hướng dẫn đầy đủ về thủ tục ly hôn thuận tình, từ chuẩn bị hồ sơ, nộp đơn, hòa giải đến phiên tòa xét xử.',
      readTime: '6 phút đọc',
    },
    {
      slug: 'binh-luan-sua-doi-luat-doanh-nghiep',
      title: 'Bình luận về dự thảo sửa đổi Luật Doanh nghiệp',
      category: 'Bình luận',
      date: '18/10/2023',
      excerpt: 'Nhận xét và góp ý chuyên môn về các nội dung sửa đổi trong dự thảo Luật Doanh nghiệp (sửa đổi), tập trung vào các quy định về quản trị công ty.',
      readTime: '8 phút đọc',
    },
  ],
  en: [
    {
      slug: 'analysis-land-law-2024',
      title: 'Analysis of Key Changes in Vietnam Land Law 2024',
      category: 'Analysis',
      date: '03/15/2024',
      excerpt: 'The 2024 Land Law introduces significant changes directly affecting land use rights of citizens and businesses. This article analyzes notable amendments and their practical impact.',
      readTime: '8 min read',
    },
    {
      slug: 'guide-business-formation-vietnam',
      title: 'Guide to Business Formation in Vietnam 2024',
      category: 'Guide',
      date: '02/28/2024',
      excerpt: 'Detailed guide on steps for business formation in Vietnam, including entity type selection, required documents, and important legal considerations.',
      readTime: '10 min read',
    },
    {
      slug: 'employee-rights-termination',
      title: 'Employee Rights Upon Unlawful Contract Termination',
      category: 'Analysis',
      date: '01/10/2024',
      excerpt: 'Analysis of employee entitlements when employers unlawfully unilaterally terminate employment contracts under Vietnamese labor law.',
      readTime: '7 min read',
    },
    {
      slug: 'commentary-land-dispute-precedent',
      title: 'Commentary on Land Use Rights Dispute Precedent',
      category: 'Commentary',
      date: '12/20/2023',
      excerpt: 'In-depth commentary on a newly published precedent regarding land use rights disputes between households in rural areas.',
      readTime: '9 min read',
    },
    {
      slug: 'guide-consensual-divorce-vietnam',
      title: 'Guide to Consensual Divorce Procedures in Vietnam',
      category: 'Guide',
      date: '11/05/2023',
      excerpt: 'Comprehensive guide on consensual divorce procedures, from document preparation, filing, mediation to court hearing.',
      readTime: '6 min read',
    },
    {
      slug: 'commentary-enterprise-law-amendments',
      title: 'Commentary on Draft Enterprise Law Amendments',
      category: 'Commentary',
      date: '10/18/2023',
      excerpt: 'Professional observations and recommendations on amendment content in the Draft Enterprise Law (amended), focusing on corporate governance provisions.',
      readTime: '8 min read',
    },
  ],
};

// Map Payload `category` enum to the display label for each locale.
const CATEGORY_LABELS: Record<string, { vi: string; en: string }> = {
  analysis: { vi: 'Phân tích', en: 'Analysis' },
  guide: { vi: 'Hướng dẫn', en: 'Guide' },
  commentary: { vi: 'Bình luận', en: 'Commentary' },
  'case-study': { vi: 'Nghiên cứu vụ việc', en: 'Case Study' },
};

type ListArticle = {
  slug: string;
  title: string;
  category: string;
  date: string;
  excerpt: string;
  readTime: string;
  /** CMS featuredImage URL, when set — takes precedence over the images.ts map. */
  image?: string;
};

function formatDate(iso: string | undefined, locale: 'vi' | 'en'): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return locale === 'vi'
    ? `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`
    : d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
}

function estimateReadTime(excerpt: string | undefined, locale: 'vi' | 'en'): string {
  // Lightweight estimate from excerpt length — actual word count would need
  // a Lexical walker; this is close enough for the listing card chip.
  const words = (excerpt ?? '').trim().split(/\s+/).filter(Boolean).length || 200;
  const minutes = Math.max(5, Math.round((words * 12) / 200));
  return locale === 'vi' ? `${minutes} phút đọc` : `${minutes} min read`;
}

async function fetchCmsPublications(locale: 'vi' | 'en'): Promise<ListArticle[]> {
  // Source of truth for the 58 imported SEO articles. Hardcoded `publications`
  // above holds the 6 hand-tuned sample articles whose full body lives inline
  // in [slug]/page.tsx — they're kept and merged ahead of CMS results.
  //
  // EN requests disable Payload's locale fallback so Vietnamese-only articles
  // are EXCLUDED from the English listing instead of appearing untranslated
  // under English chrome (QA-VTH-016/030/038).
  const candidates = [process.env.NEXT_PUBLIC_SITE_URL, 'http://localhost:3000', 'http://localhost:3001'].filter(Boolean) as string[];
  const fallbackParam = locale === 'en' ? '&fallback-locale=none' : '';
  for (const base of candidates) {
    try {
      // depth=1 so the related `featuredImage` upload is populated (with its url).
      const res = await fetch(
        `${base}/api/publications?limit=100&depth=1&locale=${locale}${fallbackParam}&sort=-publishedDate`,
        { next: { revalidate: 3600 }, signal: AbortSignal.timeout(6000) },
      );
      if (!res.ok) continue;
      const data = await res.json();
      return (data?.docs ?? [])
        .filter((d: { title?: string }) => Boolean(d.title?.trim()))
        .map((d: { slug: string; title: string; excerpt?: string; category?: string; publishedDate?: string; featuredImage?: { url?: string } }) => ({
          slug: d.slug,
          title: d.title.trim(),
          category: CATEGORY_LABELS[d.category ?? 'analysis']?.[locale] ?? d.category ?? '',
          date: formatDate(d.publishedDate, locale),
          excerpt: (d.excerpt ?? '').trim(),
          readTime: estimateReadTime(d.excerpt, locale),
          image: d.featuredImage?.url,
        }));
    } catch {
      // try next base URL
    }
  }
  // Every base failed (typically pooler exhaustion, QA-VTH-003/004): fail the
  // request with a 500 instead of silently rendering an article-less listing —
  // a 500 is never indexed, a wrongly-empty page can be.
  throw new Error('publications listing: CMS unreachable on all base URLs');
}

export default async function PublicationsPage({ params, searchParams }: Props) {
  const { locale } = await params;
  const { cat: activeCategorySlug, page } = await searchParams;
  const currentPage = Math.max(1, parseInt(typeof page === 'string' ? page : '1', 10) || 1);
  setRequestLocale(locale);

  const t = await getTranslations();
  const isVi = locale === 'vi';
  const localeKey: 'vi' | 'en' = isVi ? 'vi' : 'en';
  const featured = publications[localeKey];
  const cmsArticles = await fetchCmsPublications(localeKey);
  const seen = new Set(featured.map((a) => a.slug));
  const allArticles: ListArticle[] = [
    ...featured,
    ...cmsArticles.filter((a) => !seen.has(a.slug)),
  ];

  // Server-side category filter via ?cat=<slug>. Active filter compares the
  // article's display category label to the slug's localized label.
  const activeFilter = activeCategorySlug
    ? CATEGORY_FILTERS.find((f) => f.slug === activeCategorySlug)
    : null;
  const articleList = activeFilter
    ? allArticles.filter((a) => a.category === activeFilter[localeKey])
    : allArticles;

  // Client review (24/05/2026): the old pager was a static placeholder. Real
  // pagination — slice the filtered list and emit numbered links that preserve
  // the active ?cat filter. Page 1 keeps a clean URL (no ?page).
  const PAGE_SIZE = 12;
  const totalPages = Math.max(1, Math.ceil(articleList.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const pageArticles = articleList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: isVi ? 'Trang chủ' : 'Home', item: `https://vothienhien.com/${locale}` },
      { '@type': 'ListItem', position: 2, name: isVi ? 'Bài viết chuyên môn' : 'Legal Insights', item: `https://vothienhien.com/${locale}/${isVi ? 'bai-viet-chuyen-mon' : 'legal-insights'}` },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />

      {/* Hero with Library Background */}
      <section className="relative bg-primary text-white py-28 md:py-40 overflow-hidden">
        <Image
          src={IMAGES.bgLibrary.cdn}
          alt={IMAGES.bgLibrary.alt}
          fill
          className="object-cover"
          priority
          sizes="100vw"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-primary/80 via-primary/70 to-primary/90" />
        <div className="relative max-w-4xl mx-auto px-6 text-center">
          <span className="text-sm uppercase tracking-[0.3em] text-accent font-medium">
            {isVi ? 'Kiến thức pháp lý' : 'Legal Knowledge'}
          </span>
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-bold mt-6 mb-4">
            {t('nav.publications')}
          </h1>
          <p className="text-xl text-white/80 max-w-2xl mx-auto">
            {isVi
              ? 'Các bài viết phân tích, hướng dẫn và bình luận pháp luật của Luật sư Võ Thiện Hiển.'
              : 'Legal analysis, guides, and professional commentary by Attorney Vo Thien Hien.'}
          </p>
          <div className="flex justify-center mt-6">
            <GoldDivider width="w-24 mx-auto" />
          </div>
        </div>
      </section>

      {/* Category Tabs — server-side filter via ?cat=<slug>. */}
      <section className="bg-background border-b border-border-gold/20">
        <div className="max-w-5xl mx-auto px-6">
          <div className="flex gap-8 overflow-x-auto py-4 no-scrollbar">
            <Link
              href="/bai-viet-chuyen-mon"
              className={`text-sm uppercase tracking-wider font-medium pb-2 border-b-2 whitespace-nowrap transition-colors ${
                !activeFilter
                  ? 'text-accent border-accent'
                  : 'text-text-secondary hover:text-accent border-transparent hover:border-accent/30'
              }`}
            >
              {isVi ? 'Tất cả' : 'All'}
            </Link>
            {CATEGORY_FILTERS.map((f) => {
              const isActive = activeFilter?.slug === f.slug;
              return (
                <Link
                  key={f.slug}
                  href={{ pathname: '/bai-viet-chuyen-mon', query: { cat: f.slug } }}
                  className={`text-sm uppercase tracking-wider font-medium pb-2 border-b-2 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'text-accent border-accent'
                      : 'text-text-secondary hover:text-accent border-transparent hover:border-accent/30'
                  }`}
                >
                  {f[localeKey]}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* Publications Grid */}
      <section className="py-20 md:py-28 bg-background">
        <div className="max-w-5xl mx-auto px-6">
          {articleList.length === 0 && (
            <div className="text-center py-16">
              <p className="text-text-secondary text-base">
                {isVi
                  ? 'Chưa có bài viết nào trong chuyên mục này.'
                  : 'No articles in this category yet.'}
              </p>
              <Link
                href="/bai-viet-chuyen-mon"
                className="inline-block mt-6 text-accent hover:text-accent-secondary text-sm uppercase tracking-wider"
              >
                {isVi ? '← Xem tất cả bài viết' : '← View all articles'}
              </Link>
            </div>
          )}
          <div className="grid gap-8 md:grid-cols-2">
            {pageArticles.map((article, index) => {
              // Prefer the CMS featuredImage (editor-managed); fall back to the
              // per-slug images.ts map for the hand-tuned sample articles.
              const thumb = article.image
                ? { src: article.image, alt: article.title }
                : articleThumbForSlug(article.slug, (safePage - 1) * PAGE_SIZE + index);
              return (
                <Link
                  key={article.slug}
                  href={{ pathname: '/bai-viet-chuyen-mon/[slug]', params: { slug: article.slug } }}
                  className="group block"
                >
                  <article className="bg-surface border border-border-gold/20 hover:border-accent/50 transition-all duration-500 overflow-hidden h-full">
                    {/* Thumbnail Image */}
                    <div className="relative w-full h-52 overflow-hidden">
                      <Image
                        src={thumb.src}
                        alt={thumb.alt}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-700"
                        sizes="(max-width: 768px) 100vw, 50vw"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-primary/40 to-transparent" />
                    </div>

                    <div className="p-8">
                      <div className="flex items-center gap-3 mb-3">
                        <span className="text-xs uppercase tracking-wider text-accent font-medium bg-accent/10 px-3 py-1">
                          {article.category}
                        </span>
                        <span className="text-xs text-text-secondary">{article.date}</span>
                        <span className="text-xs text-text-secondary/60 ml-auto">{article.readTime}</span>
                      </div>

                      <h3 className="text-lg font-heading font-semibold text-primary mb-3 group-hover:text-accent transition-colors duration-300 line-clamp-2">
                        {article.title}
                      </h3>

                      <p className="text-text-secondary text-sm leading-relaxed line-clamp-3">
                        {article.excerpt}
                      </p>

                      <span className="inline-flex items-center gap-2 text-accent text-sm font-medium mt-4 uppercase tracking-wider">
                        {t('common.readMore')}
                        <svg className="w-4 h-4 transform group-hover:translate-x-1 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                        </svg>
                      </span>
                    </div>
                  </article>
                </Link>
              );
            })}
          </div>

          {/* Pagination — numbered links, preserves active ?cat filter. */}
          {totalPages > 1 && (
            <nav
              className="mt-16 flex justify-center gap-2"
              aria-label={isVi ? 'Phân trang' : 'Pagination'}
            >
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => {
                const isCurrent = n === safePage;
                return (
                  <Link
                    key={n}
                    href={{
                      pathname: '/bai-viet-chuyen-mon',
                      query: {
                        ...(activeFilter ? { cat: activeFilter.slug } : {}),
                        ...(n > 1 ? { page: String(n) } : {}),
                      },
                    }}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={`w-10 h-10 flex items-center justify-center text-sm font-medium transition-colors ${
                      isCurrent
                        ? 'bg-accent text-primary'
                        : 'border border-border-gold/30 text-text-secondary hover:border-accent'
                    }`}
                  >
                    {n}
                  </Link>
                );
              })}
            </nav>
          )}
        </div>
      </section>
    </>
  );
}
