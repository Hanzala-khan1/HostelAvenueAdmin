import { Suspense } from 'react';

import { HostelsList } from '@/components/features/admin/hostels-list';

/** FR-76: all hostels + approval queue. */
export default function AdminHostelsPage() {
  return (
    <Suspense>
      <HostelsList />
    </Suspense>
  );
}
