import { useEffect, useRef } from 'react';
import './TerminalDivider.css';

/*
  TerminalDivider: a decorative band between two sections. One shell line types
  itself as the band scrolls up the viewport, then a quiet response fades in,
  and a hairline carries the divider to the right edge. Purely ornamental:
  aria-hidden, no pointer events, no layout shift.

  The server render and the first client render are the resting state (command
  and response fully shown). The scroll logic starts in an effect, only while
  the band is on screen, and only writes two integer custom properties: --k
  (characters typed of the full command) and --ks (same for the short form).
  The stylesheet reveals the text and places the cursor from those.
*/

const REDUCED = '(prefers-reduced-motion: reduce)';
const PROMPT = '~ $';

// Where typing starts and ends, as a share of the band's trip up the viewport
// (0 = entering at the bottom, 0.5 = centred). Done just before the middle.
const TYPE_FROM = 0.06;
const TYPE_TO = 0.46;

export default function TerminalDivider({ command, response = '', short = '', size = 'md', className = '' }) {
  const ref = useRef(null);
  const full = String(command ?? '');
  const compact = short ? String(short) : full;
  const n = full.length;
  const ns = compact.length;

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') return undefined;

    const mq = window.matchMedia(REDUCED);
    let frame = 0;
    let listening = false;
    let observer = null;
    let lastK = -1;
    let lastKs = -1;

    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || document.documentElement.clientHeight;
      const span = vh + rect.height;
      const raw = span > 0 ? (vh - rect.top) / span : 0.5;
      const t = Math.min(1, Math.max(0, (raw - TYPE_FROM) / (TYPE_TO - TYPE_FROM)));
      const k = Math.floor(t * n + 1e-6);
      const ks = Math.floor(t * ns + 1e-6);
      if (k !== lastK) {
        lastK = k;
        el.style.setProperty('--k', String(k));
      }
      if (ks !== lastKs) {
        lastKs = ks;
        el.style.setProperty('--ks', String(ks));
      }
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(measure);
    };

    const listen = (on) => {
      if (on === listening) return;
      listening = on;
      if (on) {
        window.addEventListener('scroll', schedule, { passive: true });
        window.addEventListener('resize', schedule, { passive: true });
        el.setAttribute('data-live', '');
      } else {
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('resize', schedule);
        el.removeAttribute('data-live');
      }
    };

    const stop = () => {
      if (observer) observer.disconnect();
      observer = null;
      listen(false);
      if (frame) window.cancelAnimationFrame(frame);
      frame = 0;
      lastK = -1;
      lastKs = -1;
      el.removeAttribute('data-armed');
      el.style.removeProperty('--k');
      el.style.removeProperty('--ks');
    };

    const start = () => {
      el.setAttribute('data-armed', '');
      measure();
      observer = new IntersectionObserver(([entry]) => {
        listen(entry.isIntersecting);
        // One last write on the way in and on the way out, so the line is
        // parked fully typed or fully empty and nothing runs out of view.
        schedule();
      });
      observer.observe(el);
    };

    const sync = () => {
      stop();
      if (!mq.matches) start();
    };

    sync();
    mq.addEventListener('change', sync);
    return () => {
      mq.removeEventListener('change', sync);
      stop();
    };
  }, [n, ns]);

  const classes = ['term', `term--${size === 'sm' ? 'sm' : 'md'}`, className].filter(Boolean).join(' ');
  // Characters on the line besides the command: prompt, gaps, cursor, response.
  const extra = PROMPT.length + 2 + (response ? response.length + 2 : 0);

  return (
    <div
      ref={ref}
      className={classes}
      aria-hidden="true"
      style={{ '--n': n, '--ns': ns, '--len': n + extra, '--lens': ns + extra }}
    >
      <div className="term__row">
        <span className="term__rule term__rule--lead" />
        <span className="term__prompt">{PROMPT}</span>
        <span className="term__cmd">
          <span className="term__text term__text--full">{full}</span>
          <span className="term__text term__text--short">{compact}</span>
          <span className="term__cursor" />
        </span>
        {response ? <span className="term__resp">{response}</span> : null}
        <span className="term__rule" />
      </div>
    </div>
  );
}
