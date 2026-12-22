'use client';

import { useRouter as useNextRouter } from 'next/navigation';
import { usePathname, useRouter } from '@/i18n/navigation';

type AppLocale = 'vi' | 'en';

// The language switch (header and mobile menu).
//
// Detail pages have different slugs per language (tranh-chap-dan-su vs
// civil-disputes, and the representative matters), and next-intl's
// usePathname() returns the route template ("/linh-vuc-hanh-nghe/[slug]"), so
// the old router.replace(pathname, { locale }) sent visitors to a literal
// "/en/practice-areas/[slug]" (23/12/2026 audit). Every page already declares
// its counterpart in <link rel="alternate" hreflang="…">, so follow that.
// A Vietnamese-only article has no English alternate: go to the English list
// of that section instead.
export function useSwitchLocale() {
  const pathname = usePathname();
  const router = useRouter();
  const nextRouter = useNextRouter();

  return (newLocale: AppLocale) => {
    const link = document.querySelector<HTMLLinkElement>(
      `link[rel="alternate"][hreflang="${newLocale}"]`,
    );
    if (link?.href) {
      try {
        const target = new URL(link.href);
        nextRouter.replace(target.pathname + target.search);
        return;
      } catch {
        // fall through
      }
    }
    const section = pathname.includes('[') ? pathname.replace(/\/\[[^/]+\]$/, '') : pathname;
    router.replace(section as '/', { locale: newLocale });
  };
}
