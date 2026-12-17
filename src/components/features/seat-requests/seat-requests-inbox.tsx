'use client';

import {
  CalendarDays,
  Check,
  Inbox,
  MessageCircle,
  Phone,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';

import { ErrorState } from '@/components/layout/states';
import { Badge, type BadgeTone } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { LoadMore } from '@/components/ui/load-more';
import { PageHeader } from '@/components/ui/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useWriteAccess } from '@/hooks/use-hostel';
import {
  useAcceptSeatRequest,
  useDeleteSeatRequest,
  useRejectSeatRequest,
  useSeatRequests,
} from '@/hooks/use-seat-requests';
import { Link, usePathname, useRouter } from '@/i18n/navigation';
import type { HostelSeatRequest, SeatRequestStatus } from '@/lib/api/types';
import { formatDate, formatPhone, formatRelative } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

const FILTERS = ['PENDING', 'ACCEPTED', 'ALL'] as const;
type Filter = (typeof FILTERS)[number];

const TONE: Record<SeatRequestStatus, BadgeTone> = {
  PENDING: 'accent',
  ACCEPTED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
  CONVERTED: 'primary',
};

/** Statuses the API allows to soft-delete (not PENDING / CONVERTED). */
const REMOVABLE: SeatRequestStatus[] = ['ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'];

type Pending = { kind: 'reject' | 'remove'; request: HostelSeatRequest } | null;

/** FR-101: the hostel's seat-request inbox. */
export function SeatRequestsInbox() {
  const t = useTranslations('seatRequests');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const raw = params.get('status');
  const filter: Filter = (FILTERS as readonly string[]).includes(raw ?? '')
    ? (raw as Filter)
    : 'PENDING';
  const list = useSeatRequests(hostelId, filter === 'ALL' ? undefined : filter);

  const accept = useAcceptSeatRequest(hostelId);
  const reject = useRejectSeatRequest(hostelId);
  const remove = useDeleteSeatRequest(hostelId);
  const [pending, setPending] = useState<Pending>(null);
  const [reason, setReason] = useState('');

  function setFilter(f: Filter) {
    router.replace(f === 'PENDING' ? pathname : `${pathname}?status=${f}`, { scroll: false });
  }

  const target = pending?.request;
  const vars = target && {
    name: target.student.name,
    room: target.seat.roomNumber,
    seat: target.seat.label,
  };

  return (
    <>
      <PageHeader title={t('title')} description={t('subtitle')} />

      <div
        role="group"
        aria-label={t('filters.label')}
        className="mb-4 inline-flex rounded-[10px] border border-border bg-surface p-1"
      >
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            aria-pressed={filter === f}
            onClick={() => setFilter(f)}
            className={cn(
              'min-h-9 rounded-[8px] px-3.5 text-sm font-medium transition-colors duration-150',
              filter === f ? 'bg-primary text-primary-fg' : 'text-muted hover:text-fg',
            )}
          >
            {t(`filters.${f}`)}
          </button>
        ))}
      </div>

      {list.isError ? (
        <div className="grid place-items-center py-10">
          <ErrorState error={list.error} onRetry={() => void list.refetch()} />
        </div>
      ) : list.isPending ? (
        <div className="flex flex-col gap-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : list.rows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title={t('empty')}
          description={filter === 'PENDING' ? t('emptyHint') : t('emptyFiltered')}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <ul className="flex flex-col gap-3">
            {list.rows.map((r) => (
              <li key={r.id}>
                <RequestCard
                  request={r}
                  accepting={accept.isPending && accept.variables === r.id}
                  onAccept={() =>
                    accept.mutate(r.id, {
                      onSuccess: () => toast.success(t('accepted', { name: r.student.name })),
                      onError: (e) => toast.error(errorMessage(e)),
                    })
                  }
                  onReject={() => {
                    setReason('');
                    setPending({ kind: 'reject', request: r });
                  }}
                  onRemove={() => setPending({ kind: 'remove', request: r })}
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-center">
            <LoadMore
              hasNextPage={list.hasNextPage}
              isFetchingNextPage={list.isFetchingNextPage}
              fetchNextPage={list.fetchNextPage}
              label={t('loadMore')}
            />
          </div>
        </div>
      )}

      <ConfirmDialog
        open={pending?.kind === 'reject'}
        onOpenChange={(o) => !o && setPending(null)}
        title={vars ? t('rejectTitle', vars) : ''}
        description={vars ? t('rejectBody', vars) : ''}
        confirmLabel={t('reject')}
        cancelLabel={tc('cancel')}
        onConfirm={async () => {
          if (!target) return;
          try {
            await reject.mutateAsync({ id: target.id, reason: reason.trim() || undefined });
            toast.success(t('rejected'));
          } catch (e) {
            toast.error(errorMessage(e));
            throw e;
          }
        }}
      >
        <Field label={t('rejectReason')}>
          <Textarea
            rows={2}
            maxLength={300}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
        </Field>
      </ConfirmDialog>

      <ConfirmDialog
        open={pending?.kind === 'remove'}
        onOpenChange={(o) => !o && setPending(null)}
        title={t('removeTitle')}
        description={
          vars ? t(target?.status === 'ACCEPTED' ? 'removeBodyAccepted' : 'removeBody', vars) : ''
        }
        confirmLabel={t('remove')}
        cancelLabel={tc('cancel')}
        onConfirm={async () => {
          if (!target) return;
          try {
            await remove.mutateAsync(target.id);
            toast.success(t('removed'));
          } catch (e) {
            toast.error(errorMessage(e));
            throw e;
          }
        }}
      />
    </>
  );
}

function RequestCard({
  request: r,
  accepting,
  onAccept,
  onReject,
  onRemove,
}: {
  request: HostelSeatRequest;
  accepting: boolean;
  onAccept: () => void;
  onReject: () => void;
  onRemove: () => void;
}) {
  const t = useTranslations('seatRequests');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const write = useWriteAccess('SEAT_REQUESTS_WRITE');
  const canConvert = !useWriteAccess('RESIDENTS_WRITE').disabled && !write.disabled;
  const s = r.student;
  const details = [
    s.gender && t(`gender.${s.gender}`),
    s.occupation && t(`occupation.${s.occupation}`),
    s.organizationName,
    s.organizationLocation,
  ].filter(Boolean);
  const phone = s.phone ? s.phone.replace(/\D/g, '') : null;

  return (
    <Card className={cn('p-4 sm:p-5', !r.readAt && r.status === 'PENDING' && 'border-accent/60')}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2 font-semibold text-fg">
            {s.accountDeleted ? t('accountDeleted') : s.name}
            <Badge tone={TONE[r.status]} dot>
              {t(`status.${r.status}`)}
            </Badge>
          </p>
          {details.length > 0 && <p className="mt-0.5 text-sm text-muted">{details.join(' · ')}</p>}
        </div>
        <span className="text-sm font-semibold text-heading">
          {t.rich('seat', {
            room: r.seat.roomNumber,
            seat: r.seat.label,
            n: (chunks) => <span className="num">{chunks}</span>,
          })}
        </span>
      </div>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-2xs text-muted">
        <span className="inline-flex items-center gap-1">
          <CalendarDays className="size-3.5" aria-hidden />
          {t('moveIn', { date: formatDate(r.moveInDate, locale) })}
        </span>
        <span>{t('requested', { time: formatRelative(r.createdAt, locale) })}</span>
        {r.status === 'PENDING' && (
          <span>{t('expires', { time: formatRelative(r.expiresAt, locale) })}</span>
        )}
      </p>

      {r.message && (
        <blockquote className="mt-3 rounded-[10px] bg-surface-2 px-3 py-2 text-sm text-fg">
          <span className="sr-only">{t('message')}: </span>
          {/* The student's own words: their language decides the direction. */}
          <span dir="auto" className="block text-start">
            {r.message}
          </span>
        </blockquote>
      )}
      {r.rejectReason && (
        <p className="mt-2 text-2xs text-muted">
          {t.rich('rejectReasonShown', {
            reason: r.rejectReason,
            b: (chunks) => <bdi>{chunks}</bdi>,
          })}
        </p>
      )}

      {(r.status === 'PENDING' || r.status === 'ACCEPTED' || REMOVABLE.includes(r.status)) && (
        <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
          {r.status === 'ACCEPTED' &&
            (phone ? (
              <>
                <Button asChild size="sm" variant="secondary">
                  <a href={`tel:${s.phone}`}>
                    <Phone /> {t('call')} <span className="num">{formatPhone(s.phone)}</span>
                  </a>
                </Button>
                <Button asChild size="sm" variant="secondary">
                  <a href={`https://wa.me/${phone}`} target="_blank" rel="noreferrer">
                    <MessageCircle /> {t('whatsapp')}
                  </a>
                </Button>
              </>
            ) : null)}
          {r.status === 'PENDING' && (
            <span className="text-2xs text-muted">{t('phoneHidden')}</span>
          )}
          <span className="flex-1" />
          {r.status === 'PENDING' && (
            <>
              <Button size="sm" variant="ghost" disabled={write.disabled} onClick={onReject}>
                <X /> {t('reject')}
              </Button>
              <Button size="sm" disabled={write.disabled} loading={accepting} onClick={onAccept}>
                <Check /> {t('accept')}
              </Button>
            </>
          )}
          {r.status === 'ACCEPTED' && (
            <Button size="sm" variant="ghost" disabled={write.disabled} onClick={onReject}>
              <X /> {t('reject')}
            </Button>
          )}
          {REMOVABLE.includes(r.status) && (
            <Button size="sm" variant="ghost" disabled={write.disabled} onClick={onRemove}>
              <Trash2 /> {t('remove')}
            </Button>
          )}
          {r.status === 'ACCEPTED' && canConvert && (
            <Button asChild size="sm">
              <Link href={`/hostels/${hostelId}/seat-requests/${r.id}/add-resident`}>
                <UserPlus /> {t('addAsResident')}
              </Link>
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
