import { Suspense } from 'react';

import { MasterDataPage } from '@/components/features/admin/master-data-page';

/** FR-98: cities, areas, universities, metro stations, facilities. */
export default function Page() {
  return (
    <Suspense>
      <MasterDataPage />
    </Suspense>
  );
}
