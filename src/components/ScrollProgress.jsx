import { useEffect, useRef } from 'react';
import './ScrollProgress.css';

/**
 * A thin royal line along the top edge that fills as the page scrolls.
 * Decorative, so hidden from assistive tech. Writes one CSS variable per frame; no React re-renders.
 */
export default function ScrollProgress() {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;

    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      el.style.setProperty('--p', p.toFixed(4));
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    const ro = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
    ro?.observe(document.body);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, []);

  return (
    <div ref={ref} className="scroll-progress" aria-hidden="true">
      <span className="scroll-progress__runner">
        <span className="scroll-progress__disc" />
      </span>
    </div>
  );
}
