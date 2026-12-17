'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Search } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input, Textarea } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useCreateInvoice } from '@/hooks/use-billing';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useFieldError } from '@/hooks/use-field-error';
import { useHostel } from '@/hooks/use-hostel';
import { useResidentList, type ResidentListItem } from '@/hooks/use-residents';
import { todayIso } from '@/lib/format';
import { applyFieldErrors } from '@/lib/forms';
import { cn } from '@/lib/utils/cn';

import { amountRule, parseAmount } from './shared';

const schema = z.object({
  periodMonth: z.string().regex(/^\d{4}-\d{2}$/, 'required'),
  amount: z.string().refine((v) => v.trim() === '' || amountRule(v), 'number'),
  dueDate: z.string(),
  notes: z.string().trim().max(500, 'maxLength'),
});
type Values = z.infer<typeof schema>;

/** Manual invoice (FR-38). Amount and due date default on the API side when left empty. */
export function CreateInvoiceDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTranslations('billing');
  const tc = useTranslations('common');
  const fieldError = useFieldError();
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const create = useCreateInvoice(hostelId);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [picked, setPicked] = useState<ResidentListItem | null>(null);
  const residents = useResidentList(hostelId, { q: q || undefined });
  const form = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: { periodMonth: todayIso().slice(0, 7), amount: '', dueDate: '', notes: '' },
  });
  const { errors } = form.formState;

  useEffect(() => {
    const id = setTimeout(() => setQ(search.trim()), 300);
    return () => clearTimeout(id);
  }, [search]);

  function close(o: boolean) {
    if (!o) {
      setPicked(null);
      setSearch('');
      form.reset();
    }
    onOpenChange(o);
  }

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent
        title={t('invoice.create')}
        description={t('invoice.createHint')}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => close(false)}>
              {tc('cancel')}
            </Button>
            <Button
              type="submit"
              form="create-invoice"
              disabled={!picked}
              loading={create.isPending}
            >
              {tc('create')}
            </Button>
          </>
        }
      >
        <form
          id="create-invoice"
          noValidate
          className="flex flex-col gap-4"
          onSubmit={form.handleSubmit((v) => {
            if (!picked) return;
            create.mutate(
              {
                stayId: picked.id,
                periodMonth: v.periodMonth,
                amount: v.amount.trim() ? parseAmount(v.amount) : undefined,
                dueDate: v.dueDate || undefined,
                notes: v.notes || undefined,
              },
              {
                onSuccess: (inv) => {
                  toast.success(t('invoice.created', { number: inv.invoiceNumber }));
                  close(false);
                },
                onError: (e) => {
                  if (
                    !applyFieldErrors(e, form.setError, [
                      'periodMonth',
                      'amount',
                      'dueDate',
                      'notes',
                    ])
                  ) {
                    toast.error(errorMessage(e));
                  }
                },
              },
            );
          })}
        >
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium">
              {t('invoice.resident')} <span className="text-danger-text">*</span>
            </span>
            <div className="relative">
              <Search
                className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted"
                aria-hidden
              />
              <Input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t('invoice.searchResident')}
                aria-label={t('invoice.searchResident')}
                className="ps-9"
              />
            </div>
            <ul
              className="max-h-48 scrollbar-thin overflow-y-auto rounded-[var(--radius-control)] border border-border"
              role="listbox"
            >
              {residents.rows.map((r) => (
                <li key={r.id} role="option" aria-selected={picked?.id === r.id}>
                  <button
                    type="button"
                    onClick={() => setPicked(r)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-start text-sm hover:bg-surface-2',
                      picked?.id === r.id && 'bg-primary-soft text-primary-text',
                    )}
                  >
                    <span className="truncate">{r.fullName}</span>
                    <span className="num text-2xs text-muted">
                      {r.seat.roomNumber}-{r.seat.label}
                    </span>
                  </button>
                </li>
              ))}
              {!residents.isPending && residents.rows.length === 0 && (
                <li className="px-3 py-3 text-center text-xs text-muted">{tc('noResults')}</li>
              )}
            </ul>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('invoice.month')} error={fieldError(errors.periodMonth)} required>
              <Input type="month" numeric {...form.register('periodMonth')} />
            </Field>
            <Field
              label={t('invoice.amount')}
              hint={t('invoice.amountDefault')}
              error={fieldError(errors.amount)}
            >
              <Input numeric inputMode="numeric" {...form.register('amount')} />
            </Field>
            <Field
              label={t('invoice.dueDate')}
              hint={t('invoice.dueDefault')}
              error={fieldError(errors.dueDate)}
            >
              <Input type="date" numeric {...form.register('dueDate')} />
            </Field>
          </div>
          <Field label={tc('notes')} error={fieldError(errors.notes)}>
            <Textarea rows={2} {...form.register('notes')} />
          </Field>
        </form>
      </DialogContent>
    </Dialog>
  );
}
