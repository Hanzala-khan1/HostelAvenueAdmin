'use client';

import { Check } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Field } from '@/components/ui/field';
import { Textarea } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel, useUpdateHostel, useWriteAccess } from '@/hooks/use-hostel';
import { useHostelFacilities, useSetFacilities } from '@/hooks/use-hostel-profile';
import { localName, useFacilityCatalogue } from '@/hooks/use-master-data';
import type { HostelResponse } from '@/lib/api/types';
import { cn } from '@/lib/utils/cn';

const NOTES_MAX = 1000;

/** FR-8: facility chips (all included in the rent) + free-text notes for students. */
export function FacilitiesForm({ hostel }: { hostel: HostelResponse }) {
  const t = useTranslations('hostel.facilities');
  const tc = useTranslations('common');
  const locale = useLocale();
  const { hostelId } = useHostel();
  const write = useWriteAccess('HOSTEL_PROFILE_WRITE');
  const catalogue = useFacilityCatalogue();
  const current = useHostelFacilities(hostelId);
  const setFacilities = useSetFacilities(hostelId);
  const update = useUpdateHostel(hostelId);
  const errorMessage = useErrorMessage();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [notes, setNotes] = useState(hostel.notesForStudents ?? '');

  useEffect(() => {
    if (current.data) setSelected(new Set(current.data.map((f) => f.id)));
  }, [current.data]);
  useEffect(() => setNotes(hostel.notesForStudents ?? ''), [hostel.notesForStudents]);

  const facilitiesChanged =
    current.data !== undefined &&
    (current.data.length !== selected.size || current.data.some((f) => !selected.has(f.id)));
  const notesChanged = notes.trim() !== (hostel.notesForStudents ?? '');

  async function save() {
    const jobs: Promise<unknown>[] = [];
    if (facilitiesChanged) jobs.push(setFacilities.mutateAsync([...selected]));
    if (notesChanged) {
      // The update mutation is silent (forms bind field errors), so show its error here.
      jobs.push(
        update.mutateAsync({ notesForStudents: notes.trim() || null }).catch((e: unknown) => {
          toast.error(errorMessage(e));
          throw e;
        }),
      );
    }
    try {
      await Promise.all(jobs);
      toast.success(tc('saved'));
    } catch {
      // Errors were already shown as toasts.
    }
  }

  function toggle(id: string) {
    setSelected((s) => {
      const next = new Set(s);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section aria-labelledby="facilities-title" className="flex flex-col gap-3">
        <div>
          <h3 id="facilities-title" className="text-sm font-semibold">
            {t('title')}
          </h3>
          <p className="text-2xs text-muted">{t('hint')}</p>
        </div>
        {catalogue.isPending || current.isPending ? (
          <div className="flex flex-wrap gap-2">
            {Array.from({ length: 8 }, (_, i) => (
              <Skeleton key={i} className="h-9 w-24 rounded-full" />
            ))}
          </div>
        ) : (
          <ul className="flex flex-wrap gap-2">
            {catalogue.data?.map((f) => {
              const on = selected.has(f.id);
              return (
                <li key={f.id}>
                  <button
                    type="button"
                    aria-pressed={on}
                    disabled={write.disabled}
                    onClick={() => toggle(f.id)}
                    className={cn(
                      'flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors duration-150 disabled:opacity-60',
                      on
                        ? 'border-primary bg-primary-soft text-primary-text'
                        : 'border-border bg-surface text-fg hover:border-border-strong',
                    )}
                  >
                    {on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                    {localName(f, locale)}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <Field
        label={t('notes')}
        hint={`${t('notesHint')} (${notes.length}/${NOTES_MAX})`}
        error={notes.length > NOTES_MAX ? t('notesTooLong', { max: NOTES_MAX }) : undefined}
      >
        <Textarea
          rows={5}
          value={notes}
          maxLength={NOTES_MAX + 50}
          placeholder={t('notesPlaceholder')}
          disabled={write.disabled}
          onChange={(e) => setNotes(e.target.value)}
        />
      </Field>

      <Button
        className="self-start"
        disabled={
          write.disabled || (!facilitiesChanged && !notesChanged) || notes.length > NOTES_MAX
        }
        title={write.reason ? tc(write.reason) : undefined}
        loading={setFacilities.isPending || update.isPending}
        onClick={() => void save()}
      >
        {tc('saveChanges')}
      </Button>
    </div>
  );
}
