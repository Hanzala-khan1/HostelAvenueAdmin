import { z } from 'zod';

// The ONLY place that reads process.env (TECH_STACK §13.7).
// NEXT_PUBLIC_* values are inlined at build time, so each one is referenced explicitly.

const publicSchema = z.object({
  NEXT_PUBLIC_API_URL: z
    .url()
    .describe('API origin, e.g. http://localhost:4000 (load balancer, never one instance)'),
  NEXT_PUBLIC_SITE_URL: z.url().describe('Public website (finder) origin — used for share links'),
  NEXT_PUBLIC_SUPPORT_WHATSAPP: z.string().default(''),
  NEXT_PUBLIC_TERMS_VERSION: z
    .string()
    .min(1)
    .default('1')
    .describe('Must match the API TERMS_VERSION'),
  NEXT_PUBLIC_MAP_TILE_URL: z
    .string()
    .min(1)
    .default('https://tile.openstreetmap.org/{z}/{x}/{y}.png')
    .describe('Map tile server (Leaflet); OSM by default, swap for a paid provider at scale'),
});

const parsed = publicSchema.safeParse({
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL,
  NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
  NEXT_PUBLIC_SUPPORT_WHATSAPP: process.env.NEXT_PUBLIC_SUPPORT_WHATSAPP,
  NEXT_PUBLIC_TERMS_VERSION: process.env.NEXT_PUBLIC_TERMS_VERSION,
  NEXT_PUBLIC_MAP_TILE_URL: process.env.NEXT_PUBLIC_MAP_TILE_URL || undefined,
});

if (!parsed.success) {
  throw new Error(`Invalid environment variables:\n${z.prettifyError(parsed.error)}`);
}

const API_PREFIX = '/api/v1';

export const env = {
  apiBaseUrl: `${parsed.data.NEXT_PUBLIC_API_URL.replace(/\/$/, '')}${API_PREFIX}`,
  siteUrl: parsed.data.NEXT_PUBLIC_SITE_URL.replace(/\/$/, ''),
  supportWhatsapp: parsed.data.NEXT_PUBLIC_SUPPORT_WHATSAPP,
  termsVersion: parsed.data.NEXT_PUBLIC_TERMS_VERSION,
  mapTileUrl: parsed.data.NEXT_PUBLIC_MAP_TILE_URL,
} as const;
