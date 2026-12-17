'use client';

import { Check, Minus } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import {
  usePlanChange,
  usePlans,
  type Plan,
  type SubscriptionView,
} from '@/hooks/use-subscription';
import { useErrorMessage } from '@/hooks/use-error-message';
import { isApiError } from '@/lib/api/errors';
import { formatMoney, formatNumber } from '@/lib/format';
import { cn } from '@/lib/utils/cn';

function Feature({ on, label }: { on: boolean; label: string }) {
  return (
    <li
      className={cn('flex items-center gap-2 text-xs', on ? 'text-fg' : 'text-muted line-through')}
    >
      {on ? (
        <Check className="size-3.5 text-success" aria-hidden />
      ) : (
        <Minus className="size-3.5" aria-hidden />
      )}
      {label}
    </li>
  );
}

/** FR-99: plans with this hostel's rate; change applies from the next bill. */
export function PlansSection({
  hostelId,
  view,
  disabled,
}: {
  hostelId: string;
  view: SubscriptionView;
  disabled: boolean;
}) {
  const t = useTranslations('subscription');
  const tc = useTranslations('common');
  const plans = usePlans(hostelId);
  const change = usePlanChange(hostelId);
  const errorMessage = useErrorMessage();
  const [choosing, setChoosing] = useState<Plan | null>(null);

  return (
    <Card>
      <CardHeader title={t('plansTitle')} description={t('plansHint')} />
      <CardBody>
        {plans.isPending ? (
          <div className="grid gap-3 md:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-56" />
            ))}
          </div>
        ) : plans.data ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {plans.data.plans.map((plan) => {
              const current = plan.id === view.plan.id;
              const scheduled = plan.id === view.nextPlan?.id;
              return (
                <div
                  key={plan.id}
                  className={cn(
                    'flex flex-col gap-3 rounded-[var(--radius-card)] border p-4 transition-colors',
                    current || scheduled ? 'border-primary bg-primary-soft/30' : 'border-border',
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-semibold">{plan.name}</p>
                    {current && <Badge tone="primary">{t('current')}</Badge>}
                    {scheduled && <Badge tone="accent">{t('scheduled')}</Badge>}
                  </div>
                  <p className="num text-xl font-semibold">
                    {t('perSeat', { rate: formatMoney(plan.ratePerSeat) })}
                  </p>
                  <ul className="flex flex-col gap-1.5">
                    <Feature
                      on
                      label={
                        plan.maxSeats === null
                          ? t('unlimitedSeats')
                          : t('maxSeats', { count: formatNumber(plan.maxSeats) })
                      }
                    />
                    <Feature
                      on
                      label={t('minSeats', { count: formatNumber(plan.minBillableSeats) })}
                    />
                    <Feature on={plan.features.reminders} label={t('features.reminders')} />
                    <Feature on={plan.features.reports} label={t('features.reports')} />
                    <Feature on={plan.features.featured} label={t('features.featured')} />
                    <Feature
                      on={plan.features.maxStaff > 0}
                      label={t('features.maxStaff', { count: plan.features.maxStaff })}
                    />
                    <Feature
                      on
                      label={t('features.maxHostels', { count: plan.features.maxHostels })}
                    />
                  </ul>
                  <Button
                    className="mt-auto"
                    variant={current || scheduled ? 'secondary' : 'primary'}
                    disabled={disabled || scheduled || (current && !view.nextPlan)}
                    onClick={() => setChoosing(plan)}
                  >
                    {t('choose')}
                  </Button>
                </div>
              );
            })}
          </div>
        ) : null}
      </CardBody>
      {choosing && (
        <ConfirmDialog
          open
          onOpenChange={(o) => {
            if (!o) {
              setChoosing(null);
              change.reset();
            }
          }}
          tone="primary"
          title={t('confirmPlanTitle', { plan: choosing.name })}
          description={t('confirmPlanBody', {
            plan: choosing.name,
            rate: formatMoney(choosing.ratePerSeat),
          })}
          confirmLabel={t('choose')}
          cancelLabel={tc('cancel')}
          onConfirm={async () => {
            await change.mutateAsync(choosing.id, {
              onError: (e) => {
                if (isApiError(e, 'PLAN_SEAT_LIMIT')) {
                  const d = (e.details ?? {}) as { max?: number; current?: number };
                  toast.error(
                    t('seatLimit', {
                      plan: choosing.name,
                      max: d.max ?? 0,
                      current: d.current ?? 0,
                    }),
                  );
                } else {
                  toast.error(errorMessage(e));
                }
              },
            });
            toast.success(t('planChanged'));
          }}
        />
      )}
    </Card>
  );
}
