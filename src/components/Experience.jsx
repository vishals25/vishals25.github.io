import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { ArrowRightIcon } from './Icons';
import './Experience.css';

// Where on the screen the timeline "pen" sits: the line is drawn down to this
// fraction of the viewport height as the visitor scrolls.
const PEN = 0.62;

const isCurrent = (role) => /present/i.test(role.period ?? '');

// Layout effects do nothing on the server; this keeps the prerender quiet
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

// A second activation this soon after the first is a bounce (double tap,
// double click), not a decision to undo it
const BOUNCE_MS = 220;
// Space kept between a revealed entry and the edges of the viewport
const EDGE_GAP = 24;
const SCROLL_KEYS = new Set(['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', 'Tab']);

/** How long a panel of this height takes to open or close: taller ones get longer. */
const durationFor = (height) => Math.round(Math.min(620, Math.max(320, 280 + height * 0.2)));

// Matches --ease-in-out, which the panel's height transition uses
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Height hidden under the fixed navbar (the page's scroll-padding-top). */
function topOffset() {
  const value = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop);
  return Number.isFinite(value) ? value : 88;
}

/**
 * Keeps the control the visitor just used where it is on screen while entries
 * change height around it, and eases it to a new position when it has to move
 * (it was off screen, or the entry it opened runs below the fold). The page is
 * scrolled frame by frame against the element's measured position, so it works
 * the same with or without the browser's own scroll anchoring. Any scroll
 * input from the visitor hands control straight back to them.
 */
function useScrollHold() {
  const job = useRef(null);

  const release = useCallback(() => {
    const current = job.current;
    if (!current) return;
    job.current = null;
    cancelAnimationFrame(current.raf);
    window.removeEventListener('wheel', current.onInput);
    window.removeEventListener('touchmove', current.onInput);
    window.removeEventListener('keydown', current.onKey);
  }, []);

  const hold = useCallback(({ anchor, from, to, duration }) => {
    release();
    const settle = (want, tolerance) => {
      const delta = anchor.getBoundingClientRect().top - want;
      if (Math.abs(delta) >= tolerance) window.scrollBy({ top: delta, behavior: 'instant' });
    };
    if (duration <= 0) {
      settle(to, 0.5);
      return;
    }
    const current = { raf: 0, onInput: release, onKey: (e) => SCROLL_KEYS.has(e.key) && release() };
    const started = performance.now();
    const frame = (now) => {
      if (job.current !== current) return;
      const t = Math.min(1, Math.max(0, (now - started) / duration));
      settle(from + (to - from) * easeInOut(t), t < 1 ? 1 : 0.5);
      // One extra frame past the end, so the last step of the height transition is covered
      if (now - started < duration + 80) current.raf = requestAnimationFrame(frame);
      else release();
    };
    job.current = current;
    window.addEventListener('wheel', current.onInput, { passive: true });
    window.addEventListener('touchmove', current.onInput, { passive: true });
    window.addEventListener('keydown', current.onKey);
    current.raf = requestAnimationFrame(frame);
  }, [release]);

  useEffect(() => release, [release]);
  return hold;
}

/**
 * Draws the timeline as the page scrolls: sets --xp-progress (0 to 1) on the
 * rail and marks each marker as reached once the line has passed it. Without JS,
 * or with reduced motion, the CSS default is a finished line and filled markers.
 */
function useTimelineDraw(listRef) {
  useEffect(() => {
    const list = listRef.current;
    if (!list || !('IntersectionObserver' in window)) return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const rail = list.querySelector('.xp__rail');
    if (!rail) return undefined;

    let raf = 0;
    let listening = false;

    const paint = () => {
      raf = 0;
      const pen = window.innerHeight * PEN;
      const rect = rail.getBoundingClientRect();
      const progress = rect.height > 0 ? Math.min(1, Math.max(0, (pen - rect.top) / rect.height)) : 1;
      rail.style.setProperty('--xp-progress', progress.toFixed(4));
      list.querySelectorAll('.xp__marker, .xp__step-dot').forEach((dot) => {
        const box = dot.getBoundingClientRect();
        dot.classList.toggle('is-reached', box.top + box.height / 2 <= pen);
      });
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };

    const start = () => {
      if (listening) return;
      listening = true;
      window.addEventListener('scroll', schedule, { passive: true });
      window.addEventListener('resize', schedule, { passive: true });
    };
    const stop = () => {
      if (!listening) return;
      listening = false;
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };

    list.classList.add('xp--live');
    paint();

    // Only listen to scroll while the timeline is on (or near) the screen
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          start();
          schedule();
        } else {
          stop();
        }
      },
      { rootMargin: '200px 0px' },
    );
    io.observe(list);

    // Opening or closing an entry changes the line's length
    const ro = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
    ro?.observe(list);

    return () => {
      io.disconnect();
      ro?.disconnect();
      stop();
      cancelAnimationFrame(raf);
      list.classList.remove('xp--live');
      rail.style.removeProperty('--xp-progress');
    };
  }, [listRef]);
}

