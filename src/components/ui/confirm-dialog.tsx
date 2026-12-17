'use client';

import { useState, type ReactNode } from 'react';

import { Button } from './button';
import { Dialog, DialogContent } from './dialog';

/**
 * Every destructive action goes through this (CLAUDE.md §1). `description` must say exactly what
 * will happen, e.g. "Room 101 and its 3 empty seats will be deleted. Next bill: −3 seats."
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel,
  tone = 'danger',
  onConfirm,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'primary';
  /** May be async; the dialog closes when it resolves and stays open if it throws. */
  onConfirm: () => unknown;
  /** Extra inputs, e.g. a reason textarea. */
  children?: ReactNode;
}) {
  const [busy, setBusy] = useState(false);

  async function handleConfirm() {
    setBusy(true);
    try {
      await onConfirm();
      onOpenChange(false);
    } catch {
      // Caller shows the error toast; keep the dialog open.
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={(o) => !busy && onOpenChange(o)}>
      <DialogContent
        size="sm"
        title={title}
        description={description}
        closeLabel={cancelLabel}
        footer={
          <>
            <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={busy}>
              {cancelLabel}
            </Button>
            <Button
              variant={tone === 'danger' ? 'danger' : 'primary'}
              loading={busy}
              onClick={handleConfirm}
            >
              {confirmLabel}
            </Button>
          </>
        }
      >
        {children}
      </DialogContent>
    </Dialog>
  );
}
