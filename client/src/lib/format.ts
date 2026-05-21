import type { Lang } from '@/hooks/useLocale';

// Western digits in both locales; only thousand separator + percent symbol differ.
const localeMap: Record<Lang, string> = {
  en: 'en-US',
  ar: 'en-AE',
};

const numberCache = new Map<string, Intl.NumberFormat>();
const percentCache = new Map<string, Intl.NumberFormat>();

function getNumber(lang: Lang) {
  const k = localeMap[lang];
  let f = numberCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(k);
    numberCache.set(k, f);
  }
  return f;
}

function getPercent(lang: Lang) {
  const k = localeMap[lang];
  let f = percentCache.get(k);
  if (!f) {
    f = new Intl.NumberFormat(k, { style: 'percent', maximumFractionDigits: 1 });
    percentCache.set(k, f);
  }
  return f;
}

export function formatNumber(n: number, lang: Lang): string {
  return getNumber(lang).format(n);
}

export function formatPercent(n: number, lang: Lang): string {
  return getPercent(lang).format(n);
}
