'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { CheckboxField, Switch } from '@/components/ui/checkbox';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { toast } from '@/components/ui/toaster';
import { usePublicCities, useSavePlan, useSetCityRates, type AdminPlan } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { applyFieldErrors } from '@/lib/forms';

import { localName, toInt } from './helpers';

const int = (max: number) =>
  z.string().refine((v) => /^\d+$/.test(v.trim()) && Number(v) <= max, 'number');
const intOrEmpty = (max: number) =>
  z
    .string()
    .refine((v) => v.trim() === '' || (/^\d+$/.test(v.trim()) && Number(v) <= max), 'number');

const schema = z.object({
  code: z.string().trim().min(1, 'required').max(30, 'maxLength'),
  name: z.string().trim().min(1, 'required').max(60, 'maxLength'),
  ratePerSeat: int(1_000_000),
  maxSeats: intOrEmpty(100_000),
  minBillableSeats: int(10_000),
  trialDays: intOrEmpty(365),
  isActive: z.boolean(),
  reminders: z.boolean(),
  reports: z.boolean(),
  featured: z.boolean(),
  maxStaff: int(100),
  maxHostels: int(100),
});
type Values = z.infer<typeof schema>;

function toValues(p: AdminPlan | null): Values {
  return {
    code: p?.code ?? '',
    name: p?.name ?? '',
    ratePerSeat: p ? String(p.ratePerSeat) : '',
    maxSeats: p?.maxSeats === null || !p ? '' : String(p.maxSeats),
    minBillableSeats: p ? String(p.minBillableSeats) : '10',
    trialDays: p?.trialDays === null || !p ? '' : String(p.trialDays),
    isActive: p?.isActive ?? true,
    reminders: p?.features.reminders ?? true,
    reports: p?.features.reports ?? false,
    featured: p?.features.featured ?? false,
    maxStaff: p ? String(p.features.maxStaff) : '1',
    maxHostels: p ? String(p.features.maxHostels) : '2',
  };
}

type RateRow = { cityId: string; ratePerSeat: string };

