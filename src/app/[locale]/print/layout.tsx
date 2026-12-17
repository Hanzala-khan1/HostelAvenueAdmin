'use client';

import type { ReactNode } from 'react';

import { AuthGate } from '@/components/auth/auth-gate';

/** Print-only pages (receipts, reports): no app shell. "Save as PDF" from the print dialog. */
export default function PrintLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate allow={['OWNER', 'STAFF', 'SUPER_ADMIN']}>
      {() => (
        <div className="mx-auto max-w-3xl bg-surface p-6 print:max-w-none print:p-0">
          {children}
        </div>
      )}
    </AuthGate>
  );
}
