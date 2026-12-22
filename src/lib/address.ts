/**
 * Jurion & Partners — Official Address & Contact (Single Source of Truth)
 *
 * Values follow Mr Hiển's brand and contact standard of 24/11/2026
 * (docs/jurion-brand-standard.md at the workspace root): head office AND
 * branch, each with its own Tel and Hotline, plus the shared Tổng đài tư vấn
 * pháp luật. DO NOT edit values without the owner's sign-off. No abbreviation
 * drift, no formatting drift, no paraphrasing.
 *
 * - Every button or link that invites a call uses the Tổng đài (CALL_CENTER).
 * - A Hotline appears only inside its own location's details.
 * - Cross-link rule (Issue 13): VN content links to jurion.com.vn ONLY;
 *   EN content links to jurionpartners.com ONLY. Never cross.
 */

/**
 * Make an address wrap "cleverly": keep each comma-separated segment (street,
 * ward, city) on one line by turning its internal spaces into non-breaking
 * spaces. Lines then break only after commas, so a ward/city name like
 * "Thành phố Hồ Chí Minh" or "Ho Chi Minh City" never splits mid-phrase.
 */
export function protectAddress(address: string): string {
  const NBSP = String.fromCharCode(160); // non-breaking space
  // Each comma segment becomes unbreakable (internal spaces -> NBSP); the normal
  // space after each comma stays a valid line-break point.
  return address
    .split(',')
    .map((seg) => seg.trim().replace(/\s+/g, NBSP))
    .join(', ');
}

type Locale = 'vi' | 'en';
const pick = <T,>(value: { vi: T; en: T }, locale: string): T => (locale === 'vi' ? value.vi : value.en);

// ─── Company name ──────────────────────────────────────────────────────────
export const SHORT_NAME_VN = 'Công ty Luật Jurion & Partners';
export const SHORT_NAME_EN = 'Jurion & Partners';
/** Brand name used in JSON-LD `name` on both locales. */
export const FIRM_BRAND = 'Jurion & Partners';

/** A displayed number and its E.164 form for tel: links. */
export type Phone = { readonly display: string; readonly e164: string };

export type OfficeBlock = {
  /** Trụ sở chính / Head Office, Chi nhánh / Branch Office */
  readonly label: string;
  /** Location name, exactly as in the standard's tables. */
  readonly name: string;
  readonly address: string;
  /** Điện thoại / Tel: shown on one line separated by " | ". */
  readonly tel: readonly Phone[];
  /** This location's own Hotline (urgent matters). */
  readonly hotline: Phone;
};

// ─── Head office ───────────────────────────────────────────────────────────
export const HEAD_OFFICE: { vi: OfficeBlock; en: OfficeBlock } = {
  vi: {
    label: 'Trụ sở chính',
    name: 'Công ty Luật Jurion & Partners',
    address: '108 Trần Đình Xu, Phường Cầu Ông Lãnh, Thành phố Hồ Chí Minh, Việt Nam',
    tel: [
      { display: '(028) 66 701 709', e164: '+842866701709' },
      { display: '0908 043 086', e164: '+84908043086' },
    ],
    hotline: { display: '0979 053 086', e164: '+84979053086' },
  },
  en: {
    label: 'Head Office',
    name: 'Jurion & Partners',
    address: '108 Tran Dinh Xu, Cau Ong Lanh Ward, Ho Chi Minh City, Vietnam',
    tel: [
      { display: '(+8428) 66 701 709', e164: '+842866701709' },
      { display: '(+84) 908 043 086', e164: '+84908043086' },
    ],
    hotline: { display: '(+84) 979 053 086', e164: '+84979053086' },
  },
};

// ─── Branch ────────────────────────────────────────────────────────────────
export const BRANCH_OFFICE: { vi: OfficeBlock; en: OfficeBlock } = {
  vi: {
    label: 'Chi nhánh',
    name: 'Chi nhánh Công ty Luật Jurion & Partners',
    address: 'Tầng 9, Tòa nhà K&M, số 33 Ung Văn Khiêm, Phường Thạnh Mỹ Tây, Thành phố Hồ Chí Minh, Việt Nam',
    tel: [
      { display: '(028) 35 059 349', e164: '+842835059349' },
      { display: '0908 097 068', e164: '+84908097068' },
    ],
    hotline: { display: '0903 600 347', e164: '+84903600347' },
  },
  en: {
    label: 'Branch Office',
    name: 'Jurion & Partners Branch',
    address: '9th/F, Tower K&M Building, 33 Ung Van Khiem St., Thanh My Tay Ward, Ho Chi Minh City, Vietnam',
    tel: [
      { display: '(+8428) 35 059 349', e164: '+842835059349' },
      { display: '(+84) 908 097 068', e164: '+84908097068' },
    ],
    hotline: { display: '(+84) 903 600 347', e164: '+84903600347' },
  },
};

/** Head office first, then the branch: the two locations shown as equals. */
export function offices(locale: string): readonly OfficeBlock[] {
  return [pick(HEAD_OFFICE, locale), pick(BRANCH_OFFICE, locale)];
}

/** Row labels used wherever contact details are listed. */
type ContactLabels = { tel: string; hotline: string; callCenter: string; email: string; website: string; zalo: string; whatsapp: string };
export const CONTACT_LABELS: { readonly vi: ContactLabels; readonly en: ContactLabels } = {
  vi: { tel: 'Điện thoại', hotline: 'Hotline', callCenter: 'Tổng đài tư vấn pháp luật', email: 'Email', website: 'Website', zalo: 'Zalo OA', whatsapp: 'WhatsApp' },
  en: { tel: 'Tel', hotline: 'Hotline', callCenter: 'Legal Consultation Center', email: 'Email', website: 'Website', zalo: 'Zalo OA', whatsapp: 'WhatsApp' },
};

