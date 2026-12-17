import { defineRouting } from 'next-intl/routing';

// Urdu (RTL) is the default locale (CLAUDE.md §3); English second.
export const routing = defineRouting({
  locales: ['ur', 'en'],
  defaultLocale: 'ur',
  localePrefix: 'always',
});

export type Locale = (typeof routing.locales)[number];

export function isRtl(locale: string): boolean {
  return locale === 'ur';
}
