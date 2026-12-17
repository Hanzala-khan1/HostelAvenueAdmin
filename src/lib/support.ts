import { env } from '@/config/env';

/** WhatsApp support link (FR-96); null when no number is configured. */
export function whatsappSupportUrl(text?: string): string | null {
  const digits = env.supportWhatsapp.replace(/\D/g, '');
  if (!digits) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
}
