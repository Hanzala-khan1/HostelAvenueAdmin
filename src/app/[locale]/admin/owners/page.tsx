import { Suspense } from 'react';

import { OwnersList } from '@/components/features/admin/owners-list';

export default function Page() {
  return (
    <Suspense>
      <OwnersList />
    </Suspense>
  );
}
