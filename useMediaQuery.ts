import { useSyncExternalStore } from 'react';

/** Subscribes to a CSS media query (e.g. `(min-width: 900px)`). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const mql = window.matchMedia(query);
      mql.addEventListener('change', onChange);
      return () => mql.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True on screens wide enough for the three-column desktop editor layout. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 960px)');
}
