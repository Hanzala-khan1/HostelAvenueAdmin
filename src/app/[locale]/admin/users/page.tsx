import { Suspense } from 'react';

import { UsersList } from '@/components/features/admin/users-list';

export default function Page() {
  return (
    <Suspense>
      <UsersList />
    </Suspense>
  );
}
