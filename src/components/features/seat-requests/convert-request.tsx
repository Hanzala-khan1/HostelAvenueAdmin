'use client';

import { ArrowLeft } from 'lucide-react';
import { useTranslations } from 'next-intl';

import { ResidentForm } from '@/components/features/residents/resident-form';
import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { useHostel } from '@/hooks/use-hostel';
import { useSeatRequest } from '@/hooks/use-seat-requests';
import { Link } from '@/i18n/navigation';

/** FR-101 "Add as resident": the add-resident form pre-filled from an accepted request. */
export function ConvertRequest({ requestId }: { requestId: string }) {
  const t = useTranslations('seatRequests');
  const tc = useTranslations('common');
  const { hostelId } = useHostel();
  const request = useSeatRequest(hostelId, requestId);
  const r = request.data;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={r ? t('convertTitle', { name: r.student.name }) : t('addAsResident')}
        description={
          r ? t('convertSubtitle', { room: r.seat.roomNumber, seat: r.seat.label }) : undefined
        }
        back={
          <Link
            href={`/hostels/${hostelId}/seat-requests?status=ACCEPTED`}
            className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" /> {tc('back')}
          </Link>
        }
      />
      {request.isError ? (
        <div className="grid place-items-center py-10">
          <ErrorState error={request.error} onRetry={() => void request.refetch()} />
        </div>
      ) : !r ? (
        <Skeleton className="h-96" />
      ) : r.status !== 'ACCEPTED' || !r.residentPrefill ? (
        <Alert tone="warning">{t('convertNotAccepted')}</Alert>
      ) : (
        <ResidentForm fromRequest={r} />
      )}
    </div>
  );
}
