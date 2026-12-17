'use client';

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';

import { Button } from '@/components/ui/button';
import { CheckboxField } from '@/components/ui/checkbox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { useHostel } from '@/hooks/use-hostel';
import { useUpdateSeat } from '@/hooks/use-rooms';
import type { SeatResponse } from '@/lib/api/types';

/** FR-17 / FR-20: seat label, rent, deposit. */
export function SeatEditDialog({
  seat,
  roomNumber,
  open,
  onOpenChange,
}: {
  seat: SeatResponse | null;
  roomNumber: string;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTranslations('rooms.seatEdit');
  const tf = useTranslations('rooms.form');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const update = useUpdateSeat(hostelId);
  const [label, setLabel] = useState('');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [applyResident, setApplyResident] = useState(false);

  useEffect(() => {
    if (open && seat) {
      setLabel(seat.label);
      setRent(String(seat.monthlyRent));
      setDeposit(String(seat.securityDeposit));
      setApplyResident(false);
    }
  }, [open, seat]);

  if (!seat) return null;
  const valid =
    label.trim().length > 0 &&
    label.trim().length <= 20 &&
    /^\d+$/.test(rent) &&
    /^\d+$/.test(deposit);
  const rentChanged = Number(rent) !== seat.monthlyRent;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="sm"
        title={t('title', { label: seat.label, room: roomNumber })}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button
              disabled={!valid}
              loading={update.isPending}
              onClick={() =>
                update.mutate(
                  {
                    seatId: seat.id,
                    body: {
                      label: label.trim(),
                      monthlyRent: Number(rent),
                      securityDeposit: Number(deposit),
                      applyRentToCurrentResident:
                        seat.hasResident && rentChanged ? applyResident : false,
                    },
                  },
                  {
                    onSuccess: () => {
                      toast.success(t('saved'));
                      onOpenChange(false);
                    },
                    onError: (e) => toast.error(errorMessage(e)),
                  },
                )
              }
            >
              {tc('saveChanges')}
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Field label={t('label')} required>
            <Input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={20} />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label={tf('rent')} required>
              <Input
                value={rent}
                onChange={(e) => setRent(e.target.value)}
                inputMode="numeric"
                numeric
              />
            </Field>
            <Field label={tf('deposit')} required>
              <Input
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                inputMode="numeric"
                numeric
              />
            </Field>
          </div>
          {seat.hasResident && rentChanged && (
            <CheckboxField
              checked={applyResident}
              onCheckedChange={(c) => setApplyResident(c === true)}
              label={t('applyResident')}
              description={t('applyResidentHint')}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
