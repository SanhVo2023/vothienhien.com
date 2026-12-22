import { IMAGES } from '@/lib/images';

// Fallback rotation used only when neither a slug-specific image nor a
// practice-area match is found. All six entries are DISTINCT so no two cards
// inside one visible grid row of six share a thumbnail (QA-VTH-059/066).
const articleThumbnails = [
  { src: IMAGES.articleLandDispute.cdn, alt: IMAGES.articleLandDispute.alt },
  { src: IMAGES.articleCorporateLaw.cdn, alt: IMAGES.articleCorporateLaw.alt },
  { src: IMAGES.articleLaborRights.cdn, alt: IMAGES.articleLaborRights.alt },
  { src: IMAGES.articleForeignInvestment.cdn, alt: IMAGES.articleForeignInvestment.alt },
  { src: IMAGES.articleDivorceInternational.cdn, alt: IMAGES.articleDivorceInternational.alt },
  { src: IMAGES.articleCriminalDefense.cdn, alt: IMAGES.articleCriminalDefense.alt },
];

const img = (entry: { cdn: string; alt: string }) => ({ src: entry.cdn, alt: entry.alt });

// Practice-area fallback (23/12/2026): a CMS article saved without a featured
// image gets the picture of its subject. Publications carry no practice area
// in the CMS today, so the area is read from the slug. Each entry is a whole
// hyphen-bounded phrase ("lao-dong", not "lao"), so "phap-ly" never reads as
// "ly hôn" and "tu-van" never reads as "đầu tư". The first matching area wins.
const PRACTICE_FALLBACKS: { phrases: string[]; image: { src: string; alt: string } }[] = [
  {
    phrases: ['lao-dong', 'nguoi-lao-dong', 'sa-thai', 'nghi-viec', 'bao-hiem-xa-hoi', 'labor', 'labour', 'employment', 'employee', 'employees', 'employer', 'employers', 'work-permit'],
    image: img(IMAGES.articleLaborRights),
  },
  {
    phrases: ['ly-hon', 'ket-hon', 'hon-nhan', 'gia-dinh', 'nuoi-con', 'divorce', 'divorced', 'marriage', 'custody', 'family'],
    image: img(IMAGES.articleDivorceInternational),
  },
  {
    phrases: ['hinh-su', 'toi-pham', 'bi-can', 'bi-cao', 'criminal'],
    image: img(IMAGES.articleCriminalDefense),
  },
  {
    phrases: ['dat-dai', 'nha-dat', 'nha-o', 'bat-dong-san', 'xay-dung', 'land', 'property', 'real-estate', 'construction'],
    image: img(IMAGES.articleLandDispute),
  },
  {
    phrases: ['dau-tu', 'von-dau-tu', 'nuoc-ngoai', 'invest', 'investment', 'investor', 'investors', 'foreign-investors', 'fdi', 'joint-ventures'],
    image: img(IMAGES.articleForeignInvestment),
  },
  {
    phrases: ['doanh-nghiep', 'cong-ty', 'sap-nhap', 'thuong-mai', 'trong-tai', 'hop-dong', 'corporate', 'company', 'business', 'commercial', 'arbitration', 'franchise', 'ma'],
    image: img(IMAGES.articleCorporateLaw),
  },
];

/** Practice-area image for a slug, or null when no area matches. */
export function practiceFallbackForSlug(slug: string) {
  const bounded = `-${slug.toLowerCase()}-`;
  for (const area of PRACTICE_FALLBACKS) {
    if (area.phrases.some((p) => bounded.includes(`-${p}-`))) return area.image;
  }
  return null;
}

// Per-slug image lookup — `IMAGES['article' + PascalCase(slug)]`, populated by
// tools/image-generator-ui /batch for the 58 SEO articles. Then the
// practice-area fallback, then the index-cycling thumbnails.
export function articleThumbForSlug(slug: string, index: number) {
  const key = ('article-' + slug)
    .split('-')
    .map((p, i) => (i === 0 ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join('') as keyof typeof IMAGES;
  const direct = IMAGES[key];
  if (direct) return { src: direct.cdn, alt: direct.alt };
  return practiceFallbackForSlug(slug) ?? articleThumbnails[index % articleThumbnails.length];
}
