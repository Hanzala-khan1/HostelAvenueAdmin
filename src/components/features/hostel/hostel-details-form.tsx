'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { useFieldError } from '@/hooks/use-field-error';
import { localName, useAreas, useCities } from '@/hooks/use-master-data';
import type { HostelResponse } from '@/lib/api/types';
import { phoneField, requiredText } from '@/lib/validation/common';

const optionalPhone = z
  .string()
  .trim()
  .refine((v) => v === '' || phoneField.safeParse(v).success, 'phone');

export const hostelDetailsSchema = z.object({
  name: requiredText(120).refine((v) => v.length >= 2, 'required'),
  genderType: z.enum(['BOYS', 'GIRLS'], { message: 'required' }),
  cityId: z.string().min(1, 'required'),
  areaId: z.string().min(1, 'required'),
  address: requiredText(500).refine((v) => v.length >= 5, 'required'),
  description: z.string().trim().max(2000, 'maxLength'),
  contactPhone: phoneField,
  whatsappNumber: optionalPhone,
});
export type HostelDetailsValues = z.infer<typeof hostelDetailsSchema>;
export const HOSTEL_DETAIL_FIELDS = [
  'name',
  'genderType',
  'cityId',
  'areaId',
  'address',
  'description',
  'contactPhone',
  'whatsappNumber',
] as const;

export function detailsFromHostel(h: HostelResponse): HostelDetailsValues {
  return {
    name: h.name,
    genderType: h.genderType,
    cityId: h.cityId,
    areaId: h.areaId,
    address: h.address,
    description: h.description ?? '',
    contactPhone: h.contactPhone,
    whatsappNumber: h.whatsappNumber ?? '',
  };
}

/** FR-6 details form (create + edit). `form` is owned by the caller so it can bind API errors. */
export function useHostelDetailsForm(defaults?: HostelDetailsValues) {
  return useForm<HostelDetailsValues>({
    resolver: zodResolver(hostelDetailsSchema),
    defaultValues: defaults ?? {
      name: '',
      genderType: undefined as unknown as 'BOYS',
      cityId: '',
      areaId: '',
      address: '',
      description: '',
      contactPhone: '',
      whatsappNumber: '',
    },
  });
}

export function HostelDetailsForm({
  form,
  onSubmit,
  submitLabel,
  pending,
  disabled,
}: {
  form: ReturnType<typeof useHostelDetailsForm>;
  onSubmit: (values: HostelDetailsValues) => void;
  submitLabel: string;
  pending: boolean;
  disabled?: boolean;
}) {
  const t = useTranslations('hostel.form');
  const locale = useLocale();
  const fieldError = useFieldError();
  const cities = useCities();
  const cityId = form.watch('cityId');
  const areas = useAreas(cityId || undefined);
  const { errors, dirtyFields } = form.formState;

  // A new city invalidates the chosen area (area must belong to the city — AREA_CITY_MISMATCH).
  useEffect(() => {
    if (dirtyFields.cityId) form.setValue('areaId', '');
  }, [cityId, dirtyFields.cityId, form]);

  return (
    <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <fieldset disabled={disabled} className="contents">
        <Field label={t('name')} hint={t('nameHint')} error={fieldError(errors.name)} required>
          <Input {...form.register('name')} autoComplete="organization" />
        </Field>

        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium" id="gender-label">
            {t('genderType')}
            <span className="ms-0.5 text-danger-text" aria-hidden>
              *
            </span>
          </span>
          <div role="radiogroup" aria-labelledby="gender-label" className="grid grid-cols-2 gap-2">
            {(['BOYS', 'GIRLS'] as const).map((g) => (
              <label
                key={g}
                className="flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[var(--radius-control)] border border-border bg-surface text-sm font-medium shadow-soft transition-colors has-checked:border-primary has-checked:bg-primary-soft has-checked:text-primary-text has-focus-visible:ring-3 has-focus-visible:ring-primary/20"
              >
                <input
                  type="radio"
                  value={g}
                  {...form.register('genderType')}
                  className="sr-only"
                />
                {t(g === 'BOYS' ? 'boys' : 'girls')}
              </label>
            ))}
          </div>
          {errors.genderType && (
            <p role="alert" className="text-2xs font-medium text-danger-text">
              {fieldError(errors.genderType)}
            </p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('city')} error={fieldError(errors.cityId)} required>
            <Select {...form.register('cityId')} disabled={disabled || cities.isPending}>
              <option value="">{t('selectCity')}</option>
              {cities.data?.map((c) => (
                <option key={c.id} value={c.id}>
                  {localName(c, locale)}
                </option>
              ))}
            </Select>
          </Field>
          <Field label={t('area')} error={fieldError(errors.areaId)} required>
            <Select {...form.register('areaId')} disabled={disabled || !cityId || areas.isPending}>
              <option value="">
                {!cityId
                  ? t('selectCityFirst')
                  : areas.data?.length === 0
                    ? t('noAreas')
                    : t('selectArea')}
              </option>
              {areas.data?.map((a) => (
                <option key={a.id} value={a.id}>
                  {localName(a, locale)}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <Field label={t('address')} error={fieldError(errors.address)} required>
          <Textarea {...form.register('address')} rows={2} autoComplete="street-address" />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label={t('contactPhone')}
            hint={t('contactPhoneHint')}
            error={fieldError(errors.contactPhone)}
            required
          >
            <Input
              {...form.register('contactPhone')}
              numeric
              inputMode="tel"
              placeholder="03001234567"
            />
          </Field>
          <Field
            label={t('whatsapp')}
            hint={t('whatsappHint')}
            error={fieldError(errors.whatsappNumber)}
          >
            <Input
              {...form.register('whatsappNumber')}
              numeric
              inputMode="tel"
              placeholder="03001234567"
            />
          </Field>
        </div>

        <Field
          label={t('description')}
          hint={t('descriptionHint')}
          error={fieldError(errors.description)}
        >
          <Textarea {...form.register('description')} rows={4} />
        </Field>
      </fieldset>

      <Button type="submit" loading={pending} disabled={disabled} className="self-start">
        {submitLabel}
      </Button>
    </form>
  );
}
