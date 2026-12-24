import { useEffect } from 'react';

/**
 * Pointer spotlight for the whole page. Call once (App does). Any element with
 * the .spotlight class gets --mx / --my (px from its top-left corner) while a
 * mouse or pen moves over it; index.css draws the highlight from them.
 * Touch never triggers it, and it costs one passive listener in total.
 */
export default function useSpotlight() {
  useEffect(() => {
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;

    let raf = 0;
    let last = null;
    const paint = () => {
      raf = 0;
      if (!last) return;
      const { el, x, y } = last;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${Math.round(x - rect.left)}px`);
      el.style.setProperty('--my', `${Math.round(y - rect.top)}px`);
    };
    const onMove = (e) => {
      if (e.pointerType === 'touch') return;
      const el = e.target instanceof Element ? e.target.closest('.spotlight') : null;
      if (!el) return;
      last = { el, x: e.clientX, y: e.clientY };
      if (!raf) raf = requestAnimationFrame(paint);
    };

    document.addEventListener('pointermove', onMove, { passive: true });
    return () => {
      document.removeEventListener('pointermove', onMove);
      cancelAnimationFrame(raf);
    };
  }, []);
}
