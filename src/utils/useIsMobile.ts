import { useEffect, useState } from 'react';

export const MOBILE_BREAKPOINT_PX = 768;

export function isMobileViewportWidth(width: number): boolean {
  return width < MOBILE_BREAKPOINT_PX;
}

export function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isMobileViewportWidth(window.innerWidth);
  });

  useEffect(() => {
    const mq = window.matchMedia(`(max-width: ${MOBILE_BREAKPOINT_PX - 1}px)`);
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  return isMobile;
}
