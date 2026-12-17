import { Suspense } from 'react';

import { SubscriptionsList } from '@/components/features/admin/subscriptions-list';

/** FR-76 / FR-73: subscriptions, deals and manual payments. */
export default function Page() {
  return (
    <Suspense>
      <SubscriptionsList />
    </Suspense>
  );
}
