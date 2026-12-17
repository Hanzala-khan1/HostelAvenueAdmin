'use client';

import { ErrorState } from '@/components/layout/states';

export default function RootError({ error, reset }: { error: Error; reset: () => void }) {
  return (
    <main className="grid min-h-dvh place-items-center p-4">
      <ErrorState error={error} onRetry={reset} />
    </main>
  );
}
