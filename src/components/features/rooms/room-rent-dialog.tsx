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
import { useSetRoomRent } from '@/hooks/use-rooms';
import type { RoomResponse } from '@/lib/api/types';

/** FR-20: change the rent of every seat of one room (e.g. an AC room). */
export function RoomRentDialog({
  room,
  open,
  onOpenChange,
}: {
  room: RoomResponse | null;
  open: boolean;
  onOpenChange: (o: boolean) => void;
}) {
  const t = useTranslations('rooms.roomRent');
  const tf = useTranslations('rooms.form');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const { hostelId } = useHostel();
  const setRent = useSetRoomRent(hostelId);
  const [rent, setRentValue] = useState('');
  const [deposit, setDeposit] = useState('');
  const [applyResidents, setApplyResidents] = useState(false);

  useEffect(() => {
    if (open && room) {
      setRentValue(String(room.seats[0]?.monthlyRent ?? ''));
      setDeposit(String(room.seats[0]?.securityDeposit ?? ''));
      setApplyResidents(false);
    }
  }, [open, room]);

  if (!room) return null;
  const valid = /^\d+$/.test(rent) && (deposit === '' || /^\d+$/.test(deposit));
  const residents = room.seats.filter((s) => s.hasResident).length;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        title={t('title', { number: room.roomNumber })}
        description={t('description', { seats: room.seats.length })}
        closeLabel={tc('close')}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              {tc('cancel')}
            </Button>
            <Button
              disabled={!valid}
              loading={setRent.isPending}
              onClick={() =>
                setRent.mutate(
                  {
                    roomId: room.id,
                    body: {
                      monthlyRent: Number(rent),
                      ...(deposit === '' ? {} : { securityDeposit: Number(deposit) }),
                      applyRentToCurrentResidents: applyResidents,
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
          <div className="grid grid-cols-2 gap-3">
            <Field label={tf('rent')} required>
              <Input
                value={rent}
                onChange={(e) => setRentValue(e.target.value)}
                inputMode="numeric"
                numeric
              />
            </Field>
            <Field label={tf('deposit')}>
              <Input
                value={deposit}
                onChange={(e) => setDeposit(e.target.value)}
                inputMode="numeric"
                numeric
              />
            </Field>
          </div>
          {residents > 0 && (
            <CheckboxField
              checked={applyResidents}
              onCheckedChange={(c) => setApplyResidents(c === true)}
              label={t('applyResidents', { count: residents })}
              description={t('applyResidentsHint')}
            />
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
