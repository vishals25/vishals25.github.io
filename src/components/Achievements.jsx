import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { ArrowUpRightIcon } from './Icons';
import useCountUp from '../hooks/useCountUp';
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import './Achievements.css';

function Chevron({ dir }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={dir === 'prev' ? 'M14.5 6 8.5 12l6 6' : 'm9.5 6 6 6-6 6'} />
    </svg>
  );
}

function NewTab() {
  return <span className="sr-only"> (opens in a new tab)</span>;
}

/* The publication, set like a journal reference */
function Citation({ kind, title, detail, date, link, linkLabel, index }) {
  return (
    <article className="card card--glow glow-2 spotlight ach-cite" style={{ '--i': index }}>
      <p className="label ach-kicker">
        <span className="label--accent">{kind}</span>
        {date && <span className="num">{date}</span>}
      </p>
      <h3 className="ach-cite__title">{title}</h3>
      {detail && <p className="ach-cite__meta">{detail}</p>}
      {link && (
        <a className="text-link ach-cite__link" href={link} target="_blank" rel="noopener noreferrer">
          {linkLabel || 'View'}
          <span className="sr-only">: {title}</span>
          <ArrowUpRightIcon className="icon-arrow-ne" />
          <NewTab />
        </a>
      )}
    </article>
  );
}

/* The degree, as a compact academic record */
function Record({ kind, title, heading, figure, detail, date, index }) {
  const figureRef = useCountUp(figure?.value);

  return (
    <article className="spotlight ach-rec" style={{ '--i': index }}>
      <p className="label ach-kicker">
        <span className="label--accent">{kind}</span>
        <span>Record</span>
      </p>
      <div className="ach-rec__head">
        <h3 className="ach-rec__title">{heading || title}</h3>
        {figure && (
          <p className="ach-rec__figure">
            <span className="sr-only">{figure.label}: </span>
            <span ref={figureRef} className="ach-rec__value num">{figure.value}</span>
            {figure.outOf && <span className="ach-rec__outof num"> / {figure.outOf}</span>}
            <span className="label ach-rec__figlabel" aria-hidden="true">{figure.label}</span>
          </p>
        )}
      </div>
      <dl className="ach-rec__rows">
        {detail && (
          <div className="ach-rec__row">
            <dt className="label">Institution</dt>
            <dd>{detail}</dd>
          </div>
        )}
        {date && (
          <div className="ach-rec__row">
            <dt className="label">Period</dt>
            <dd className="num">{date}</dd>
          </div>
        )}
      </dl>
    </article>
  );
}

/* Blueprint fragment: a connector with an arrowhead running into a small server node */
function Connector() {
  return (
    <span className="ach-cert__wire" aria-hidden="true">
      <span className="ach-cert__junction" />
      <span className="ach-cert__line" />
      <svg className="ach-cert__node" viewBox="0 0 30 16" fill="none" stroke="currentColor" strokeWidth="1" strokeLinecap="round" strokeLinejoin="round">
        <path d="M0 8h7M4.5 5.5 7 8l-2.5 2.5" />
        <rect x="9.5" y="1.5" width="19" height="13" rx="3" />
        <path d="M13 6h6M13 10h6M24 6h.01M24 10h.01" />
      </svg>
    </span>
  );
}

/* One certification: a clean certificate card labelled like a diagram node */
function Ticket({ cert }) {
  return (
    <li className="ach-rail__item">
      <article className="spotlight ach-cert">
        <div className="ach-cert__head">
          <p className="ach-cert__issuer">
            <span className="sr-only">Issuer: </span>
            {cert.issuer}
          </p>
          <Connector />
        </div>
        <div className="ach-cert__body">
          <h4 className="ach-cert__name">{cert.name}</h4>
        </div>
        <div className="ach-cert__foot">
          <p className="ach-cert__date">
            <span className="label">Issued</span>
            <span className="mono num">{cert.date}</span>
          </p>
          {cert.link ? (
            <a className="ach-cert__verify" href={cert.link} target="_blank" rel="noopener noreferrer">
              Verify
              <span className="sr-only"> {cert.name}, issued by {cert.issuer}</span>
              <ArrowUpRightIcon className="icon-arrow-ne" />
              <NewTab />
            </a>
          ) : (
            <span className="ach-cert__nolink">No public link</span>
          )}
        </div>
      </article>
    </li>
  );
}

