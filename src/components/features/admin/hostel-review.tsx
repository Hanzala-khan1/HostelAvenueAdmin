'use client';

import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  LifeBuoy,
  MapPin,
  RotateCcw,
  Trash2,
  XCircle,
} from 'lucide-react';
import dynamic from 'next/dynamic';
import { useLocale, useTranslations } from 'next-intl';
import { useState, type ReactNode } from 'react';

import { hostelStatusTone, subscriptionStatusTone } from '@/components/layout/status-tones';
import { ErrorState } from '@/components/layout/states';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { PageHeader } from '@/components/ui/page-header';
import { PageSkeleton, Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { env } from '@/config/env';
import { useAdminHostel, useHostelAction } from '@/hooks/use-admin';
import { useStartSupport } from '@/hooks/use-hostel';
import { Link, useRouter } from '@/i18n/navigation';
import { formatDate, formatDateTime, formatNumber, formatPhone } from '@/lib/format';

// Read-only map (Leaflet loads only here, via dynamic import).
const LocationMap = dynamic(() => import('@/components/features/hostel/location-map'), {
  ssr: false,
  loading: () => <Skeleton className="h-full w-full rounded-none" />,
});

import { osmUrl } from './helpers';
import { ReasonConfirm } from './reason-confirm';

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[minmax(7rem,38%)_1fr] gap-3 py-2 text-sm">
      <dt className="text-muted">{label}</dt>
      <dd className="min-w-0 break-words text-fg">{children}</dd>
    </div>
  );
}

type Dialog = 'approve' | 'reject' | 'remove' | 'restore' | null;

