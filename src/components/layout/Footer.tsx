'use client';

import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/navigation';
import Image from 'next/image';
import {
  BRANCH_OFFICE,
  CALL_CENTER,
  CALL_CENTER_WA,
  CALL_CENTER_E164,
  ZALO_OA_URL,
  HEAD_OFFICE,
  PERSONAL_CONTACT,
  contactLabels,
  firmEmail,
  protectAddress,
} from '@/lib/address';

const navItems = [
  { key: 'home' as const, href: '/' as const },
  { key: 'profile' as const, href: '/gioi-thieu-luat-su' as const },
  { key: 'practiceAreas' as const, href: '/linh-vuc-hanh-nghe' as const },
  { key: 'publications' as const, href: '/bai-viet-chuyen-mon' as const },
  { key: 'contact' as const, href: '/lien-he' as const },
] as const;

// Ecosystem brand list. Rendered as plain labels until the sister sites
// are live — tapping in mobile was landing on error pages and Mr Hien's
// tester flagged it. When a property goes live, promote its entry back
// to a link by adding an `href` and switching the JSX below.
const ECOSYSTEM_BRANDS = ['Jurion & Partners', 'Lawyers in Vietnam', 'Jurion Legal'] as const;

// Editable footer content from the CMS `footer` global (Globals → Footer).
// Every field is optional — when blank the footer falls back to the current
// hardcoded/i18n values, so the site never breaks if the global is empty.
export type FooterData = {
  description?: string | null;
  ecosystemLinks?: { label: string; url?: string | null }[] | null;
  address1?: string | null;
  address2?: string | null;
  copyright?: string | null;
} | null;

