import { useCallback } from 'react';
import en from '@/i18n/en.json';
import ar from '@/i18n/ar.json';
import { useLocale, type Lang } from './useLocale';

const dicts: Record<Lang, Record<string, string>> = { en, ar };

export function useT() {
  const { lang } = useLocale();
  return useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const raw = dicts[lang][key] ?? key;
      if (!vars) return raw;
      return raw.replace(/\{(\w+)\}/g, (_, k: string) => String(vars[k] ?? ''));
    },
    [lang],
  );
}
