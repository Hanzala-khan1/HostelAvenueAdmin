'use client';

import { ArrowLeft, ArrowRight, ImagePlus, Images, Star, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { EmptyState } from '@/components/ui/empty-state';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import {
  useDeletePhoto,
  usePhotos,
  useReorderPhotos,
  useUploadPhoto,
  type PhotoScope,
} from '@/hooks/use-hostel-profile';
import type { PhotoResponse } from '@/lib/api/types';
import { cn } from '@/lib/utils/cn';

/** Album limits shown to the user; the API enforces them (409 CONFLICT { max }). */
const MAX: Record<PhotoScope['kind'], number> = { hostel: 20, room: 10, seat: 5 };

/**
 * Photo album for a hostel / room / seat (FR-9, FR-18, FR-19): compress → WebP → presigned
 * upload → confirm; first photo is the cover; reorder with buttons (keyboard / touch friendly).
 */
export function PhotoManager({
  hostelId,
  scope,
  canWrite,
  disabledReason,
  compact = false,
}: {
  hostelId: string;
  scope: PhotoScope;
  canWrite: boolean;
  disabledReason?: string;
  compact?: boolean;
}) {
  const t = useTranslations('hostel.photos');
  const tc = useTranslations('common');
  const errorMessage = useErrorMessage();
  const input = useRef<HTMLInputElement>(null);
  const photos = usePhotos(hostelId, scope);
  const upload = useUploadPhoto(hostelId, scope);
  const reorder = useReorderPhotos(hostelId, scope);
  const remove = useDeletePhoto(hostelId, scope);
  const [toDelete, setToDelete] = useState<PhotoResponse | null>(null);
  const [queue, setQueue] = useState(0);

  const list = photos.data ?? [];
  const max = MAX[scope.kind];
  const full = list.length >= max;

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const chosen = Array.from(files).slice(0, Math.max(max - list.length, 0));
    setQueue(chosen.length);
    for (const file of chosen) {
      try {
        await upload.mutateAsync(file);
      } catch {
        // Global toast already shown (mutation error); continue with the next file.
      } finally {
        setQueue((q) => q - 1);
      }
    }
    if (input.current) input.current.value = '';
  }

  function move(index: number, by: number) {
    const ids = list.map((p) => p.id);
    const target = index + by;
    if (target < 0 || target >= ids.length) return;
    [ids[index], ids[target]] = [ids[target]!, ids[index]!];
    reorder.mutate(ids);
  }

  function makeCover(index: number) {
    const ids = list.map((p) => p.id);
    const [id] = ids.splice(index, 1);
    reorder.mutate([id!, ...ids]);
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted">
          {t('hint')} <span className="num">{t('count', { count: list.length, max })}</span>
        </p>
        {canWrite && (
          <>
            <input
              ref={input}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              tabIndex={-1}
              onChange={(e) => void onFiles(e.target.files)}
            />
            <Button
              size="sm"
              variant="soft"
              loading={queue > 0}
              disabled={full}
              title={full ? t('full') : undefined}
              onClick={() => input.current?.click()}
            >
              <ImagePlus /> {queue > 0 ? t('uploading', { count: queue }) : t('add')}
            </Button>
          </>
        )}
      </div>
      {!canWrite && disabledReason && <p className="text-2xs text-muted">{disabledReason}</p>}

      {photos.isPending ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {Array.from({ length: 3 }, (_, i) => (
            <Skeleton key={i} className="aspect-[4/3]" />
          ))}
        </div>
      ) : photos.isError ? (
        <p className="text-sm text-danger-text">{errorMessage(photos.error)}</p>
      ) : list.length === 0 ? (
        <EmptyState
          icon={Images}
          title={t('empty')}
          description={compact ? undefined : t('emptyHint')}
          className="py-8"
        />
      ) : (
        <ul
          className={cn(
            'grid gap-3',
            compact ? 'grid-cols-2' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4',
          )}
        >
          {list.map((p, i) => (
            <li
              key={p.id}
              className="group relative overflow-hidden rounded-[var(--radius-card)] border border-border bg-surface-2"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- CDN URLs from the API, already WebP-compressed */}
              <img
                src={p.url}
                alt={p.caption ?? t('photoAlt', { n: i + 1 })}
                width={p.width}
                height={p.height}
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              {p.isCover && (
                <Badge tone="accent" className="absolute start-2 top-2 shadow-soft">
                  <Star className="size-3" aria-hidden /> {t('cover')}
                </Badge>
              )}
              {canWrite && (
                <div className="flex items-center justify-between gap-1 border-t border-border bg-surface p-1">
                  <div className="flex">
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('moveEarlier')}
                      disabled={i === 0 || reorder.isPending}
                      onClick={() => move(i, -1)}
                    >
                      <ArrowRight className="ltr:rotate-180" />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={t('moveLater')}
                      disabled={i === list.length - 1 || reorder.isPending}
                      onClick={() => move(i, 1)}
                    >
                      <ArrowLeft className="ltr:rotate-180" />
                    </Button>
                    {!p.isCover && (
                      <Button
                        size="icon-sm"
                        variant="ghost"
                        aria-label={t('makeCover')}
                        title={t('makeCover')}
                        disabled={reorder.isPending}
                        onClick={() => makeCover(i)}
                      >
                        <Star />
                      </Button>
                    )}
                  </div>
                  <Button
                    size="icon-sm"
                    variant="danger-soft"
                    aria-label={tc('delete')}
                    onClick={() => setToDelete(p)}
                  >
                    <Trash2 />
                  </Button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        onOpenChange={(o) => !o && setToDelete(null)}
        title={t('deleteTitle')}
        description={toDelete?.isCover ? t('deleteCoverBody') : t('deleteBody')}
        confirmLabel={tc('delete')}
        cancelLabel={tc('cancel')}
        onConfirm={() =>
          remove.mutateAsync(toDelete!.id).then(() => {
            toast.success(t('deleted'));
          })
        }
      />
    </div>
  );
}