/* Certifications: a swipeable scroll-snap rail on phones, a grid from 720px */
function CertRail({ certifications }) {
  const railRef = useRef(null);
  const railId = useId();
  const [active, setActive] = useState(0);
  const total = certifications.length;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return undefined;
    let raf = 0;

    const measure = () => {
      raf = 0;
      const items = [...rail.children];
      if (!items.length) return;
      const max = rail.scrollWidth - rail.clientWidth;
      if (max <= 1) return; // grid layout: nothing to track
      let next = 0;
      if (rail.scrollLeft >= max - 2) {
        next = items.length - 1;
      } else {
        const origin = items[0].offsetLeft;
        let best = Infinity;
        items.forEach((item, i) => {
          const d = Math.abs(item.offsetLeft - origin - rail.scrollLeft);
          if (d < best) {
            best = d;
            next = i;
          }
        });
      }
      setActive(next);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };

    rail.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      rail.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  const go = useCallback((index) => {
    const rail = railRef.current;
    const items = rail ? [...rail.children] : [];
    const target = items[Math.max(0, Math.min(items.length - 1, index))];
    if (!target) return;
    rail.scrollTo({
      left: target.offsetLeft - items[0].offsetLeft,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  }, []);

  return (
    <div className="ach-certs reveal" style={{ '--i': 1 }}>
      <div className="ach-certs__head">
        <h3 className="label ach-certs__title">
          Certifications <span className="num ach-certs__count">({total})</span>
        </h3>
        {total > 1 && (
          <div className="ach-certs__controls">
            <p className="ach-certs__pos" aria-live="polite">
              <span className="sr-only">Certification </span>
              <span className="mono num">{active + 1}</span>
              <span className="sr-only"> of </span>
              <span className="mono num" aria-hidden="true"> / </span>
              <span className="mono num">{total}</span>
            </p>
            <button
              type="button"
              className="btn-icon ach-certs__btn"
              aria-label="Previous certification"
              aria-controls={railId}
              disabled={active === 0}
              onClick={() => go(active - 1)}
            >
              <Chevron dir="prev" />
            </button>
            <button
              type="button"
              className="btn-icon ach-certs__btn"
              aria-label="Next certification"
              aria-controls={railId}
              disabled={active === total - 1}
              onClick={() => go(active + 1)}
            >
              <Chevron dir="next" />
            </button>
          </div>
        )}
      </div>

      <ul id={railId} ref={railRef} className="ach-rail" role="list">
        {certifications.map((cert) => (
          <Ticket key={cert.name} cert={cert} />
        ))}
      </ul>

      {total > 1 && (
        <div className="ach-certs__dots" aria-hidden="true">
          {certifications.map((cert, i) => (
            <span key={cert.name} className={i === active ? 'ach-certs__dot is-active' : 'ach-certs__dot'} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function Achievements({ achievements = [], certifications = [] }) {
  if (!achievements.length && !certifications.length) return null;

  return (
    <section id="achievements" className="section" aria-labelledby="achievements-title">
      <div className="container">
        <div className="frame ach-frame">
        <header className="section-head reveal">
          <p className="label" data-index="05">Achievements</p>
          <h2 id="achievements-title">
            Recognition and <em>certifications</em>
          </h2>
        </header>

        <div className="ach">
          {achievements.length > 0 && (
            <div className="ach-top reveal">
              {achievements.map((a, i) =>
                a.layout === 'record' ? (
                  <Record key={a.title} {...a} index={i} />
                ) : (
                  <Citation key={a.title} {...a} index={i} />
                ),
              )}
            </div>
          )}
          {certifications.length > 0 && <CertRail certifications={certifications} />}
        </div>
        </div>
      </div>
    </section>
  );
}
