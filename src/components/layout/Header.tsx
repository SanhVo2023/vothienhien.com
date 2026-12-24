'use client';

import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link, usePathname } from '@/i18n/navigation';
import Image from 'next/image';
import { useSwitchLocale } from '@/lib/use-switch-locale';
import MobileMenu from './MobileMenu';

const navItems = [
  { key: 'home' as const, href: '/' as const },
  { key: 'profile' as const, href: '/gioi-thieu-luat-su' as const },
  { key: 'practiceAreas' as const, href: '/linh-vuc-hanh-nghe' as const },
  { key: 'publications' as const, href: '/bai-viet-chuyen-mon' as const },
  { key: 'contact' as const, href: '/lien-he' as const },
] as const;

export default function Header({ locale }: { locale: string }) {
  const t = useTranslations('nav');
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const switchLocale = useSwitchLocale();

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ease-out ${
          scrolled
            ? 'bg-primary/95 backdrop-blur-md border-b border-accent/15'
            : // Top scrim instead of full transparency: keeps white nav labels
              // legible over bright hero areas (sky in the portrait panel).
              'bg-gradient-to-b from-primary/70 via-primary/35 to-transparent [text-shadow:0_1px_6px_rgba(0,0,0,0.55)]'
        }`}
      >
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-between py-5">
            {/* Logo */}
            {/* Below sm the logo sits above the name: beside it, the name broke
                into three lines on 360-390px phones. */}
            <Link href="/" className="group flex flex-col items-start gap-1.5 sm:flex-row sm:items-center sm:gap-3">
              {/* Official Jurion & Partners logo for dark grounds (24/12/2026): the 01/04/05 artwork as a transparent web file, taken from jurion.com.vn's own web logo (its footer logo file, the same artwork as its dark header) (Mr Hiển, 22/11: "Bố trí logo tương tự website jurion.com.vn"; 01 navy, 04 black, 05 light navy). Margin trimmed only. */}
              <Image
                src="/asset/jurion/jurion-logo-dark.webp"
                alt="Jurion & Partners"
                width={112}
                height={28}
                priority
                className="h-6 w-auto shrink-0 sm:h-7"
              />
              <div className="flex flex-col">
                <span
                  className="font-[family-name:var(--font-heading)] text-lg font-semibold tracking-[0.15em] text-accent transition-colors duration-300 group-hover:text-accent-secondary sm:text-xl"
                >
                  {locale === 'vi' ? 'VÕ THIỆN HIỂN' : 'VO THIEN HIEN'}
                </span>
                <span
                  className={`font-[family-name:var(--font-inter)] text-[10px] font-medium uppercase tracking-[0.3em] transition-colors duration-300 ${
                    scrolled ? 'text-white/60' : 'text-white/55'
                  }`}
                >
                  <span className={locale === 'vi' ? 'tracking-[0.45em]' : ''}>{locale === 'vi' ? 'LUẬT SƯ' : 'ATTORNEY AT LAW'}</span>
                </span>
              </div>
            </Link>

            {/* Desktop Navigation */}
            {/* gap-8 (July: gap-10) makes room for the wider official logo.
                From xl (1280px) up only: with the official logo the Vietnamese
                labels wrapped onto two lines between 1024 and 1255px, so those
                widths use the menu button instead. Between 1280 and 1359px the gaps\n                and letter-spacing are a little tighter: with a 17px scrollbar the\n                Vietnamese menu otherwise came within 5px of the name (23/12/2026). */}
            <nav className="hidden items-center gap-6 xl:flex min-[1360px]:gap-8">
              {navItems.map((item) => {
                const isActive = pathname === item.href || (item.href !== '/' && pathname.startsWith(item.href));
                return (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`relative whitespace-nowrap font-[family-name:var(--font-inter)] text-xs font-medium uppercase tracking-[0.16em] min-[1360px]:tracking-[0.2em] transition-colors duration-300 ${
                      isActive
                        ? 'text-accent'
                        : scrolled
                          ? 'text-white/80 hover:text-accent'
                          : 'text-white/85 hover:text-accent'
                    }`}
                  >
                    {t(item.key)}
                    {isActive && (
                      <span className="absolute -bottom-1.5 left-0 h-px w-full bg-accent" />
                    )}
                  </Link>
                );
              })}
            </nav>

            {/* Right section: Language switcher + Mobile menu */}
            <div className="flex items-center gap-5 ml-4 shrink-0">
              {/* Language Switcher */}
              <div className="flex items-center font-[family-name:var(--font-inter)] text-xs font-medium tracking-wider">
                <button
                  onClick={() => switchLocale('vi')}
                  className={`px-1.5 py-1 transition-colors duration-300 ${
                    locale === 'vi'
                      ? 'text-accent'
                      : scrolled
                        ? 'text-white/60 hover:text-accent'
                        : 'text-white/70 hover:text-accent'
                  }`}
                >
                  VI
                </button>
                <span
                  className={`text-[10px] ${
                    scrolled ? 'text-border-gold' : 'text-border-gold/60'
                  }`}
                >
                  |
                </span>
                <button
                  onClick={() => switchLocale('en')}
                  className={`px-1.5 py-1 transition-colors duration-300 ${
                    locale === 'en'
                      ? 'text-accent'
                      : scrolled
                        ? 'text-white/60 hover:text-accent'
                        : 'text-white/70 hover:text-accent'
                  }`}
                >
                  EN
                </button>
              </div>

              {/* Mobile Hamburger */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="relative flex h-10 w-10 flex-col items-center justify-center gap-1.5 xl:hidden"
                aria-label="Open menu"
              >
                <span
                  className={`block h-px w-6 transition-colors duration-300 ${
                    scrolled ? 'bg-white/90' : 'bg-white/90'
                  }`}
                />
                <span
                  className={`block h-px w-4 transition-colors duration-300 ${
                    scrolled ? 'bg-accent' : 'bg-accent/80'
                  }`}
                />
                <span
                  className={`block h-px w-6 transition-colors duration-300 ${
                    scrolled ? 'bg-white/90' : 'bg-white/90'
                  }`}
                />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Menu */}
      <MobileMenu
        isOpen={mobileMenuOpen}
        onClose={() => setMobileMenuOpen(false)}
        locale={locale}
        navItems={navItems}
      />
    </>
  );
}