export function HostelReview({ id }: { id: string }) {
  const t = useTranslations('admin.hostels');
  const ts = useTranslations('shell');
  const tc = useTranslations('common');
  const locale = useLocale();
  const router = useRouter();
  const hostel = useAdminHostel(id);
  const action = useHostelAction(id);
  const support = useStartSupport();
  const [dialog, setDialog] = useState<Dialog>(null);

  const back = (
    <Link
      href="/admin/hostels"
      className="inline-flex items-center gap-1 text-sm text-muted hover:text-fg"
    >
      <ArrowLeft className="size-4 rtl:rotate-180" /> {t('back')}
    </Link>
  );

  if (hostel.isPending) return <PageSkeleton rows={6} />;
  if (hostel.isError) {
    return (
      <>
        {back}
        <div className="grid place-items-center py-12">
          <ErrorState
            error={hostel.error}
            onRetry={() => void hostel.refetch()}
            homeHref="/admin/hostels"
          />
        </div>
      </>
    );
  }

  const h = hostel.data;
  const sub = h.subscription;
  const name = h.name;
  const run = (a: 'approve' | 'restore', done: string) => async () => {
    await action.mutateAsync({ action: a });
    toast.success(done);
  };

  return (
    <>
      <PageHeader
        back={back}
        title={name}
        description={
          <span className="flex flex-wrap items-center gap-1.5">
            <Badge dot tone={hostelStatusTone(h.status)}>
              {ts(`hostelStatus.${h.status}`)}
            </Badge>
            {h.status === 'ACTIVE' && (
              <Badge tone={h.listingVisible ? 'primary' : 'neutral'}>
                {h.listingVisible ? t('listed') : t('hidden')}
              </Badge>
            )}
            <Badge tone={h.verificationStatus === 'VERIFIED' ? 'success' : 'neutral'}>
              {t(`verification.${h.verificationStatus}`)}
            </Badge>
            <Badge>{t(`genders.${h.genderType}`)}</Badge>
          </span>
        }
        actions={
          <>
            {h.status === 'PENDING_APPROVAL' && (
              <>
                <Button onClick={() => setDialog('approve')}>
                  <CheckCircle2 /> {t('approve')}
                </Button>
                <Button variant="secondary" onClick={() => setDialog('reject')}>
                  <XCircle /> {t('reject')}
                </Button>
              </>
            )}
            {h.status === 'REMOVED' ? (
              <Button variant="secondary" onClick={() => setDialog('restore')}>
                <RotateCcw /> {t('restore')}
              </Button>
            ) : (
              <Button variant="danger-soft" onClick={() => setDialog('remove')}>
                <Trash2 /> {t('remove')}
              </Button>
            )}
            <Button
              variant="soft"
              loading={support.isPending}
              onClick={() =>
                support.mutate(id, {
                  onSuccess: () => {
                    toast.success(t('supportStarted'));
                    router.push(`/hostels/${id}`);
                  },
                })
              }
            >
              <LifeBuoy /> {t('supportMode')}
            </Button>
          </>
        }
      />

      {h.status === 'REMOVED' && h.removedReason && (
        <Alert tone="danger" title={t('removedReason')} className="mb-4">
          {h.removedReason}
        </Alert>
      )}

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title={t('profile')} />
            <CardBody className="py-2">
              <dl className="divide-y divide-border">
                <Row label={t('address')}>
                  {h.address}
                  <span className="block text-2xs text-muted">
                    {h.area}, {h.city}
                  </span>
                </Row>
                <Row label={t('contactPhone')}>
                  <span className="num">{formatPhone(h.contactPhone)}</span>
                </Row>
                <Row label={t('whatsapp')}>
                  <span className="num">{formatPhone(h.whatsappNumber)}</span>
                </Row>
                <Row label={t('description')}>{h.description || '—'}</Row>
                <Row label={t('notes')}>
                  <span className="whitespace-pre-line">{h.notesForStudents || '—'}</span>
                </Row>
                <Row label={t('publicLink')}>
                  <a
                    href={h.shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    dir="ltr"
                    className="num inline-flex items-center gap-1 text-primary-text hover:underline"
                  >
                    {h.shareUrl.replace(/^https?:\/\//, '')} <ExternalLink className="size-3.5" />
                  </a>
                </Row>
                {h.approvedAt && (
                  <Row label={t('approvedAt')}>
                    <span className="num">{formatDateTime(h.approvedAt, locale)}</span>
                  </Row>
                )}
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('photos')} />
            <CardBody>
              {h.photos.length === 0 ? (
                <p className="text-sm text-muted">{t('noPhotos')}</p>
              ) : (
                <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {h.photos.map((p) => (
                    <li
                      key={p.url}
                      className="overflow-hidden rounded-[10px] border border-border bg-surface-2"
                    >
                      <a href={p.url} target="_blank" rel="noreferrer">
                        {/* Remote CDN photos of any size; next/image would need the bucket domain configured. */}
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={p.url}
                          alt={p.caption ?? name}
                          width={p.width}
                          height={p.height}
                          loading="lazy"
                          className="aspect-[4/3] w-full object-cover transition-transform duration-200 hover:scale-[1.02]"
                        />
                      </a>
                      {p.caption && (
                        <p className="truncate px-2 py-1 text-2xs text-muted">{p.caption}</p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('facilities')} />
            <CardBody>
              {h.facilities.length === 0 ? (
                <p className="text-sm text-muted">{t('noFacilities')}</p>
              ) : (
                <ul className="flex flex-wrap gap-1.5">
                  {h.facilities.map((f) => (
                    <li key={f.code}>
                      <Badge tone="primary">{f.nameEn}</Badge>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <Card>
            <CardHeader title={t('owner')} />
            <CardBody className="py-2">
              <dl className="divide-y divide-border">
                <Row label={tc('name')}>{h.owner.name}</Row>
                <Row label={tc('phone')}>
                  <span className="num">{formatPhone(h.owner.phone)}</span>
                </Row>
                <Row label={tc('email')}>
                  <span dir="ltr">{h.owner.email ?? '—'}</span>
                </Row>
                <Row label={tc('status')}>
                  <Badge tone={h.owner.isActive ? 'success' : 'danger'}>
                    {h.owner.isActive ? t('ownerActive') : t('ownerDisabled')}
                  </Badge>
                </Row>
              </dl>
            </CardBody>
          </Card>

          <Card>
            <CardHeader title={t('stats')} />
            <CardBody className="py-2">
              <dl className="divide-y divide-border">
                <Row label={t('seatsTotal')}>
                  <span className="num">{formatNumber(h.seats.total)}</span>
                </Row>
                <Row label={t('seatsAvailable')}>
                  <span className="num">{formatNumber(h.seats.available)}</span>
                </Row>
                <Row label={t('rooms')}>
                  <span className="num">{formatNumber(h.roomCount)}</span>
                </Row>
                <Row label={t('availabilityUpdated')}>
                  <span className="num">{formatDateTime(h.availabilityUpdatedAt, locale)}</span>
                </Row>
              </dl>
            </CardBody>
          </Card>

          {sub && (
            <Card>
              <CardHeader title={t('subscription')} />
              <CardBody className="py-2">
                <dl className="divide-y divide-border">
                  <Row label={tc('status')}>
                    <Badge tone={subscriptionStatusTone(sub.status)}>
                      {ts(`subscriptionStatus.${sub.status}`)}
                    </Badge>
                  </Row>
                  {sub.trialEndsAt && (
                    <Row label={t('trialEnds')}>
                      <span className="num">{formatDate(sub.trialEndsAt, locale)}</span>
                    </Row>
                  )}
                  {sub.readOnlySince && (
                    <Row label={t('readOnlySince')}>
                      <span className="num">{formatDate(sub.readOnlySince, locale)}</span>
                    </Row>
                  )}
                </dl>
              </CardBody>
            </Card>
          )}

          <Card>
            <CardHeader title={t('location')} />
            <CardBody>
              {h.lat === null || h.lng === null ? (
                <p className="text-sm text-muted">{t('noLocation')}</p>
              ) : (
                <div className="flex flex-col gap-2">
                  <div className="h-56 overflow-hidden rounded-[var(--radius-control)] border border-border">
                    <LocationMap
                      center={{ lat: h.lat, lng: h.lng }}
                      value={{ lat: h.lat, lng: h.lng }}
                      flyTarget={null}
                      onChange={() => undefined}
                      tileUrl={env.mapTileUrl}
                      label={t('location')}
                      disabled
                    />
                  </div>
                  <p className="num flex items-center gap-1.5 text-sm">
                    <MapPin className="size-4 text-primary-text" aria-hidden />
                    {h.lat.toFixed(5)}, {h.lng.toFixed(5)}
                  </p>
                  <Button asChild variant="secondary" size="sm" className="self-start">
                    <a href={osmUrl(h.lat, h.lng)} target="_blank" rel="noreferrer">
                      <ExternalLink /> {t('openMap')}
                    </a>
                  </Button>
                </div>
              )}
            </CardBody>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        open={dialog === 'approve'}
        onOpenChange={(o) => !o && setDialog(null)}
        tone="primary"
        title={t('approveTitle', { name })}
        description={t('approveBody')}
        confirmLabel={t('approve')}
        cancelLabel={tc('cancel')}
        onConfirm={run('approve', t('approved'))}
      />
      <ConfirmDialog
        open={dialog === 'restore'}
        onOpenChange={(o) => !o && setDialog(null)}
        tone="primary"
        title={t('restoreTitle', { name })}
        description={t('restoreBody')}
        confirmLabel={t('restore')}
        cancelLabel={tc('cancel')}
        onConfirm={run('restore', t('restored'))}
      />
      <ReasonConfirm
        open={dialog === 'reject'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t('rejectTitle', { name })}
        description={t('rejectBody')}
        confirmLabel={t('reject')}
        onConfirm={async (reason) => {
          await action.mutateAsync({ action: 'reject', reason });
          toast.success(t('rejected'));
        }}
      />
      <ReasonConfirm
        open={dialog === 'remove'}
        onOpenChange={(o) => !o && setDialog(null)}
        title={t('removeTitle', { name })}
        description={t('removeBody')}
        confirmLabel={t('remove')}
        onConfirm={async (reason) => {
          await action.mutateAsync({ action: 'remove', reason });
          toast.success(t('removed'));
        }}
      />
    </>
  );
}
