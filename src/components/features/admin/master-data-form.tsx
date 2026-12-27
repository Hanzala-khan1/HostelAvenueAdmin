'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useMemo } from 'react';
import { Controller, useForm, type Resolver } from 'react-hook-form';
import { z } from 'zod';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { toast } from '@/components/ui/toaster';
import { useSaveMasterData, type City, type MasterDataKind } from '@/hooks/use-admin';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { applyFieldErrors } from '@/lib/forms';

import { localName } from './helpers';

type LabelKey =
  | 'nameEn'
  | 'nameUr'
  | 'lat'
  | 'lng'
  | 'city'
  | 'active'
  | 'code'
  | 'icon'
  | 'isFilterable'
  | 'sortOrder';

export type FieldDef = {
  name: string;
  kind: 'text' | 'number' | 'int' | 'switch' | 'city';
  label: LabelKey;
  hint?: 'codeHint' | 'iconHint';
  required?: boolean;
  /** Only on create (the API does not allow changing it). */
  createOnly?: boolean;
  /** Latin text (codes, icon names) — LTR input. */
  ltr?: boolean;
  urdu?: boolean;
  max?: number;
};

export const FIELDS: Record<MasterDataKind, FieldDef[]> = {
  cities: [
    { name: 'nameEn', kind: 'text', label: 'nameEn', required: true, max: 80, ltr: true },
    { name: 'nameUr', kind: 'text', label: 'nameUr', required: true, max: 80, urdu: true },
    { name: 'lat', kind: 'number', label: 'lat', required: true },
    { name: 'lng', kind: 'number', label: 'lng', required: true },
    { name: 'isActive', kind: 'switch', label: 'active' },
  ],
  areas: [
    { name: 'cityId', kind: 'city', label: 'city', required: true, createOnly: true },
    { name: 'nameEn', kind: 'text', label: 'nameEn', required: true, max: 80, ltr: true },
    { name: 'nameUr', kind: 'text', label: 'nameUr', required: true, max: 80, urdu: true },
    { name: 'isActive', kind: 'switch', label: 'active' },
  ],
  universities: [
    { name: 'cityId', kind: 'city', label: 'city', required: true, createOnly: true },
    { name: 'nameEn', kind: 'text', label: 'nameEn', required: true, max: 150, ltr: true },
    { name: 'nameUr', kind: 'text', label: 'nameUr', required: true, max: 150, urdu: true },
    { name: 'lat', kind: 'number', label: 'lat', required: true },
    { name: 'lng', kind: 'number', label: 'lng', required: true },
    { name: 'isActive', kind: 'switch', label: 'active' },
  ],
  'metro-stations': [
    { name: 'cityId', kind: 'city', label: 'city', required: true, createOnly: true },
    { name: 'nameEn', kind: 'text', label: 'nameEn', required: true, max: 150, ltr: true },
    { name: 'nameUr', kind: 'text', label: 'nameUr', required: true, max: 150, urdu: true },
    { name: 'lat', kind: 'number', label: 'lat', required: true },
    { name: 'lng', kind: 'number', label: 'lng', required: true },
    { name: 'isActive', kind: 'switch', label: 'active' },
  ],
  facilities: [
    {
      name: 'code',
      kind: 'text',
      label: 'code',
      hint: 'codeHint',
      required: true,
      createOnly: true,
      ltr: true,
      max: 40,
    },
    { name: 'nameEn', kind: 'text', label: 'nameEn', required: true, max: 60, ltr: true },
    { name: 'nameUr', kind: 'text', label: 'nameUr', required: true, max: 60, urdu: true },
    {
      name: 'icon',
      kind: 'text',
      label: 'icon',
      hint: 'iconHint',
      required: true,
      ltr: true,
      max: 40,
    },
    { name: 'isFilterable', kind: 'switch', label: 'isFilterable' },
    { name: 'sortOrder', kind: 'int', label: 'sortOrder' },
  ],
};

type Values = Record<string, string | boolean>;

function buildSchema(defs: FieldDef[]) {
  const shape: Record<string, z.ZodType> = {};
  for (const d of defs) {
    if (d.kind === 'switch') shape[d.name] = z.boolean();
    else if (d.kind === 'number')
      shape[d.name] = z
        .string()
        .refine((v) => v.trim() !== '' && Number.isFinite(Number(v)), 'number');
    else if (d.kind === 'int')
      shape[d.name] = z.string().refine((v) => v.trim() === '' || /^\d+$/.test(v.trim()), 'number');
    else {
      let s = z.string().trim();
      if (d.max) s = s.max(d.max, 'maxLength');
      shape[d.name] = d.required ? s.min(1, 'required') : s;
    }
  }
  return z.object(shape);
}

