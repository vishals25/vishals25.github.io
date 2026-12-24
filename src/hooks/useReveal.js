import { useEffect } from 'react';

const SELECTOR = '.reveal, .reveal-stagger';
const MAX_STAGGER = 8;

/**
 * Scroll reveal for the whole page. Call once (App does). Any element with
 * .reveal fades up the first time it enters the viewport; a .reveal-stagger
 * parent reveals its direct children one after another. Elements added later
 * (async content) are picked up automatically.
 *
 * index.html adds .js-reveal to <html> only when IntersectionObserver exists
 * and motion is allowed; without it everything is simply visible.
 */
export default function useReveal() {
  useEffect(() => {
    if (!document.documentElement.classList.contains('js-reveal')) return undefined;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -40px 0px' },
    );

    const watch = (el) => {
      if (el.classList.contains('is-visible')) return;
      if (el.classList.contains('reveal-stagger')) {
        [...el.children].forEach((child, i) => {
          if (!child.style.getPropertyValue('--i')) child.style.setProperty('--i', Math.min(i, MAX_STAGGER));
        });
      }
      io.observe(el);
    };

    document.querySelectorAll(SELECTOR).forEach(watch);

    const mo = new MutationObserver((records) => {
      records.forEach((record) => {
        record.addedNodes.forEach((node) => {
          if (node.nodeType !== 1) return;
          if (node.matches(SELECTOR)) watch(node);
          node.querySelectorAll?.(SELECTOR).forEach(watch);
        });
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, []);
}