function Highlights({ items }) {
  if (!items?.length) return null;
  return (
    <ul className="bullets xp__highlights">
      {items.map((item) => {
        const point = typeof item === 'string' ? { text: item } : item;
        return (
          <li key={point.lead ?? point.text}>
            {point.lead && <strong>{point.lead}. </strong>}
            {point.text}
          </li>
        );
      })}
    </ul>
  );
}

function EmploymentTag({ value }) {
  if (!value) return null;
  return <span className={`xp__type${value === 'Full-time' ? ' xp__type--ft' : ''}`}>{value}</span>;
}

// Holding Enter or Space down must not flip the entry on every key repeat
const ignoreKeyRepeat = (e) => {
  if (e.repeat && (e.key === 'Enter' || e.key === ' ')) e.preventDefault();
};

function Entry({ role, index, open, onToggle }) {
  const uid = useId();
  const panelId = `${uid}-panel`;
  const steps = role.roles ?? [];
  // Roles are listed newest first; the path reads oldest to newest
  const path = steps.length > 1 ? [...steps].reverse().map((s) => s.title) : null;

  return (
    // The class list never changes after the first render: useReveal adds
    // .is-visible to this element from outside React, and a className that
    // followed the open state would wipe it and hide the whole entry again.
    <li className={`xp__item reveal${isCurrent(role) ? ' is-current' : ''}`} data-open={open ? 'true' : 'false'} style={{ '--i': Math.min(index, 4) }}>
      <span className="xp__marker" aria-hidden="true" />

      <div className="xp__aside">
        <p className="xp__period">{role.period}</p>
        <h3 className="xp__company">{role.company}</h3>
        {role.location && <p className="xp__location">{role.location}</p>}
        {isCurrent(role) && (
          <p className="xp__now">
            <span className="dot" aria-hidden="true" />
            Current role
          </p>
        )}
      </div>

      <article className="xp__body spotlight" aria-label={`${role.title} at ${role.company}`}>
        <button
          type="button"
          className="xp__toggle"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={onToggle}
          onKeyDown={ignoreKeyRepeat}
        >
          <span className="xp__toggle-text">
            <span className="xp__title">{role.title}</span>
            <span className="sr-only"> at {role.company}, </span>
            <EmploymentTag value={role.employment} />
          </span>
          <span className="xp__chevron" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" focusable="false">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
          <span className="sr-only">, details</span>
        </button>

        {path && (
          <p className="xp__path">
            <span className="sr-only">Progression: </span>
            {path.map((title, i) => (
              <span key={title} className="xp__path-step">
                {i > 0 && <ArrowRightIcon className="xp__path-arrow" />}
                {i > 0 && <span className="sr-only">then </span>}
                {title}
              </span>
            ))}
          </p>
        )}

        {role.summary && <p className="xp__summary">{role.summary}</p>}

        <div id={panelId} className="xp__panel" inert={!open}>
          <div className="xp__panel-inner">
            <div className="xp__details">
              {steps.length > 0 ? (
                <ol className="xp__steps" aria-label={`Roles held at ${role.company}, newest first`}>
                  {steps.map((step, i) => (
                    <li key={`${step.title}-${step.period}`} className="xp__step">
                      <span className="xp__step-dot" aria-hidden="true" />
                      <p className="xp__step-kicker label">
                        <span className="xp__step-count">Step {steps.length - i} of {steps.length}</span>
                        {step.change && <span className="xp__step-change">{step.change}</span>}
                      </p>
                      <h4 className="xp__step-title">
                        {step.title}
                        <EmploymentTag value={step.employment} />
                      </h4>
                      <p className="xp__step-period">{step.period}</p>
                      <Highlights items={step.highlights} />
                    </li>
                  ))}
                </ol>
              ) : (
                <Highlights items={role.highlights} />
              )}

              {(role.tech?.length > 0 || role.caseStudy) && (
                <div className="xp__footer">
                  {role.tech?.length > 0 && (
                    <ul className="tags" aria-label={`Technologies used at ${role.company}`}>
                      {role.tech.map((t) => (
                        <li key={t} className="tag">{t}</li>
                      ))}
                    </ul>
                  )}
                  {role.caseStudy && (
                    <a className="text-link xp__case" href={`#${role.caseStudy}`}>
                      Read case study <ArrowRightIcon className="icon-arrow-e" />
                    </a>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function Experience({ experience = [], education = [] }) {
  const listRef = useRef(null);
  // The current role starts open; everything else is collapsed to its summary
  const [openSet, setOpenSet] = useState(() => {
    const current = experience.findIndex(isCurrent);
    return new Set(experience.length ? [current === -1 ? 0 : current] : []);
  });

  const hold = useScrollHold();
  const pending = useRef(null);      // the control just used, and where it was on screen
  const lastUse = useRef(new Map()); // control -> time of its last accepted activation

  useTimelineDraw(listRef);

  // True when this activation follows the previous one on the same control too closely
  const isBounce = (key, e) => {
    const last = lastUse.current.get(key);
    if (last !== undefined && e.timeStamp - last < BOUNCE_MS) return true;
    lastUse.current.set(key, e.timeStamp);
    return false;
  };

  // Before the state changes: give each affected entry a duration that suits
  // its height, and remember where the control sits so it can be held there.
  const prepare = (e, indices, opening) => {
    const control = e.currentTarget;
    control.focus({ preventScroll: true }); // Safari does not focus a clicked button
    const bodies = listRef.current?.querySelectorAll('.xp__body') ?? [];
    let duration = 0;
    indices.forEach((i) => {
      const inner = bodies[i]?.querySelector('.xp__panel-inner');
      if (!inner) return;
      const ms = durationFor(inner.scrollHeight);
      bodies[i].style.setProperty('--xp-dur', `${ms}ms`);
      duration = Math.max(duration, ms);
    });
    pending.current = {
      anchor: control,
      top: control.getBoundingClientRect().top,
      duration: prefersReducedMotion() ? 0 : duration,
      opening,
    };
  };

  const toggle = (index, e) => {
    if (isBounce(index, e)) return;
    const opening = !openSet.has(index);
    prepare(e, [index], opening);
    setOpenSet((prev) => {
      const next = new Set(prev);
      if (opening) next.add(index);
      else next.delete(index);
      return next;
    });
  };

  const allOpen = experience.length > 0 && openSet.size === experience.length;
  const toggleAll = (e) => {
    if (isBounce('all', e)) return;
    const changing = experience.map((_, i) => i).filter((i) => openSet.has(i) === allOpen);
    prepare(e, changing, false);
    setOpenSet(allOpen ? new Set() : new Set(experience.map((_, i) => i)));
  };

  // After the new state is in the DOM and before it paints: decide where the
  // control should end up, then hold it (or ease it) there while heights change.
  useIsoLayoutEffect(() => {
    const request = pending.current;
    pending.current = null;
    if (!request || !request.anchor.isConnected) return;
    const { anchor, top: from, duration, opening } = request;
    const viewport = window.innerHeight;
    const offset = topOffset();
    const box = anchor.getBoundingClientRect();

    // A control used from the keyboard while scrolled out of view comes back in
    let to = from;
    if (from < offset) to = offset;
    else if (from + box.height > viewport - EDGE_GAP) to = Math.max(offset, viewport - EDGE_GAP - box.height);

    // An entry that opens past the bottom edge is lifted just far enough to
    // show it. A tall one only has to show a good first part (a little over
    // half a screen), so its header moves as little as possible, and never
    // further than the top of the page area.
    const body = opening ? anchor.closest('.xp__body') : null;
    const panel = body?.querySelector('.xp__panel');
    if (panel) {
      const grown = panel.firstElementChild.scrollHeight - panel.getBoundingClientRect().height;
      const full = body.getBoundingClientRect().bottom - box.top + grown;
      const overflow = to + Math.min(full, Math.max(320, viewport * 0.55)) + EDGE_GAP - viewport;
      if (overflow > 0) to = Math.max(offset, to - overflow);
    }

    hold({ anchor, from, to, duration });
  }, [openSet, hold]);

  return (
    <section id="experience" className="section" aria-labelledby="experience-title">
      <div className="container">
        <div className="frame xp__frame">
        <div className="xp__top">
          <header className="section-head xp__head reveal">
            <p className="label" data-index="02">Experience</p>
            <h2 id="experience-title">Where I&rsquo;ve <em>worked</em></h2>
          </header>
          {experience.length > 1 && (
            <button type="button" className="btn btn-secondary btn-sm xp__all reveal" onClick={toggleAll}>
              {allOpen ? 'Collapse all' : 'Expand all'}
            </button>
          )}
        </div>

        <ol className="xp" role="list" ref={listRef}>
          <li className="xp__rail" aria-hidden="true" role="presentation">
            <span className="xp__rail-fill" />
          </li>
          {experience.map((role, index) => (
            <Entry
              key={`${role.company}-${role.period}`}
              role={role}
              index={index}
              open={openSet.has(index)}
              onToggle={(e) => toggle(index, e)}
            />
          ))}
        </ol>

        {education.length > 0 && (
          <div className="xp__education reveal">
            <h3 className="label">Education</h3>
            {education.map((edu) => (
              <div className="xp__edu" key={edu.institution}>
                <div>
                  <p className="xp__edu-degree">{edu.degree}</p>
                  <p className="xp__edu-school">{edu.institution}</p>
                </div>
                <p className="xp__edu-side">
                  <span>{edu.period}</span>
                  {edu.cgpa && <span className="xp__edu-cgpa">CGPA {edu.cgpa}</span>}
                </p>
              </div>
            ))}
          </div>
        )}
        </div>
      </div>
    </section>
  );
}
