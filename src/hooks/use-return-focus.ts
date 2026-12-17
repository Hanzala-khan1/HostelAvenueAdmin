'use client';

import { useRef } from 'react';

/**
 * Controlled dialogs / sheets have no Radix `Trigger`, so on close Radix has nowhere to return focus
 * and it falls to <body>. Remember the focused element when the content opens (Radix fires
 * `onOpenAutoFocus` before moving focus inside) and restore it on close. Spread onto `D.Content`.
 */
export function useReturnFocus() {
  const opener = useRef<HTMLElement | null>(null);
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement as HTMLElement | null;
    },
    onCloseAutoFocus: (event: Event) => {
      const el = opener.current;
      if (el && el !== document.body && el.isConnected) {
        event.preventDefault();
        el.focus();
      }
    },
  };
}
