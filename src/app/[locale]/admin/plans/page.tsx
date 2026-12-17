import { Suspense } from 'react';

import { PlansPage } from '@/components/features/admin/plans-page';

/** FR-99: plans, city rates and discount packages. */
export default function Page() {
  return (
    <Suspense>
      <PlansPage />
    </Suspense>
  );
}
