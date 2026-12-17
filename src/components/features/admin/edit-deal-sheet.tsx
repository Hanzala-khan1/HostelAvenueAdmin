'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { usePlans, useUpdateSubscription, type AdminSubscriptionRow } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import type { Schema } from '@/lib/api/types';
import { applyFieldErrors } from '@/lib/forms';

import { toInt } from './helpers';

const intOrEmpty = z.string().refine((v) => v.trim() === '' || /^\d+$/.test(v.trim()), 'number');

const schema = z.object({
  planId: z.string().min(1, 'required'),
  rateOverride: intOrEmpty,
  trialEndsAt: z.string(),
  graceDays: z.string().refine((v) => /^\d+$/.test(v.trim()) && Number(v) <= 60, 'number'),
});
type Values = z.infer<typeof schema>;

/** PATCH /admin/subscriptions/:id — founding-partner deals (FR-76). Sends only changed fields. */
export function EditDealSheet({
  subscription,
  onClose,
}: {
  subscription: AdminSubscriptionRow | null;
  onClose: () => void;
}) {
  const t = useTranslations('admin.subscriptions');
  const tp = useTranslations('admin.plans');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const plans = usePlans();
  const update = useUpdateSubscription();
  const form = useForm<Values>({ resolver: zodResolver(schema) });
  const { errors } = form.formState;

  useEffect(() => {
    if (!subscription) return;
    update.reset();
    form.reset({
      planId: subscription.plan.id,
      rateOverride: subscription.rateOverride === null ? '' : String(subscription.rateOverride),
      trialEndsAt: subscription.trialEndsAt ?? '',
      graceDays: String(subscription.graceDays),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subscription]);

  const onSubmit = form.handleSubmit((v) => {
    if (!subscription) return;
    const body: Schema<'UpdateAdminSubscriptionDto'> = {};
    if (v.planId !== subscription.plan.id) body.planId = v.planId;
    const rate = toInt(v.rateOverride) ?? null;
    if (rate !== subscription.rateOverride) body.rateOverride = rate;
    if (v.trialEndsAt && v.trialEndsAt !== (subscription.trialEndsAt ?? ''))
      body.trialEndsAt = v.trialEndsAt;
    const grace = toInt(v.graceDays);
    if (grace !== undefined && grace !== subscription.graceDays) body.graceDays = grace;
    if (Object.keys(body).length === 0) {
      onClose();
      return;
    }
    update.mutate(
      { id: subscription.id, body },
      {
        onSuccess: () => {
          toast.success(t('saved'));
          onClose();
        },
        onError: (e) =>
          applyFieldErrors(e, form.setError, [
            'planId',
            'rateOverride',
            'trialEndsAt',
            'graceDays',
          ]),
      },
    );
  });

  return (
    <Sheet open={subscription !== null} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        title={t('editTitle', { hostel: subscription?.hostel.name ?? '' })}
        description={t('editBody')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button type="submit" form="edit-deal" loading={update.isPending}>
              {tc('saveChanges')}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {tc('cancel')}
            </Button>
          </>
        }
      >
        <form id="edit-deal" noValidate onSubmit={onSubmit} className="flex flex-col gap-4 p-5">
          {update.error && !update.error.fieldErrors.length && (
            <Alert tone="danger">{errorMessage(update.error)}</Alert>
          )}
          <Field label={t('plan')} error={fieldError(errors.planId)} required>
            <Select {...form.register('planId')}>
              {plans.data?.map((p) => (
                <option
                  key={p.id}
                  value={p.id}
                  disabled={!p.isActive && p.id !== subscription?.plan.id}
                >
                  {p.name} ({p.code}){p.isActive ? '' : ` — ${tp('inactive')}`}
                </option>
              ))}
            </Select>
          </Field>
          <Field
            label={t('rateOverrideLabel')}
            hint={t('rateOverrideHint')}
            error={fieldError(errors.rateOverride)}
          >
            <Input {...form.register('rateOverride')} numeric inputMode="numeric" />
          </Field>
          <Field
            label={t('trialEndsAt')}
            hint={t('trialHint')}
            error={fieldError(errors.trialEndsAt)}
          >
            <Input {...form.register('trialEndsAt')} type="date" numeric />
          </Field>
          <Field label={t('graceDays')} hint="0–60" error={fieldError(errors.graceDays)} required>
            <Input {...form.register('graceDays')} numeric inputMode="numeric" />
          </Field>
        </form>
      </SheetContent>
    </Sheet>
  );
}
