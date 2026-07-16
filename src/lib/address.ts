/**
 * Apolo Lawyers — Official Address & Contact (Single Source of Truth)
 *
 * All values are mirrored VERBATIM from the workspace-root file `address.txt`
 * (Mr Hien, 2026-05-11 post-merger). DO NOT edit values without re-reading
 * that file. No abbreviation drift, no formatting drift, no paraphrasing.
 *
 * Cross-link rule (Issue 13): VN content links to apolo.com.vn ONLY;
 * EN content links to apololawyers.com ONLY. Never cross.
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

// ─── Company name ──────────────────────────────────────────────────────────
export const COMPANY_NAME_VN =
  'Công ty Luật Apolo Lawyers, thuộc Đoàn Luật sư Thành phố Hồ Chí Minh, trực thuộc Liên đoàn Luật sư Việt Nam';
export const COMPANY_NAME_EN =
  'APOLO LAWYERS - Solicitors & Litigators, a law practice organization belonging to the Ho Chi Minh City Bar Association, under the Vietnam Bar Federation';

export const SHORT_NAME_VN = 'Công ty Luật Apolo Lawyers';
export const SHORT_NAME_EN = 'APOLO LAWYERS - Solicitors & Litigators';

type OfficeBlock = {
  readonly name: string;
  readonly address: string;
  /** Phones rendered as a single line, joined with two spaces. Order matches xlsx. */
  readonly phones: readonly string[];
};

// ─── Head office (rendered on both VN and EN per 17/05/2026 client review) ─
export const HEAD_OFFICE: { vi: OfficeBlock; en: OfficeBlock } = {
  vi: {
    name: 'Trụ sở chính',
    address: '108 Trần Đình Xu, Phường Cầu Ông Lãnh, Thành phố Hồ Chí Minh',
    phones: ['(028) 66.701.709', '0903.419.479'],
  },
  en: {
    name: 'Head Office',
    address: '108 Tran Dinh Xu Street, Cau Ong Lanh Ward, Ho Chi Minh City, Vietnam',
    phones: ['(+8428) 66.701.709', '(+84) 903.419.479'],
  },
};

// ─── East Saigon branch (now rendered on BOTH locales per 17/05/2026 review) ─
export const EAST_SAIGON_BRANCH: { vi: OfficeBlock; en: OfficeBlock } = {
  vi: {
    name: 'Chi nhánh Đông Sài Gòn - Công ty Luật Apolo Lawyers',
    address: 'Tầng 9, Tòa nhà K&M, 33 Ung Văn Khiêm, Phường Thạnh Mỹ Tây, Thành phố Hồ Chí Minh',
    phones: ['(028) 35.059.349', '0903.419.479'],
  },
  en: {
    name: 'EAST SAI GON BRANCH - APOLO LAWYERS LAWFIRM',
    address:
      '9th/F, Tower K&M Building, 33 Ung Van Khiem Street, Thanh My Tay Ward, Ho Chi Minh City, Vietnam',
    phones: ['(+8428) 35.059.349', '(+84) 903.419.479'],
  },
};

// ─── Shared (identical on VN + EN) ─────────────────────────────────────────
export const EMAIL = 'contact@apolo.com.vn';

// ─── Mr Hien's personal contact (sidebar on /lien-he per 17/05/2026 review) ─
// Use ONLY in the personal-contact card. Office/Footer keep the company
// switchboard (CALL_CENTER / EMAIL above).
export const PERSONAL_CONTACT = {
  name: { vi: 'Luật sư Võ Thiện Hiển', en: 'Attorney Vo Thien Hien' },
  phone: { vi: '0913.479.179', en: '(+84) 913.479.179' },
  phoneE164: '+84913479179',
  whatsappDigits: '84913479179',
  email: 'hien.vo@apololawyers.com',
} as const;

// Call-center / Tổng đài tư vấn pháp luật
export const CALL_CENTER = {
  vi: '0903.419.479',
  en: '(+84) 903.419.479',
} as const;

// E.164 form for tel:/wa.me/ links (strip dots, spaces, parens; one canonical
// number for all locales since wa.me/tel resolve to the same digits).
export const CALL_CENTER_E164 = '+84903419479';
export const CALL_CENTER_WA = '84903419479';

// ─── Parent brand cross-link rule (Issue 13) ───────────────────────────────
export const PARENT_BRAND = {
  vi: 'https://www.apolo.com.vn',
  en: 'https://www.apololawyers.com',
} as const;

/**
 * Pick the correct parent-brand URL for a given locale.
 * Use this everywhere a JSON-LD `url` / `sameAs` / footer ecosystem link
 * references the firm. NEVER hardcode either URL directly in a component.
 */
export function parentBrandUrl(locale: string): string {
  return locale === 'vi' ? PARENT_BRAND.vi : PARENT_BRAND.en;
}

// ─── Postal address structured (for JSON-LD PostalAddress nodes) ───────────
export const POSTAL_ADDRESS = {
  vi: {
    streetAddress: '108 Trần Đình Xu',
    addressLocality: 'Phường Cầu Ông Lãnh, Thành phố Hồ Chí Minh',
    addressCountry: 'VN',
  },
  en: {
    streetAddress: '108 Tran Dinh Xu Street',
    addressLocality: 'Cau Ong Lanh Ward, Ho Chi Minh City',
    addressCountry: 'VN',
  },
} as const;
