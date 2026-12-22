'use client';

import { useLocale, useTranslations } from 'next-intl';
import { motion } from 'framer-motion';
import { Link } from '@/i18n/navigation';
import { IMAGES } from '@/lib/images';
import SiteImage from '@/components/SiteImage';
import SectionHeading from '@/components/ui/SectionHeading';
import { canonicalPublicationSlug } from '@/lib/publication-slugs';
import type { PublicationCard } from '@/lib/publication-cards';
import { articleThumbForSlug } from '@/lib/article-thumbs';

const cardVariants = {
  // Reduced travel + stagger so the entrance reads as a smooth fade rather
  // than a "jump-then-flash" on mobile, where fast scrolling outruns a
  // margin-based viewport trigger.
  hidden: { opacity: 0, y: 14 },
  visible: (i: number) => ({
    opacity: 1,
    y: 0,
    transition: {
      delay: i * 0.08,
      duration: 0.5,
      ease: [0.22, 1, 0.36, 1] as [number, number, number, number],
    },
  }),
};

const articleImages = [
  IMAGES.articleLandDispute,
  IMAGES.articleCorporateLaw,
  IMAGES.articleLaborRights,
];

// Teaser cards mirror the three newest hand-tuned sample articles in
// [slug]/page.tsx — title/category/date in messages MUST stay in sync with the
// slug's real record (QA-VTH-029: cards previously linked to unrelated slugs).
const TEASER_SLUGS = [
  { vi: 'phan-tich-luat-dat-dai-2024', en: 'analysis-land-law-2024' },
  { vi: 'huong-dan-thanh-lap-doanh-nghiep', en: 'guide-business-formation-vietnam' },
  { vi: 'quyen-loi-nguoi-lao-dong-nghi-viec', en: 'employee-rights-termination' },
] as const;

type TeaserCard = {
  category: string;
  title: string;
  excerpt: string;
  date: string;
  slug: string;
  /** CMS featuredImage URL; the July picture below is used when it is missing. */
  image?: string;
  fallback: { src: string; alt: string };
};