export function contactLabels(locale: string) {
  return pick(CONTACT_LABELS, locale);
}

// ─── Firm email (VN and EN addresses differ) ───────────────────────────────
export const EMAIL = {
  vi: 'contact@jurion.com.vn',
  en: 'contact@jurionpartners.com',
} as const;

export function firmEmail(locale: string): string {
  return pick(EMAIL, locale);
}

// ─── Editorial team ────────────────────────────────────────────────────────
export const EDITORIAL_TEAM = {
  vi: 'Ban biên tập Jurion & Partners',
  en: 'Jurion & Partners Editorial Team',
} as const;
export const EDITORIAL_EMAIL = 'editorial@jurionpartners.com';

// ─── Mr Hien's personal contact ────────────────────────────────────────────
// Use where the site shows his direct line. Office/Footer office columns keep
// the firm's numbers (CALL_CENTER / offices / EMAIL).
export const PERSONAL_CONTACT = {
  name: { vi: 'Luật sư Võ Thiện Hiển', en: 'Attorney Vo Thien Hien' },
  phone: { vi: '0913 479 179', en: '(+84) 913 479 179' },
  phoneE164: '+84913479179',
  whatsappDigits: '84913479179',
  email: 'hien.vo@jurionpartners.com',
} as const;

// ─── Tổng đài tư vấn pháp luật / Legal Consultation Center ─────────────────
// The number for every "call" button (Gọi ngay, Call now, Tư vấn ngay...).
export const CALL_CENTER = {
  vi: '0903 419 479',
  en: '(+84) 903 419 479',
} as const;

// E.164 form for tel: links (one canonical number for all locales).
export const CALL_CENTER_E164 = '+84903419479';

// ─── Shared messaging channels (identical on VN + EN) ──────────────────────
// WhatsApp is the head office Hotline number.
export const WHATSAPP = {
  vi: '0979 053 086',
  en: '(+84) 979 053 086',
} as const;
export const WHATSAPP_DIGITS = '84979053086';
export const ZALO_OA_URL = 'https://zalo.me/128393222682996881';

// ─── Firm website cross-link rule (Issue 13) ───────────────────────────────
export const PARENT_BRAND = {
  vi: 'https://jurion.com.vn',
  en: 'https://jurionpartners.com',
} as const;

/** Display form of the firm website ("jurion.com.vn" / "jurionpartners.com"). */
export const PARENT_BRAND_LABEL = {
  vi: 'jurion.com.vn',
  en: 'jurionpartners.com',
} as const;

/**
 * Pick the correct firm website URL for a given locale.
 * Use this everywhere a JSON-LD `url` / `sameAs` / footer ecosystem link
 * references the firm. NEVER hardcode either URL directly in a component.
 */
export function parentBrandUrl(locale: string): string {
  return pick(PARENT_BRAND, locale);
}

// ─── Postal address structured (for JSON-LD PostalAddress nodes) ───────────
// Vietnamese forms on Vietnamese pages, English forms on English pages.
export const POSTAL_ADDRESS = {
  vi: {
    streetAddress: '108 Trần Đình Xu, Phường Cầu Ông Lãnh',
    addressLocality: 'Thành phố Hồ Chí Minh',
    addressCountry: 'VN',
  },
  en: {
    streetAddress: '108 Tran Dinh Xu, Cau Ong Lanh Ward',
    addressLocality: 'Ho Chi Minh City',
    addressCountry: 'VN',
  },
} as const;

export const BRANCH_POSTAL_ADDRESS = {
  vi: {
    streetAddress: 'Tầng 9, Tòa nhà K&M, số 33 Ung Văn Khiêm, Phường Thạnh Mỹ Tây',
    addressLocality: 'Thành phố Hồ Chí Minh',
    addressCountry: 'VN',
  },
  en: {
    streetAddress: '9th/F, Tower K&M Building, 33 Ung Van Khiem St., Thanh My Tay Ward',
    addressLocality: 'Ho Chi Minh City',
    addressCountry: 'VN',
  },
} as const;

/** Site-hosted official logo (file 06) for JSON-LD `logo`. */
export const FIRM_LOGO_URL = 'https://vothienhien.com/asset/jurion/jurion-logo-transparent.png';

/**
 * The firm as a schema.org LegalService node: head office address, the Tổng
 * đài as telephone, the locale's email and website, and the branch as a
 * department. Use it wherever JSON-LD names the firm (worksFor, publisher).
 */
export function firmJsonLd(locale: string) {
  const lang: Locale = locale === 'vi' ? 'vi' : 'en';
  const branch = BRANCH_OFFICE[lang];
  return {
    '@type': 'LegalService',
    name: FIRM_BRAND,
    ...(lang === 'vi' ? { legalName: SHORT_NAME_VN } : {}),
    url: PARENT_BRAND[lang],
    logo: FIRM_LOGO_URL,
    email: EMAIL[lang],
    telephone: '+84 903 419 479',
    address: { '@type': 'PostalAddress', ...POSTAL_ADDRESS[lang] },
    department: [
      {
        '@type': 'LegalService',
        name: branch.name,
        address: { '@type': 'PostalAddress', ...BRANCH_POSTAL_ADDRESS[lang] },
        telephone: '+84 28 3505 9349',
      },
    ],
  };
}

// ─── Compatibility with the approved July 2026 layout ──────────────────────
// The July components link WhatsApp through CALL_CENTER_WA. Per the 24/11/2026
// standard, WhatsApp is the head office Hotline number.
export const CALL_CENTER_WA = WHATSAPP_DIGITS;
