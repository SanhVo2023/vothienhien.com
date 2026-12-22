// Historical English URLs remain aliases of the canonical CMS record.
const englishAliases: Record<string, string> = {
  "phan-tich-luat-dat-dai-2024": "analysis-land-law-2024",
  "huong-dan-thanh-lap-doanh-nghiep": "guide-business-formation-vietnam",
  "quyen-loi-nguoi-lao-dong-nghi-viec": "employee-rights-termination",
  "binh-luan-an-le-tranh-chap-dat": "commentary-land-dispute-precedent",
  "huong-dan-ly-hon-thuan-tinh": "guide-consensual-divorce-vietnam",
  "binh-luan-sua-doi-luat-doanh-nghiep": "commentary-enterprise-law-amendments"
};
const canonicalAliases = Object.fromEntries(Object.entries(englishAliases).map(([vi, en]) => [en, vi]));
export function canonicalPublicationSlug(slug: string): string { return canonicalAliases[slug] || slug; }
export function localizedPublicationSlug(slug: string, locale: string): string { const canonical = canonicalPublicationSlug(slug); return locale === 'en' ? englishAliases[canonical] || canonical : canonical; }
