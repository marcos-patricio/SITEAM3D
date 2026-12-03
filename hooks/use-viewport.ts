'use client';

import { useState, useEffect } from 'react';

export const MOBILE_BREAKPOINT = 768;

export function useViewport() {
  const [isMobile, setIsMobile] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT - 1}px)`);
    const update = () => {
      setIsMobile(mediaQuery.matches);
      setReady(true);
    };

    update();

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', update);
      window.addEventListener('resize', update);
      return () => {
        mediaQuery.removeEventListener('change', update);
        window.removeEventListener('resize', update);
      };
    }

    window.addEventListener('resize', update);
    return () => window.removeEventListener('resize', update);
  }, []);

  return { isMobile, ready };
}
