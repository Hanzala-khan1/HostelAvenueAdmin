'use client';

import { Button } from './button';

/** Footer for cursor-paginated lists (useInfiniteQuery). */
export function LoadMore({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
  label,
}: {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
  label: string;
}) {
  if (!hasNextPage) return null;
  return (
    <Button variant="secondary" loading={isFetchingNextPage} onClick={() => fetchNextPage()}>
      {label}
    </Button>
  );
}
