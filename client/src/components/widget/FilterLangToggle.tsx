import { memo } from 'react';
import { Button } from '@/components/ui/button';
import { useT } from '@/hooks/useT';
import { useLocale } from '@/hooks/useLocale';

export const FilterLangToggle = memo(function FilterLangToggle() {
  const t = useT();
  const { lang, setLang } = useLocale();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLang(lang === 'en' ? 'ar' : 'en')}
    >
      {t('lang.toggle')}
    </Button>
  );
});
