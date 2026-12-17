import type { MetadataRoute } from 'next';

import { routing } from '@/i18n/routing';

/** Installable on a phone home screen (owners and wardens use the dashboard mostly on mobile). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Hostel Avenue Dashboard',
    short_name: 'Hostel Avenue',
    description: 'Seats, residents and rent for hostel owners and wardens.',
    start_url: `/${routing.defaultLocale}`,
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#F8F6F0',
    theme_color: '#101C2C',
    lang: routing.defaultLocale,
    dir: 'rtl',
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' },
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