/** City rates editor (PUT replaces the whole set, FR-99). */
function CityRates({ plan }: { plan: AdminPlan }) {
  const t = useTranslations('admin.plans');
  const locale = useLocale();
  const cities = usePublicCities();
  const save = useSetCityRates();
  const errorMessage = useErrorMessage();
  const [rows, setRows] = useState<RateRow[]>([]);

  useEffect(() => {
    setRows(plan.cityRates.map((r) => ({ cityId: r.cityId, ratePerSeat: String(r.ratePerSeat) })));
  }, [plan]);

  const valid = rows.every((r) => r.cityId && /^\d+$/.test(r.ratePerSeat.trim()));
  const used = new Set(rows.map((r) => r.cityId));

  return (
    <section className="flex flex-col gap-3 border-t border-border pt-5">
      <div>
        <h3 className="text-sm font-semibold">{t('cityRates')}</h3>
        <p className="mt-0.5 text-2xs text-muted">{t('cityRatesHint')}</p>
      </div>
      {save.error && <Alert tone="danger">{errorMessage(save.error)}</Alert>}
      {rows.length === 0 && <p className="text-sm text-muted">{t('noCityRates')}</p>}
      <ul className="flex flex-col gap-2">
        {rows.map((row, i) => (
          <li key={i} className="grid grid-cols-[minmax(0,1fr)_7rem_auto] items-end gap-2">
            <Select
              aria-label={t('city')}
              value={row.cityId}
              onChange={(e) =>
                setRows((rs) => rs.map((r, j) => (j === i ? { ...r, cityId: e.target.value } : r)))
              }
            >
              <option value="">{t('city')}</option>
              {cities.data?.map((c) => (
                <option key={c.id} value={c.id} disabled={used.has(c.id) && c.id !== row.cityId}>
                  {localName(c, locale)}
                </option>
              ))}
            </Select>
            <Input
              aria-label={t('rate')}
              numeric
              inputMode="numeric"
              value={row.ratePerSeat}
              onChange={(e) =>
                setRows((rs) =>
                  rs.map((r, j) => (j === i ? { ...r, ratePerSeat: e.target.value } : r)),
                )
              }
            />
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('removeRate')}
              onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}
            >
              <Trash2 />
            </Button>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          onClick={() =>
            setRows((rs) => [...rs, { cityId: '', ratePerSeat: String(plan.ratePerSeat) }])
          }
        >
          <Plus /> {t('addCityRate')}
        </Button>
        <Button
          size="sm"
          disabled={!valid}
          loading={save.isPending}
          onClick={() =>
            save.mutate(
              {
                id: plan.id,
                rates: rows.map((r) => ({ cityId: r.cityId, ratePerSeat: Number(r.ratePerSeat) })),
              },
              { onSuccess: () => toast.success(t('ratesSaved')) },
            )
          }
        >
          {t('saveRates')}
        </Button>
      </div>
    </section>
  );
}

/** Create / edit a subscription plan (FR-99). `plan === undefined` = closed, `null` = new. */
export function PlanSheet({
  plan,
  onClose,
}: {
  plan: AdminPlan | null | undefined;
  onClose: () => void;
}) {
  const t = useTranslations('admin.plans');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const save = useSavePlan();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: toValues(null) });
  const { errors } = form.formState;
  const editing = plan ?? null;

  useEffect(() => {
    if (plan === undefined) return;
    save.reset();
    form.reset(toValues(plan));
    // Reset only when another plan is opened, not when the list refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan === undefined ? 'closed' : (plan?.id ?? 'new')]);

  const onSubmit = form.handleSubmit((v) => {
    const common = {
      name: v.name,
      ratePerSeat: Number(v.ratePerSeat),
      maxSeats: toInt(v.maxSeats) ?? null,
      minBillableSeats: Number(v.minBillableSeats),
      trialDays: toInt(v.trialDays) ?? null,
      isActive: v.isActive,
      features: {
        reminders: v.reminders,
        reports: v.reports,
        featured: v.featured,
        maxStaff: Number(v.maxStaff),
        maxHostels: Number(v.maxHostels),
      },
    };
    save.mutate(
      editing
        ? { id: editing.id, body: common }
        : { body: { ...common, code: v.code.toUpperCase() } },
      {
        onSuccess: () => {
          toast.success(t('saved'));
          onClose();
        },
        onError: (e) =>
          applyFieldErrors(e, form.setError, [
            'code',
            'name',
            'ratePerSeat',
            'maxSeats',
            'minBillableSeats',
            'trialDays',
          ]),
      },
    );
  });

  return (
    <Sheet open={plan !== undefined} onOpenChange={(o) => !o && onClose()}>
      <SheetContent
        title={editing ? t('editTitle', { name: editing.name }) : t('createTitle')}
        closeLabel={tc('close')}
        className="w-[min(100vw-2.5rem,34rem)]"
        footer={
          <>
            <Button type="submit" form="plan-form" loading={save.isPending}>
              {tc('save')}
            </Button>
            <Button variant="secondary" onClick={onClose}>
              {tc('cancel')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-5 p-5">
          <form id="plan-form" noValidate onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            {save.error && !save.error.fieldErrors.length && (
              <Alert tone="danger" className="sm:col-span-2">
                {errorMessage(save.error)}
              </Alert>
            )}
            <Field label={t('code')} hint={t('codeHint')} error={fieldError(errors.code)} required>
              <Input
                {...form.register('code')}
                disabled={Boolean(editing)}
                dir="ltr"
                className="text-start uppercase"
              />
            </Field>
            <Field label={t('name')} error={fieldError(errors.name)} required>
              <Input {...form.register('name')} />
            </Field>
            <Field label={t('ratePerSeat')} error={fieldError(errors.ratePerSeat)} required>
              <Input {...form.register('ratePerSeat')} numeric inputMode="numeric" />
            </Field>
            <Field
              label={t('minBillableSeats')}
              error={fieldError(errors.minBillableSeats)}
              required
            >
              <Input {...form.register('minBillableSeats')} numeric inputMode="numeric" />
            </Field>
            <Field
              label={t('maxSeats')}
              hint={t('maxSeatsHint')}
              error={fieldError(errors.maxSeats)}
            >
              <Input {...form.register('maxSeats')} numeric inputMode="numeric" />
            </Field>
            <Field
              label={t('trialDays')}
              hint={t('trialDaysHint')}
              error={fieldError(errors.trialDays)}
            >
              <Input {...form.register('trialDays')} numeric inputMode="numeric" />
            </Field>

            <fieldset className="flex flex-col gap-3 sm:col-span-2">
              <legend className="mb-2 text-sm font-semibold">{t('features')}</legend>
              {(['reminders', 'reports', 'featured'] as const).map((f) => (
                <Controller
                  key={f}
                  control={form.control}
                  name={f}
                  render={({ field }) => (
                    <CheckboxField
                      label={t(f)}
                      checked={field.value}
                      onCheckedChange={(c) => field.onChange(c === true)}
                    />
                  )}
                />
              ))}
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t('maxStaff')} error={fieldError(errors.maxStaff)} required>
                  <Input {...form.register('maxStaff')} numeric inputMode="numeric" />
                </Field>
                <Field label={t('maxHostels')} error={fieldError(errors.maxHostels)} required>
                  <Input {...form.register('maxHostels')} numeric inputMode="numeric" />
                </Field>
              </div>
            </fieldset>

            <Controller
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <label className="flex items-center justify-between gap-3 rounded-[10px] border border-border p-3 text-sm font-medium sm:col-span-2">
                  {field.value ? t('active') : t('inactive')}
                  <Switch
                    checked={field.value}
                    onCheckedChange={field.onChange}
                    aria-label={t('active')}
                  />
                </label>
              )}
            />
          </form>

          {editing && <CityRates plan={editing} />}
        </div>
      </SheetContent>
    </Sheet>
  );
}
