'use client';

import { Eye, FileUp, IdCard } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardBody, CardHeader } from '@/components/ui/card';
import { toast } from '@/components/ui/toaster';
import { useHostel } from '@/hooks/use-hostel';
import { useCnicDocUrl, useFullCnic, useUploadCnicDoc, type Resident } from '@/hooks/use-residents';

/** FR-30: CNIC number (masked; full only with CNIC_VIEW, audited) and the private CNIC copy. */
export function CnicCard({ resident }: { resident: Resident }) {
  const t = useTranslations('residents');
  const { hostelId, can, readOnly, supportMode } = useHostel();
  const full = useFullCnic(hostelId, resident.id);
  const docUrl = useCnicDocUrl(hostelId, resident.id);
  const upload = useUploadCnicDoc(hostelId);
  const fileRef = useRef<HTMLInputElement>(null);
  const [shown, setShown] = useState<string | null>(null);
  const canView = can('CNIC_VIEW');
  const canUpload = can('RESIDENTS_WRITE') && (!readOnly || supportMode);

  return (
    <Card>
      <CardHeader title={t('cnic.title')} description={t('cnic.private')} />
      <CardBody className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="num text-base font-semibold tracking-wide">
            {shown ?? resident.cnicMasked}
          </span>
          {canView && !shown && (
            <Button
              variant="secondary"
              size="sm"
              loading={full.isPending}
              onClick={() => full.mutate(undefined, { onSuccess: (r) => setShown(r.cnic) })}
            >
              <Eye /> {t('cnic.showFull')}
            </Button>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-4">
          <span className="flex items-center gap-2 text-sm">
            <IdCard className="size-4 text-muted" aria-hidden />
            {resident.hasCnicDoc ? t('cnicDoc.uploaded') : t('cnicDoc.missing')}
          </span>
          <div className="flex flex-wrap gap-2">
            {resident.hasCnicDoc && canView && (
              <Button
                variant="secondary"
                size="sm"
                loading={docUrl.isPending}
                onClick={() =>
                  docUrl.mutate(undefined, {
                    // 5-minute signed URL; opened right away, never stored.
                    onSuccess: (r) => window.open(r.url, '_blank', 'noopener,noreferrer'),
                  })
                }
              >
                <Eye /> {t('cnicDoc.view')}
              </Button>
            )}
            {canUpload && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  loading={upload.isPending}
                  onClick={() => fileRef.current?.click()}
                >
                  <FileUp /> {resident.hasCnicDoc ? t('cnicDoc.replace') : t('cnicDoc.upload')}
                </Button>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  className="sr-only"
                  tabIndex={-1}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (file)
                      upload.mutate(
                        { stayId: resident.id, file },
                        { onSuccess: () => toast.success(t('cnicDoc.saved')) },
                      );
                  }}
                />
              </>
            )}
          </div>
        </div>
        <p className="text-2xs text-muted">{t('cnicDoc.hint')}</p>
      </CardBody>
    </Card>
  );
}