export default function Footer({ locale, data }: { locale: string; data?: FooterData }) {
  const t = useTranslations('nav');
  const tFooter = useTranslations('footer');
  const isVi = locale === 'vi';
  const office = isVi ? HEAD_OFFICE.vi : HEAD_OFFICE.en;
  const branch = isVi ? BRANCH_OFFICE.vi : BRANCH_OFFICE.en;
  const labels = contactLabels(locale);
  const email = firmEmail(locale);
  const callCenter = isVi ? CALL_CENTER.vi : CALL_CENTER.en;
  const personalPhone = isVi ? PERSONAL_CONTACT.phone.vi : PERSONAL_CONTACT.phone.en;

  // CMS overrides (trimmed) with fallbacks to the existing content.
  const cmsDescription = data?.description?.trim() || tFooter('managingPartner');
  const cmsAddress = protectAddress(data?.address1?.trim() || office.address);
  const cmsAddress2 = protectAddress(data?.address2?.trim() || branch.address);
  const ecosystem =
    data?.ecosystemLinks && data.ecosystemLinks.length > 0
      ? data.ecosystemLinks
      : ECOSYSTEM_BRANDS.map((label) => ({ label, url: null as string | null }));

  return (
    <footer className="bg-primary text-white">
      {/* Gold horizontal rule */}
      <div className="h-px bg-accent/20" />
      {/* Main footer content */}
      <div className="mx-auto max-w-7xl px-6 py-16 lg:px-8 lg:py-20">
        <div className="grid grid-cols-1 gap-12 md:grid-cols-2 lg:grid-cols-3 lg:gap-16">
          {/* Column 1: Logo & Description */}
          <div className="lg:pr-8">
            {/* flex-wrap: on narrow columns the name moves under the logo
                instead of breaking across lines. */}
            <div className="flex flex-wrap items-center gap-3">
              {/* Official Jurion & Partners logo for dark grounds (24/12/2026): the 01/04/05 artwork as a transparent web file, taken from jurion.com.vn's own web logo (its footer logo file, the same artwork as its dark header) (Mr Hiển, 22/11: "Bố trí logo tương tự website jurion.com.vn"; 01 navy, 04 black, 05 light navy). Margin trimmed only. Same file as the header. */}
              <Image
                src="/asset/jurion/jurion-logo-dark.webp"
                alt="Jurion & Partners"
                width={128}
                height={32}
                className="h-8 w-auto"
              />
              <span className="font-[family-name:var(--font-heading)] text-xl font-semibold tracking-[0.15em] text-accent">
                {isVi ? 'VÕ THIỆN HIỂN' : 'VO THIEN HIEN'}
              </span>
            </div>
            <div className="mt-3 h-px w-12 bg-accent/40" />
            <p className="mt-5 font-[family-name:var(--font-accent)] text-base leading-relaxed text-white/60 italic">
              {cmsDescription}
            </p>
            <p className="mt-1 text-sm text-white/50">
              {tFooter('firmName')}
            </p>

            {/* "A member of" — three equal-size logos in a single row, no
                captions. Per 17/05/2026 client review (R12): the firm (now
                Jurion & Partners, official file 03, the only version carrying
                "Solicitors & Litigators"), Liên đoàn Luật sư Việt Nam,
                Association of European Attorneys. */}
            <div className="mt-6 pt-5 border-t border-white/10">
              <p className="text-[10px] uppercase tracking-[0.2em] text-white/30 mb-4">
                {locale === 'vi' ? 'Thành viên của' : 'A member of'}
              </p>
              {/* Each logo sits in a shared 64px-tall box, vertically centered,
                  so the three align on one axis despite different aspect ratios.
                  The firm is kept the largest (~+20%) per client review. */}
              <div className="flex items-center gap-7">
                <div className="flex h-16 items-center">
                  <Image
                    src="/asset/jurion/jurion-logo-full-slogan.webp"
                    alt="Jurion & Partners – Solicitors & Litigators"
                    width={64}
                    height={64}
                    className="h-16 w-16 object-contain"
                  />
                </div>
                <div className="flex h-16 items-center">
                  <Image
                    src="/asset/logo-lsvn.png"
                    alt={locale === 'vi' ? 'Liên đoàn Luật sư Việt Nam' : 'Vietnam Bar Federation'}
                    width={52}
                    height={52}
                    className="max-h-[3.25rem] w-auto opacity-70 hover:opacity-100 transition-opacity duration-300 object-contain"
                  />
                </div>
                <div className="flex h-16 items-center">
                  <Image
                    src="/asset/logo-aea-white.png"
                    alt="Association of European Attorneys"
                    width={68}
                    height={51}
                    className="max-h-11 w-auto opacity-70 hover:opacity-100 transition-opacity duration-300 object-contain"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Column 2: Quick Links */}
          <div className="lg:border-l lg:border-white/10 lg:pl-8">
            <h3 className="font-[family-name:var(--font-inter)] text-[10px] font-semibold uppercase tracking-[0.3em] text-accent/80">
              {locale === 'vi' ? 'Liên kết nhanh' : 'Quick Links'}
            </h3>
            <div className="mt-1.5 h-px w-8 bg-accent/30" />
            <nav className="mt-5 flex flex-col gap-3">
              {navItems.map((item) => (
                <Link
                  key={item.key}
                  href={item.href}
                  className="font-[family-name:var(--font-inter)] text-sm tracking-wide text-white/60 transition-colors duration-300 hover:text-accent"
                >
                  {t(item.key)}
                </Link>
              ))}
            </nav>
          </div>

          {/* Column 3: Contact Info */}
          <div className="lg:border-l lg:border-white/10 lg:pl-8">
            <h3 className="font-[family-name:var(--font-inter)] text-[10px] font-semibold uppercase tracking-[0.3em] text-accent/80">
              {locale === 'vi' ? 'Liên hệ' : 'Contact'}
            </h3>
            <div className="mt-1.5 h-px w-8 bg-accent/30" />
            <div className="mt-5 flex flex-col gap-4 text-sm text-white/60">
              {/* Direct line — Managing Partner */}
              <div className="border-b border-white/10 pb-4">
                <p className="font-[family-name:var(--font-inter)] text-white/80">
                  {isVi ? 'Luật sư Võ Thiện Hiển' : 'Attorney Vo Thien Hien'}
                </p>
                {/* No middot separator: when the email wrapped to its own line the
                    dot dangled orphaned at the end of the phone line. */}
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-white/55">
                  <a href={`tel:${PERSONAL_CONTACT.phoneE164}`} className="transition-colors hover:text-accent">
                    {personalPhone}
                  </a>
                  <a href={`mailto:${PERSONAL_CONTACT.email}`} className="break-words transition-colors hover:text-accent">
                    {PERSONAL_CONTACT.email}
                  </a>
                </div>
              </div>

              {/* Address */}
              <div className="flex gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent/60"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z"
                  />
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z"
                  />
                </svg>
                <span className="flex flex-col gap-3 leading-relaxed break-words [text-wrap:pretty]">
                  <span>
                    <span className="block text-white/80">{office.label}</span>
                    {cmsAddress}
                    <span className="block text-white/55">
                      {labels.tel}:{' '}
                      {office.tel.map((t, i) => (
                        <span key={t.display}>{i > 0 && ' | '}<span className="whitespace-nowrap">{t.display}</span></span>
                      ))}
                    </span>
                  </span>
                  <span>
                    <span className="block text-white/80">{branch.label}</span>
                    {cmsAddress2}
                    <span className="block text-white/55">
                      {labels.tel}:{' '}
                      {branch.tel.map((t, i) => (
                        <span key={t.display}>{i > 0 && ' | '}<span className="whitespace-nowrap">{t.display}</span></span>
                      ))}
                    </span>
                  </span>
                </span>
              </div>

              {/* Phone */}
              <div className="flex gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent/60"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                  />
                </svg>
                <span>
                  <span className="block text-white/80">{labels.callCenter}</span>
                  <a
                    href={`tel:${CALL_CENTER_E164}`}
                    className="transition-colors hover:text-accent"
                  >{callCenter}</a>
                </span>
              </div>

              {/* Email */}
              <div className="flex gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent/60"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                  />
                </svg>
                <a
                  href={`mailto:${email}`}
                  className="break-words transition-colors hover:text-accent"
                >{email}</a>
              </div>

              {/* WhatsApp */}
              <div className="flex gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent/60"
                  viewBox="0 0 24 24"
                  fill="currentColor"
                >
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
                </svg>
                <a
                  href={`https://wa.me/${CALL_CENTER_WA}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-accent"
                >
                  WhatsApp
                </a>
              </div>

              {/* Zalo OA (shared contact, Jurion & Partners standard 24/11/2026) */}
              <div className="flex gap-3">
                <svg
                  className="mt-0.5 h-4 w-4 shrink-0 text-accent/60"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  aria-hidden="true"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                </svg>
                <a
                  href={ZALO_OA_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="transition-colors hover:text-accent"
                >
                  Zalo OA
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Ecosystem brands — label stacked above, names in a single row below.
          Names are non-clickable until sister sites are deployed. */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
          <div className="flex flex-col items-center gap-3">
            <span className="font-[family-name:var(--font-inter)] text-[10px] uppercase tracking-[0.3em] text-white/30">
              {locale === 'vi' ? 'Hệ sinh thái' : 'Ecosystem'}
            </span>
            <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2">
              {ecosystem.map((item) =>
                item.url ? (
                  <a
                    key={item.label}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-[family-name:var(--font-inter)] text-xs tracking-wider text-white/50 transition-colors hover:text-accent"
                  >
                    {item.label}
                  </a>
                ) : (
                  <span
                    key={item.label}
                    className="font-[family-name:var(--font-inter)] text-xs tracking-wider text-white/50"
                  >
                    {item.label}
                  </span>
                ),
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Copyright */}
      {/* Legal disclaimer — required wording per 17/05/2026 client review (R8). */}
      <div className="border-t border-white/10">
        <div className="mx-auto max-w-4xl px-6 py-5 lg:px-8">
          <p className="text-center font-[family-name:var(--font-inter)] text-[11px] leading-relaxed text-white/40 italic">
            {locale === 'vi'
              ? 'Thông tin trên website chỉ có giá trị tham khảo, không thay thế cho ý kiến tư vấn pháp lý và không làm phát sinh quan hệ tư vấn giữa luật sư và khách hàng.'
              : 'The information on this website is provided for reference purposes only, does not constitute legal advice, and does not create an attorney-client relationship.'}
          </p>
        </div>
      </div>

      <div className="gold-divider mx-6 lg:mx-8" />
      <div className="mx-auto max-w-7xl px-6 py-6 lg:px-8">
        <p className="text-center font-[family-name:var(--font-inter)] text-xs tracking-wider text-white/30">
          {/* Normalize CMS value: strip any stray space before punctuation
              ("… bảo lưu ." was live via the footer global). */}
          {data?.copyright?.trim().replace(/\s+([.,])/g, '$1') || (
            <>
              {tFooter('copyright')} &copy; {new Date().getFullYear()} Vo Thien Hien.{' '}
              {tFooter('allRightsReserved')}.
            </>
          )}
        </p>
        <p className="mt-2 text-center font-[family-name:var(--font-inter)] text-xs tracking-wider">
          <Link href="/chinh-sach-bao-mat" className="text-white/40 transition-colors hover:text-accent">
            {isVi ? 'Chính sách bảo mật' : 'Privacy Policy'}
          </Link>
        </p>
      </div>
    </footer>
  );
}
