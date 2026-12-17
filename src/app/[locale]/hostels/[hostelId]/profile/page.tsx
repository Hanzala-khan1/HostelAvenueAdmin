import { Suspense } from 'react';

import { ProfileView } from '@/components/features/hostel/profile-view';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function HostelProfilePage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <ProfileView />
    </Suspense>
  );
}