function initial(defs: FieldDef[], item: Record<string, unknown> | null, cityId: string): Values {
  const v: Values = {};
  for (const d of defs) {
    const raw = item?.[d.name];
    if (d.kind === 'switch') v[d.name] = typeof raw === 'boolean' ? raw : d.name === 'isActive';
    else if (d.kind === 'city') v[d.name] = typeof raw === 'string' ? raw : cityId;
    else v[d.name] = raw === undefined || raw === null ? '' : String(raw);
  }
  return v;
}

/** Create / edit one master-data row (FR-98). `item === undefined` = closed, `null` = new. */
export function MasterDataForm({
  kind,
  item,
  cities,
  defaultCityId,
  onClose,
}: {
  kind: MasterDataKind;
  item: (Record<string, unknown> & { id: string }) | null | undefined;
  cities: Pick<City, 'id' | 'nameEn' | 'nameUr'>[];
  defaultCityId: string;
  onClose: () => void;
}) {
  const t = useTranslations('admin.masterData');
  const tc = useTranslations('common');
  const locale = useLocale();
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const save = useSaveMasterData(kind);
  const editing = item ?? null;
  const defs = useMemo(
    () => FIELDS[kind].filter((d) => !(editing && d.createOnly)),
    [kind, editing],
  );
  const schema = useMemo(() => buildSchema(defs), [defs]);
  // The schema is built at runtime from FIELDS, so its inferred type is a plain record.
  const form = useForm<Values>({ resolver: zodResolver(schema) as unknown as Resolver<Values> });
  const errors = form.formState.errors as Record<
    string,
    { message?: string; type?: string } | undefined
  >;
  const kindLabel = t(`tabs.${kind}`);

  useEffect(() => {
    if (item === undefined) return;
    save.reset();
    form.reset(initial(defs, item, defaultCityId));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item, kind]);

  const onSubmit = form.handleSubmit((values) => {
    const body: Record<string, unknown> = {};
    for (const d of defs) {
      const v = values[d.name];
      if (d.kind === 'number') body[d.name] = Number(v);
      else if (d.kind === 'int') {
        if (typeof v === 'string' && v.trim() !== '') body[d.name] = Number(v);
      } else body[d.name] = typeof v === 'string' ? v.trim() : v;
    }
    if (kind === 'facilities' && typeof body.code === 'string') body.code = body.code.toUpperCase();
    save.mutate(
      { id: editing?.id, body },
      {
        onSuccess: () => {
          toast.success(t('saved'));
          onClose();
        },
        onError: (e) =>
          applyFieldErrors(
            e,
            form.setError,
            defs.map((d) => d.name),
          ),
      },
    );
  });

  return (
    <Dialog open={item !== undefined} onOpenChange={(o) => !o && onClose()}>
      <DialogContent
        title={editing ? t('editTitle', { kind: kindLabel }) : t('addTitle', { kind: kindLabel })}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={onClose}>
              {tc('cancel')}
            </Button>
            <Button type="submit" form="master-data-form" loading={save.isPending}>
              {tc('save')}
            </Button>
          </>
        }
      >
        <form
          id="master-data-form"
          noValidate
          onSubmit={onSubmit}
          className="grid gap-4 sm:grid-cols-2"
        >
          {save.error && !save.error.fieldErrors.length && (
            <Alert tone="danger" className="sm:col-span-2">
              {errorMessage(save.error)}
            </Alert>
          )}
          {defs.map((d) => {
            const error = fieldError(errors[d.name] as never);
            if (d.kind === 'switch') {
              return (
                <Controller
                  key={d.name}
                  control={form.control}
                  name={d.name}
                  render={({ field }) => (
                    <label className="flex items-center justify-between gap-3 rounded-[10px] border border-border p-3 text-sm font-medium sm:col-span-2">
                      {t(d.label)}
                      <Switch
                        checked={field.value === true}
                        onCheckedChange={field.onChange}
                        aria-label={t(d.label)}
                      />
                    </label>
                  )}
                />
              );
            }
            if (d.kind === 'city') {
              return (
                <Field
                  key={d.name}
                  label={t(d.label)}
                  error={error}
                  required
                  className="sm:col-span-2"
                >
                  <Select {...form.register(d.name)}>
                    <option value="">{t('pickCity')}</option>
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {localName(c, locale)}
                      </option>
                    ))}
                  </Select>
                </Field>
              );
            }
            const numeric = d.kind === 'number' || d.kind === 'int';
            return (
              <Field
                key={d.name}
                label={t(d.label)}
                hint={d.hint ? t(d.hint) : undefined}
                error={error}
                required={d.required}
              >
                <Input
                  {...form.register(d.name)}
                  numeric={numeric}
                  inputMode={
                    d.kind === 'number' ? 'decimal' : d.kind === 'int' ? 'numeric' : undefined
                  }
                  dir={d.ltr ? 'ltr' : d.urdu ? 'rtl' : undefined}
                  lang={d.urdu ? 'ur' : undefined}
                  className={d.ltr ? 'text-start' : undefined}
                />
              </Field>
            );
          })}
        </form>
      </DialogContent>
    </Dialog>
  );
}