export default function PublicationsPreview({
  publishedDates,
  latest,
}: {
  /** Display date of every article the CMS has published in this locale, by canonical slug. */
  publishedDates: Record<string, string>;
  /** Newest published articles, used to fill slots left by unpublished samples. */
  latest: PublicationCard[];
}) {
  const t = useTranslations('publications');
  const ts = useTranslations('sections');
  const tc = useTranslations('common');
  const locale = useLocale() === 'en' ? 'en' : 'vi';

  const samples: TeaserCard[] = [
    { category: t('category1'), title: t('title1'), excerpt: t('excerpt1'), date: t('date1'), slug: TEASER_SLUGS[0][locale], fallback: { src: articleImages[0].cdn, alt: articleImages[0].alt } },
    { category: t('category2'), title: t('title2'), excerpt: t('excerpt2'), date: t('date2'), slug: TEASER_SLUGS[1][locale], fallback: { src: articleImages[1].cdn, alt: articleImages[1].alt } },
    { category: t('category3'), title: t('title3'), excerpt: t('excerpt3'), date: t('date3'), slug: TEASER_SLUGS[2][locale], fallback: { src: articleImages[2].cdn, alt: articleImages[2].alt } },
  ];
  // The July sample cards stay while the CMS has them published; an
  // unpublished one gives its slot to the newest published article, so the
  // home page never links to a draft (drafts answer 404).
  // Sample cards take their date from the CMS record, so all cards share one format.
  const articles = samples
    .filter((a) => canonicalPublicationSlug(a.slug) in publishedDates)
    .map((a) => ({ ...a, date: publishedDates[canonicalPublicationSlug(a.slug)] || a.date }));
  const seen = new Set(articles.map((a) => canonicalPublicationSlug(a.slug)));
  for (const card of latest) {
    if (articles.length >= 3) break;
    if (seen.has(canonicalPublicationSlug(card.slug))) continue;
    seen.add(canonicalPublicationSlug(card.slug));
    // Same per-article picture the listing page uses when the CMS has none.
    articles.push({ ...card, fallback: articleThumbForSlug(card.slug, articles.length) });
  }
  if (articles.length === 0) return null;

  return (
    <section className="bg-surface py-20 md:py-28">
      <div className="container mx-auto px-6 md:px-12 lg:px-20">
        <SectionHeading
          subtitle={ts('latestPublicationsSubtitle')}
          title={ts('latestPublications')}
          description={ts('latestPublicationsDescription')}
        />

        <div className="mt-16 space-y-8">
          {/* Featured first article - horizontal layout on large screens */}
          <Link
            href={{ pathname: '/bai-viet-chuyen-mon/[slug]', params: { slug: articles[0].slug } }}
            className="group block"
          >
            <motion.article
              custom={0}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
              variants={cardVariants}
              className="bg-background border border-border-gold/20 hover:shadow-lg transition-shadow duration-500 grid grid-cols-1 lg:grid-cols-2"
            >
              {/* Article image */}
              <div className="relative aspect-[16/10] lg:aspect-auto overflow-hidden img-zoom">
                <SiteImage
                  src={articles[0].image}
                  alt={articles[0].image ? articles[0].title : articles[0].fallback.alt}
                  fallbackSrc={articles[0].fallback.src}
                  fallbackAlt={articles[0].fallback.alt}
                  fill
                  className="object-cover transition-transform duration-700 group-hover:scale-105"
                  sizes="(min-width: 1024px) 50vw, 100vw"
                />
                <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors duration-500" />
              </div>

              <div className="p-6 md:p-8 lg:p-10 flex flex-col justify-center">
                <span className="inline-block text-xs uppercase tracking-[0.15em] text-accent font-medium mb-3 border border-accent/40 px-3 py-1 rounded-full w-fit">
                  {articles[0].category}
                </span>
                <h3 className="font-[family-name:var(--font-heading)] text-xl md:text-2xl lg:text-3xl font-semibold text-primary mb-4 leading-snug group-hover:text-accent-secondary transition-colors duration-300">
                  {articles[0].title}
                </h3>
                <p className="text-text-secondary text-sm md:text-base leading-relaxed mb-6 line-clamp-3">
                  {articles[0].excerpt}
                </p>
                <div className="flex items-center justify-between pt-4 border-t border-border-gold/20">
                  <time className="text-text-secondary/40 text-xs uppercase tracking-wider italic">
                    {articles[0].date}
                  </time>
                  <span className="text-accent text-xs uppercase tracking-[0.1em] font-medium group-hover:translate-x-1 transition-transform duration-300 inline-flex items-center gap-1">
                    {tc('readMore')}
                    <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                    </svg>
                  </span>
                </div>
              </div>
            </motion.article>
          </Link>

          {/* Remaining articles side by side */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {articles.slice(1).map((article, index) => (
              <Link
                key={article.slug}
                href={{ pathname: '/bai-viet-chuyen-mon/[slug]', params: { slug: article.slug } }}
                className="group block"
              >
                <motion.article
                  custom={index + 1}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.1 }}
                  variants={cardVariants}
                  className="bg-background border border-border-gold/20 hover:shadow-lg transition-shadow duration-500 h-full"
                >
                  {/* Article image */}
                  <div className="relative aspect-[16/10] overflow-hidden img-zoom">
                    <SiteImage
                      src={article.image}
                      alt={article.image ? article.title : article.fallback.alt}
                      fallbackSrc={article.fallback.src}
                      fallbackAlt={article.fallback.alt}
                      fill
                      className="object-cover transition-transform duration-700 group-hover:scale-105"
                      sizes="(min-width: 768px) 50vw, 100vw"
                    />
                    <div className="absolute inset-0 bg-primary/0 group-hover:bg-primary/10 transition-colors duration-500" />
                  </div>

                  <div className="p-6 md:p-8">
                    <span className="inline-block text-xs uppercase tracking-[0.15em] text-accent font-medium mb-3 border border-accent/40 px-3 py-1 rounded-full">
                      {article.category}
                    </span>
                    <h3 className="font-[family-name:var(--font-heading)] text-lg md:text-xl font-semibold text-primary mb-3 leading-snug group-hover:text-accent-secondary transition-colors duration-300">
                      {article.title}
                    </h3>
                    <p className="text-text-secondary text-sm leading-relaxed mb-4 line-clamp-2">
                      {article.excerpt}
                    </p>
                    <div className="flex items-center justify-between pt-4 border-t border-border-gold/20">
                      <time className="text-text-secondary/40 text-xs uppercase tracking-wider italic">
                        {article.date}
                      </time>
                      <span className="text-accent text-xs uppercase tracking-[0.1em] font-medium group-hover:translate-x-1 transition-transform duration-300 inline-flex items-center gap-1">
                        {tc('readMore')}
                        <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                      </span>
                    </div>
                  </div>
                </motion.article>
              </Link>
            ))}
          </div>
        </div>

        <div className="flex justify-center mt-16 md:mt-20">
          <Link
            href="/bai-viet-chuyen-mon"
            className="inline-flex items-center gap-2 text-accent hover:text-accent-secondary text-sm uppercase tracking-[0.15em] font-medium transition-colors duration-300 group"
          >
            {t('viewAll')}
            <svg className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
            </svg>
          </Link>
        </div>
      </div>
    </section>
  );
}
