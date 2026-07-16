import { getTranslations } from 'next-intl/server';
import { Link } from '@/i18n/navigation';
import Button from '@/components/ui/Button';

// Dark (bg-primary) background: the fixed header is styled for dark heroes
// (white nav text), so a light 404 page rendered it white-on-white/invisible.
export default async function NotFound() {
  const t = await getTranslations('notFound');

  return (
    <div className="min-h-screen flex items-center justify-center bg-primary">
      <div className="text-center max-w-md px-6">
        <p className="text-sm uppercase tracking-[0.2em] text-accent font-medium mb-4">
          {t('label')}
        </p>
        <h1 className="font-heading text-4xl md:text-5xl font-semibold text-white mb-4">
          {t('title')}
        </h1>
        <div className="w-16 h-px bg-accent mx-auto mb-6" />
        <p className="text-white/70 mb-8">
          {t('description')}
        </p>
        <Link href="/">
          <Button variant="outline">{t('returnHome')}</Button>
        </Link>
      </div>
    </div>
  );
}
