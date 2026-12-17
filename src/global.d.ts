import type messages from './messages/en';
import type { routing } from './i18n/routing';

// Type-safe message keys: `en` is the reference; `ur` must have the same keys.
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
