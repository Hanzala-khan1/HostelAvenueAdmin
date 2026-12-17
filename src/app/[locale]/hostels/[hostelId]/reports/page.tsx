'use client';

import { Suspense } from 'react';

import { ReportsPage } from '@/components/features/reports/reports-page';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ReportsPage />
    </Suspense>
  );
}
