import { useEffect, useRef } from 'react';
import { prefersReducedMotion } from './usePrefersReducedMotion';

const NUMBER = /-?\d[\d,]*(?:\.\d+)?/;

/**
 * Count a figure up from zero the first time it scrolls into view.
 *
 *   const ref = useCountUp(metric.value);            // '42', '99.9%', '1,200+', '3x'
 *   <span ref={ref} className="stat__value">{metric.value}</span>
 *
 * The element always renders the final value (server HTML, no-JS, reduced
 * motion, screen readers); the hook only animates its text while visible.
 * Prefix, suffix, decimals and thousands separators are kept. A value with no
 * number in it is left alone. Render only the value as the element's child.
 */
export default function useCountUp(value, { duration = 1400 } = {}) {
  const ref = useRef(null);

  useEffect(() => {
    const el = ref.current;
    const text = String(value ?? '');
    const match = text.match(NUMBER);
    if (!el || !match || prefersReducedMotion() || !('IntersectionObserver' in window)) return undefined;

    const raw = match[0];
    const target = Number(raw.replace(/,/g, ''));
    if (!Number.isFinite(target) || target === 0) return undefined;

    const decimals = raw.includes('.') ? raw.split('.')[1].length : 0;
    const grouped = raw.includes(',');
    const prefix = text.slice(0, match.index);
    const suffix = text.slice(match.index + raw.length);
    const format = (n) => {
      const fixed = n.toFixed(decimals);
      if (!grouped) return fixed;
      const [whole, fraction] = fixed.split('.');
      const withCommas = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
      return fraction ? `${withCommas}.${fraction}` : withCommas;
    };

    let raf = 0;
    let started = false;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        io.disconnect();
        const t0 = performance.now();
        const tick = (now) => {
          // A frame's timestamp is the start of that frame, which can be earlier than
          // t0: unclamped, the first frame went negative and printed "-0".
          const p = Math.min(1, Math.max(0, (now - t0) / duration));
          const eased = 1 - (1 - p) ** 4;
          el.textContent = p < 1 ? `${prefix}${format(target * eased)}${suffix}` : text;
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.6 },
    );
    io.observe(el);

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = text;
    };
  }, [value, duration]);

  return ref;
}
