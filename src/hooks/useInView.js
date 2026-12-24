import { useEffect, useState } from 'react';

/**
 * const inView = useInView(ref, { once = true, threshold = 0.2, rootMargin = '0px' });
 * False on the server and before the element first intersects.
 */
export default function useInView(ref, { once = true, threshold = 0.2, rootMargin = '0px' } = {}) {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (!('IntersectionObserver' in window)) {
      const raf = requestAnimationFrame(() => setInView(true));
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { threshold, rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, once, threshold, rootMargin]);

  return inView;
}
