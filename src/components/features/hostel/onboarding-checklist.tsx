'use client';

import { CheckCircle2, ChevronRight, Circle, Send } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useHostel, useOnboarding, useSubmitHostel, useWriteAccess } from '@/hooks/use-hostel';
import { Link } from '@/i18n/navigation';
import type { OnboardingResponse } from '@/lib/api/types';
import { cn } from '@/lib/utils/cn';

type Step = OnboardingResponse['steps'][number]['step'];

/** Where each onboarding step is done (FR-6 checklist). */
function stepHref(base: string, step: Step): string {
  switch (step) {
    case 'PROFILE':
      return `${base}/profile`;
    case 'LOCATION':
      return `${base}/profile?tab=location`;
    case 'FACILITIES':
      return `${base}/profile?tab=facilities`;
    case 'PHOTOS':
      return `${base}/profile?tab=photos`;
    case 'RENT_LIST':
      return `${base}/rooms?tab=rates`;
    case 'ROOMS':
      return `${base}/rooms`;
  }
}

export function OnboardingChecklist() {
  const t = useTranslations('hostel.onboarding');
  const tc = useTranslations('common');
  const { hostelId, isOwner } = useHostel();
  const onboarding = useOnboarding(hostelId);
  const submit = useSubmitHostel(hostelId);
  const write = useWriteAccess('HOSTEL_PROFILE_WRITE');
  const [confirm, setConfirm] = useState(false);
  const base = `/hostels/${hostelId}`;

  if (onboarding.isPending) return <Skeleton className="h-72 w-full" />;
  if (onboarding.isError) return null;
  const o = onboarding.data;
  if (o.status === 'ACTIVE' || o.status === 'REMOVED') return null;

  const done = o.steps.filter((s) => s.done).length;
  const pct = Math.round((done / Math.max(o.steps.length, 1)) * 100);

  return (
    <Card className="overflow-hidden">
      <CardHeader
        title={o.status === 'PENDING_APPROVAL' ? t('pendingTitle') : t('title')}
        description={o.status === 'PENDING_APPROVAL' ? t('pendingBody') : t('subtitle')}
        actions={<span className="num text-sm font-semibold text-primary-text">{pct}%</span>}
      />
      <div className="h-1.5 bg-surface-2" aria-hidden>
        <div
          className="h-full bg-primary transition-[width] duration-200"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="sr-only">{t('progress', { done, total: o.steps.length })}</p>
      <ol className="divide-y divide-border">
        {o.steps.map((s) => (
          <li key={s.step}>
            <Link
              href={stepHref(base, s.step)}
              className="flex items-center gap-3 px-4 py-3 transition-colors hover:bg-surface-2 sm:px-5"
            >
              {s.done ? (
                <CheckCircle2 className="size-5 shrink-0 text-success" aria-label={t('stepDone')} />
              ) : (
                <Circle className="size-5 shrink-0 text-border-strong" aria-label={t('stepTodo')} />
              )}
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block text-sm font-medium',
                    s.done && 'text-muted line-through decoration-border-strong',
                  )}
                >
                  {t(`steps.${s.step}.title`)}
                </span>
                <span className="block text-2xs text-muted">{t(`steps.${s.step}.hint`)}</span>
              </span>
              {s.requiredForSubmit && !s.done && <Badge tone="warning">{tc('required')}</Badge>}
              <ChevronRight className="size-4 shrink-0 text-muted rtl:rotate-180" aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
      {o.status === 'DRAFT' && isOwner && (
        <div className="flex flex-col gap-3 border-t border-border p-4 sm:px-5">
          {o.missingForSubmit.length > 0 ? (
            <Alert tone="warning" title={t('missingTitle')}>
              <ul className="mt-1 list-inside list-disc">
                {o.missingForSubmit.map((m) => (
                  <li key={m}>{t(`missing.${m}`)}</li>
                ))}
              </ul>
            </Alert>
          ) : (
            <p className="text-sm text-muted">{t('submitHint')}</p>
          )}
          <Button
            className="self-start"
            disabled={!o.canSubmit || write.disabled}
            title={write.reason ? tc(write.reason) : undefined}
            onClick={() => setConfirm(true)}
          >
            <Send className="rtl:-scale-x-100" /> {t('submit')}
          </Button>
        </div>
      )}
      <ConfirmDialog
        open={confirm}
        onOpenChange={setConfirm}
        tone="primary"
        title={t('submitConfirmTitle')}
        description={t('submitConfirmBody')}
        confirmLabel={t('submit')}
        cancelLabel={tc('cancel')}
        onConfirm={() =>
          submit.mutateAsync().then(() => {
            toast.success(t('submittedToast'));
          })
        }
      />
    </Card>
  );
}
