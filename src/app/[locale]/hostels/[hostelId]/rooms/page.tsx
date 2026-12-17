import { Suspense } from 'react';

import { RoomsView } from '@/components/features/rooms/rooms-view';
import { PageSkeleton } from '@/components/ui/skeleton';

export default function RoomsPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <RoomsView />
    </Suspense>
  );
}
