'use client';

import { useTranslations } from 'next-intl';

import { Badge, type BadgeTone } from '@/components/ui/badge';
import type { ResidentStatus } from '@/hooks/use-residents';

const TONES: Record<ResidentStatus, BadgeTone> = {
  ACTIVE: 'success',
  NOTICE_GIVEN: 'warning',
  CHECKED_OUT: 'neutral',
};

export function ResidentStatusBadge({ status }: { status: ResidentStatus }) {
  const t = useTranslations('residents');
  return (
    <Badge tone={TONES[status]} dot>
      {t(`status.${status}`)}
    </Badge>
  );
}

export function SeatName({ roomNumber, label }: { roomNumber: string; label: string }) {
  return (
    <span className="num">
      {roomNumber}-{label}
    </span>
  );
}

/** CNIC input mask `#####-#######-#` (display help only; the API validates). */
export function maskCnic(raw: string): string {
  const d = raw.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

export const CNIC_PATTERN = /^\d{5}-\d{7}-\d$/;
