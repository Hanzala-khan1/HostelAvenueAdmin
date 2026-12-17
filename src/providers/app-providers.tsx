'use client';

import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useRef, useState, type ReactNode } from 'react';

import { Toaster, toast } from '@/components/ui/toaster';
import { useErrorMessage } from '@/hooks/use-error-message';
import { ApiError, isApiError } from '@/lib/api/errors';

declare module '@tanstack/react-query' {
  interface Register {
    defaultError: ApiError;
    mutationMeta: {
      /** The caller shows the error itself (e.g. binds field errors) — no global toast. */
      silent?: boolean;
    };
  }
}

export function AppProviders({ children, dir }: { children: ReactNode; dir: 'rtl' | 'ltr' }) {
  const errorMessage = useErrorMessage();
  const errorMessageRef = useRef(errorMessage);
  errorMessageRef.current = errorMessage;

  const [client] = useState(() => {
    const qc: QueryClient = new QueryClient({
      queryCache: new QueryCache(),
      mutationCache: new MutationCache({
        onError: (error, _vars, _ctx, mutation) => {
          // The read-only state may have just started: refresh /me so the banner shows.
          if (isApiError(error, 'SUBSCRIPTION_READ_ONLY', 'SUBSCRIPTION_REQUIRED')) {
            void qc.invalidateQueries({ queryKey: ['me'] });
          }
          if (mutation.meta?.silent) return;
          toast.error(errorMessageRef.current(error));
        },
      }),
      defaultOptions: {
        queries: {
          staleTime: 30_000,
          refetchOnWindowFocus: true,
          retry: (count, error) => {
            // Never retry 4xx (no access, validation, subscription gates); retry network / 5xx twice.
            if (error instanceof ApiError && error.status >= 400 && error.status < 500)
              return false;
            return count < 2;
          },
        },
      },
    });
    return qc;
  });

  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster dir={dir} />
    </QueryClientProvider>
  );
}
