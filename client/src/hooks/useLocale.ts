import { useEffect } from 'react';
import { useQueryState, parseAsStringLiteral } from 'nuqs';

export const LANGS = ['en', 'ar'] as const;
export type Lang = (typeof LANGS)[number];

export function useLocale() {
  const [lang, setLang] = useQueryState(
    'lang',
    parseAsStringLiteral(LANGS)
      .withDefault('en')
      .withOptions({ history: 'push', clearOnDefault: true }),
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  return {
    lang,
    setLang,
    dir: (lang === 'ar' ? 'rtl' : 'ltr') as 'rtl' | 'ltr',
  };
}
