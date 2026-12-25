import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import useCountUp from '../hooks/useCountUp';
import useInView from '../hooks/useInView';
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { GitHubIcon } from './Icons';
import { hrefFor } from '../navigation';
import './Projects.css';

const KIND_LABEL = { professional: 'Professional', personal: 'Personal' };
const PREVIEW_TAGS = 4;
// Plain figures count up; version ranges and the like are shown as they are.
const COUNTABLE = /^\d[\d,]*(?:\.\d+)?[%+x]{0,2}$/;
const RANGE = /\s*→\s*/;
const FLIP_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';

const matches = (project, filter) => filter === 'all' || project.categories.includes(filter);

// Keep the address bar shareable: /projects#project-id while a case study is open.
function writeHash(id) {
  const url = hrefFor('projects') + window.location.search + (id ? '#' + id : '');
  window.history.replaceState(window.history.state, '', url);
}

function Metric({ value, label }) {
  const countable = COUNTABLE.test(value);
  const ref = useCountUp(countable ? value : null);
  const range = value.split(RANGE);
  return (
    <div className="pj-metric">
      <dt className="pj-metric__label">{label}</dt>
      {range.length === 2 ? (
        // A range keeps the same large figures and breaks before the arrow when the tile is narrow
        <dd className="pj-metric__value num">
          <span className="pj-metric__part">{range[0]}</span>{' '}
          <span className="pj-metric__part">
            <span className="pj-metric__arrow" aria-hidden="true">→</span>
            <span className="sr-only">to </span>
            {range[1]}
          </span>
        </dd>
      ) : (
        <dd ref={ref} className="pj-metric__value num">{value}</dd>
      )}
    </div>
  );
}

// Ordered flow diagram in blueprint style: nodes joined by wires, top to bottom
// on small screens and one row on wide ones. Nodes arrive one after another the
// first time the diagram is on screen, then a packet hops along the wires.
function Flow({ steps, name }) {
  const ref = useRef(null);
  const inView = useInView(ref, { threshold: 0.15 });
  return (
    <ol
      ref={ref}
      className={'pj-flow' + (inView ? ' is-in' : '')}
      role="list"
      aria-label={name + ' pipeline, ' + steps.length + ' steps in order'}
      style={{ '--steps': steps.length }}
    >
      {steps.map(({ stage, detail }, i) => (
        <li key={stage} className="pj-flow__step" style={{ '--i': i }}>
          <div className="pj-flow__node">
            <span className="pj-flow__port num" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
            <strong className="pj-flow__stage">
              <span className="sr-only">Step {i + 1}: </span>
              {stage}
            </strong>
          </div>
          <span className="pj-flow__wire" aria-hidden="true">
            <span className="pj-flow__packet" />
          </span>
          <p className="pj-flow__detail">{detail}</p>
        </li>
      ))}
    </ol>
  );
}

// One paragraph (a string) or several (a list)
function Prose({ text }) {
  return (
    <div className="pj-prose">
      {[text].flat().map((p) => <p key={p}>{p}</p>)}
    </div>
  );
}

function LeadList({ items }) {
  return (
    <ul className="bullets">
      {items.map(({ lead, text, points }) => (
        <li key={lead}>
          {points ? (
            <>
              <strong>{lead}</strong>
              <ul className="bullets">
                {points.map((point) => <li key={point}>{point}</li>)}
              </ul>
            </>
          ) : (
            <><strong>{lead}.</strong> {text}</>
          )}
        </li>
      ))}
    </ul>
  );
}

// Projects with a public repository link to their source.
function SourceLink({ project }) {
  if (!project.links?.github) return null;
  return (
    <a className="text-link pj-source" href={project.links.github} target="_blank" rel="noopener noreferrer">
      <GitHubIcon /> Source
      <span className="sr-only"> code for {project.name} on GitHub (opens in a new tab)</span>
    </a>
  );
}

const no = (index) => String(index + 1).padStart(2, '0');

// The four aurora tints cycle evenly, so no card outranks another
const tints = (index) => ({
  '--tint': 'var(--aurora-' + ((index % 4) + 1) + ', var(--accent-soft))',
  '--tint-2': 'var(--aurora-' + (((index + 2) % 4) + 1) + ', var(--bg-2))',
});

// Distance from the top of the document, ignoring transforms.
const pageTop = (el) => {
  let y = 0;
  for (let node = el; node; node = node.offsetParent) y += node.offsetTop;
  return y;
};

const onEscape = (fn) => (e) => {
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  fn();
};

// A card never changes size or place: opening it only marks it as selected.
function ProjectCard({ project, index, open, hidden, onToggle, onClose }) {
  const { id, name, stack = [], cardTags = PREVIEW_TAGS } = project;
  const extraTags = stack.length - cardTags;
  const badges = [KIND_LABEL[project.kind], project.categories.includes('ai-ml') ? 'AI and ML' : null].filter(Boolean);

  return (
    // The class list stays constant: useReveal adds .is-visible to this node
    // by hand, and a changed className would wipe it and hide the card again.
    <li
      className="pj-item reveal"
      style={{ '--i': index % 3, ...tints(index) }}
      data-flip=""
      hidden={hidden}
    >
      <article
        id={id}
        className={'pj-card card spotlight' + (open ? ' is-open' : '')}
        aria-labelledby={id + '-title'}
        onKeyDown={open ? onEscape(() => onClose(id, true)) : undefined}
      >
        <div className="pj-card__main">
          <p className="label pj-card__kicker">
            <span className="pj-card__no num" aria-hidden="true">{no(index)}</span>
            {badges.map((b) => (
              <span key={b} className="pj-card__badge">{b}</span>
            ))}
          </p>
          <h3 id={id + '-title'} className="pj-card__title">
            <button
              type="button"
              id={id + '-toggle'}
              className="pj-card__toggle"
              aria-expanded={open}
              aria-controls={id + '-panel'}
              onClick={() => onToggle(id)}
            >
              {name}
            </button>
          </h3>
          <p className="pj-card__summary">{project.summary}</p>
          <ul className="tags pj-card__tags" aria-label={'Main technologies in ' + name}>
            {stack.slice(0, cardTags).map((t) => (
              <li key={t} className="tag">{t}</li>
            ))}
            {extraTags > 0 && (
              <li className="tag pj-card__tag-more">
                +{extraTags}
                <span className="sr-only"> more</span>
              </li>
            )}
          </ul>
        </div>

        <div className="pj-card__foot">
          <span className="pj-card__cue" aria-hidden="true">
            <span className="pj-card__plus" />
            {open ? 'Close case study' : 'Read case study'}
          </span>
          <SourceLink project={project} />
        </div>
      </article>
    </li>
  );
}

// The case study: a full-width grid item placed after the row that holds its
// card, joined to that card by a stem and a caret. Closed studies stay in the
// markup (hidden) right after their own card, so the prerendered page and a
// printout still carry them.
function Study({ project, index, phase, col, cols, onClose, onClosed }) {
  const { id, name, metrics = [], stack = [], pipeline } = project;
  const shown = phase !== null;
  const clipRef = useRef(null);

  // Height to and from auto: grow from nothing on open, collapse to nothing on
  // close, then tell the parent it can be hidden. A swap shows it at full height.
  useLayoutEffect(() => {
    const clip = clipRef.current;
    if (!clip || (phase !== 'opening' && phase !== 'closing')) return undefined;
    if (typeof clip.animate !== 'function' || prefersReducedMotion()) {
      if (phase === 'closing') onClosed(id);
      return undefined;
    }
    const full = clip.getBoundingClientRect().height + 'px';
    const animation = phase === 'opening'
      ? clip.animate([{ height: '0px' }, { height: full }], { duration: 520, easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)' })
      : clip.animate([{ height: full }, { height: '0px' }], { duration: 300, easing: 'ease-in-out', fill: 'forwards' });
    if (phase === 'closing') animation.finished.then(() => onClosed(id), () => {});
    return () => animation.cancel();
    // onClosed only reads a ref, so a new function each render changes nothing
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, id]);

  return (
    <li
      className={'pj-study' + (shown ? ' is-' + phase : '')}
      style={{ '--pj-col': col, '--pj-cols': cols, ...tints(index) }}
      hidden={!shown}
      onKeyDown={shown ? onEscape(() => onClose(id, true)) : undefined}
    >
      <div className="pj-study__clip" ref={clipRef}>
        <div id={id + '-panel'} className="pj-panel" role="region" aria-labelledby={id + '-study-title'}>
          {/* Remounted on every open so the tiles count up and the flow plays again */}
          <div key={shown ? 'open' : 'closed'} className="pj-panel__inner">
            <header className="pj-panel__head">
              <p className="label pj-panel__kicker">
                <span className="num" aria-hidden="true">{no(index)}</span> Case study
              </p>
              <h4 id={id + '-study-title'} className="pj-panel__title" tabIndex={-1}>{project.title ?? name}</h4>
              <button
                type="button"
                className="pj-panel__x"
                aria-label={'Close case study: ' + name}
                onClick={() => onClose(id, true)}
              />
            </header>

            <p className="pj-panel__role">
              <span className="label">Role</span>
              {project.role}
            </p>

            {metrics.length > 0 && (
              <dl className="pj-metrics" aria-label={'Figures for ' + name}>
                {metrics.map((m) => (
                  <Metric key={m.label} value={m.value} label={m.label} />
                ))}
              </dl>
            )}

            <div className="blocks blocks--ruled pj-blocks">
              {project.overview && (
                <section className="block">
                  <h5 className="label">Overview</h5>
                  <Prose text={project.overview} />
                </section>
              )}
              <section className="block">
                <h5 className="label">The problem</h5>
                <Prose text={project.problem} />
              </section>
              <section className="block">
                <h5 className="label">What I built</h5>
                <LeadList items={project.built} />
              </section>
              {pipeline?.length > 0 && (
                <section className="block pj-block--wide">
                  <h5 className="label">How it works</h5>
                  <Flow steps={pipeline} name={name} />
                </section>
              )}
              <section className="block">
                <h5 className="label">Impact</h5>
                <LeadList items={project.impact} />
              </section>
              <section className="block">
                <h5 className="label">Technical stack</h5>
                <ul className="tags">
                  {stack.map((t) => (
                    <li key={t} className="tag">{t}</li>
                  ))}
                </ul>
              </section>
            </div>

            <div className="pj-panel__foot">
              <button type="button" className="btn btn-secondary btn-sm pj-panel__close" onClick={() => onClose(id, true)}>
                Close case study
                <span className="sr-only">: {name}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Projects({ projects }) {
  const { filters = [], projects: all = [] } = projects;

  const [filter, setFilter] = useState('all');
  // { id, phase }: 'opening' grows the panel, 'swap' replaces another open one
  // at full height, 'closing' collapses it before it is hidden again.
  const [study, setStudy] = useState(null);
  const [cols, setCols] = useState(1);
  const scopeRef = useRef(null);
  const gridRef = useRef(null);
  const studyRef = useRef(null); // the latest study, for handlers that outlive a render
  const before = useRef(null); // card positions just before a layout change
  const settle = useRef(null); // { id, opened, focus, instant, prevTop }: what to do once the change is on screen
  const stopResync = useRef(null);

  const openId = study && study.phase !== 'closing' ? study.id : null;

  const show = useCallback((next) => {
    studyRef.current = next;
    setStudy(next);
  }, []);

  // Column count, read from the grid itself so it always agrees with the CSS.
  useLayoutEffect(() => {
    const grid = gridRef.current;
    if (!grid) return undefined;
    const measure = () => {
      const n = window.getComputedStyle(grid).gridTemplateColumns.split(' ').filter(Boolean).length || 1;
      setCols((c) => (c === n ? c : n));
    };
    measure();
    if (!('ResizeObserver' in window)) return undefined;
    const ro = new ResizeObserver(measure);
    ro.observe(grid);
    return () => ro.disconnect();
  }, []);

  // FLIP, first half: remember where every card is on screen.
  const capture = useCallback(() => {
    const scope = scopeRef.current;
    if (!scope || prefersReducedMotion()) return;
    const map = new Map();
    scope.querySelectorAll('[data-flip]').forEach((el) => {
      const r = el.getBoundingClientRect();
      map.set(el, { x: r.left, y: r.top, w: r.width });
    });
    before.current = map;
  }, []);

  useLayoutEffect(() => {
    // Swapping one study for another removes a panel above the new card: hold
    // that card where it was on screen before anything is painted.
    const job = settle.current;
    if (job && job.prevTop != null) {
      const card = document.getElementById(job.id);
      const shift = card ? card.getBoundingClientRect().top - job.prevTop : 0;
      if (Math.abs(shift) > 1) window.scrollBy({ top: shift, behavior: 'instant' });
      job.prevTop = null;
    }

    // FLIP, second half: slide each card from its old place to its new one
    // (transform only), and fade in the ones that were filtered out before.
    const map = before.current;
    before.current = null;
    const scope = scopeRef.current;
    if (!map || !scope) return;
    scope.querySelectorAll('[data-flip]').forEach((el) => {
      if (typeof el.animate !== 'function') return;
      const r = el.getBoundingClientRect();
      if (!r.width) return;
      const prev = map.get(el);
      if (!prev || !prev.w) {
        el.animate(
          [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }],
          { duration: 380, easing: FLIP_EASING },
        );
        return;
      }
      const dx = prev.x - r.left;
      const dy = prev.y - r.top;
      if ((!dx && !dy) || Math.abs(dy) > window.innerHeight * 1.5) return;
      el.animate(
        [{ transform: 'translate(' + dx + 'px, ' + dy + 'px)' }, { transform: 'none' }],
        { duration: 460, easing: FLIP_EASING },
      );
    });
  }, [filter, study]);

  // Once the change is on screen: move focus, and bring the card to rest just
  // under the floating navbar (the root's scroll-padding-top is the nav height,
  // the card adds a small scroll-margin-top), so the study follows it in view.
  useEffect(() => {
    const job = settle.current;
    settle.current = null;
    if (!job) return;
    const card = document.getElementById(job.id);
    if (!card) return;
    if (job.focus === 'panel') document.getElementById(job.id + '-study-title')?.focus({ preventScroll: true });
    if (job.focus === 'toggle') document.getElementById(job.id + '-toggle')?.focus({ preventScroll: true });

    // Measured from layout offsets, not from the card's box on screen: a card can
    // still be mid-transform (scroll reveal, FLIP), which would move the target.
    const align = (behavior) => {
      const pad = parseFloat(window.getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      const margin = parseFloat(window.getComputedStyle(card).scrollMarginTop) || 0;
      window.scrollTo({ top: Math.max(0, pageTop(card) - pad - margin), behavior });
    };
    if (job.opened) {
      align(job.instant || prefersReducedMotion() ? 'instant' : 'smooth');
    } else {
      // Closed: only move if the card itself has ended up off screen.
      const top = card.getBoundingClientRect().top;
      if (top < 80 || top > window.innerHeight * 0.7) align(prefersReducedMotion() ? 'instant' : 'smooth');
    }

    // A deep link lands before fonts and images above have settled. Re-align
    // while the page height changes, until the visitor does anything.
    stopResync.current?.();
    if (job.instant && 'ResizeObserver' in window) {
      const ro = new ResizeObserver(() => align('instant'));
      ro.observe(document.body);
      const interactions = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      let timer = 0;
      const stop = () => {
        ro.disconnect();
        clearTimeout(timer);
        interactions.forEach((ev) => window.removeEventListener(ev, stop));
        stopResync.current = null;
      };
      timer = setTimeout(stop, 4000);
      interactions.forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
      stopResync.current = stop;
    }
  }, [study, filter]);

  useEffect(() => () => stopResync.current?.(), []);

  // The collapse normally ends on animationend; this covers a browser that never fires it.
  useEffect(() => {
    if (study?.phase !== 'closing') return undefined;
    const t = setTimeout(() => {
      if (studyRef.current?.phase === 'closing') show(null);
    }, 600);
    return () => clearTimeout(t);
  }, [study, show]);

  const open = useCallback((id, { instant = false } = {}) => {
    const current = studyRef.current;
    if (current?.id === id && current.phase !== 'closing') return;
    const swap = current !== null && current.id !== id;
    if (swap) capture();
    settle.current = {
      id,
      opened: true,
      instant,
      focus: 'panel',
      prevTop: swap ? document.getElementById(id)?.getBoundingClientRect().top ?? null : null,
    };
    show({ id, phase: swap ? 'swap' : 'opening' });
  }, [capture, show]);

  const close = (id, returnFocus = false) => {
    if (openId !== id) return;
    settle.current = { id, opened: false, focus: returnFocus ? 'toggle' : null };
    show(prefersReducedMotion() ? null : { id, phase: 'closing' });
    writeHash(null);
  };

  const closed = (id) => {
    const current = studyRef.current;
    if (current?.id === id && current.phase === 'closing') show(null);
  };

  const toggle = (id) => {
    if (openId === id) {
      close(id);
      return;
    }
    open(id);
    writeHash(id);
  };

  // Deep links: /projects#project-id opens that case study.
  useEffect(() => {
    const fromHash = () => {
      let id = '';
      try {
        id = decodeURIComponent(window.location.hash.slice(1));
      } catch {
        return;
      }
      const project = all.find((p) => p.id === id);
      if (!project) return;
      setFilter((f) => (matches(project, f) ? f : 'all'));
      open(id, { instant: true });
    };
    const raf = requestAnimationFrame(fromHash);
    window.addEventListener('hashchange', fromHash);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('hashchange', fromHash);
    };
  }, [all, open]);

  const pickFilter = (id) => {
    if (id === filter) return;
    capture();
    const current = all.find((p) => p.id === study?.id);
    // A study whose project is filtered out closes with it.
    if (current && !matches(current, id)) {
      show(null);
      writeHash(null);
    }
    setFilter(id);
  };

  const shown = all.filter((p) => matches(p, filter)).length;
  const activeLabel = filters.find((f) => f.id === filter)?.label ?? 'All';

  // Where the open study goes: after the last card of the row its own card is in.
  const visible = all.map((_, i) => i).filter((i) => matches(all[i], filter));
  const studyIndex = study ? all.findIndex((p) => p.id === study.id) : -1;
  const place = visible.indexOf(studyIndex);
  const col = place < 0 ? 0 : place % cols;
  const anchor = place < 0
    ? studyIndex
    : visible[Math.min(visible.length - 1, (Math.floor(place / cols) + 1) * cols - 1)];

  const studyFor = (index, phase) => (
    <Study
      key={all[index].id + '-study'}
      project={all[index]}
      index={index}
      phase={phase}
      col={col}
      cols={cols}
      onClose={close}
      onClosed={closed}
    />
  );

  return (
    <section id="projects" className="section" aria-labelledby="projects-title">
      <div className="container">
        <div className="frame pj-frame" ref={scopeRef}>
          <header className="section-head reveal">
            <p className="label" data-index="03">Projects</p>
            <h2 id="projects-title">Selected <em>work</em></h2>
            <p>
              A collection of projects from my professional work and personal experiments. Explore
              the platforms and tools I&rsquo;ve worked on, the problems they solve, the engineering
              behind them, and the impact they create.
            </p>
          </header>

          <div className="pj-filters reveal" role="group" aria-label="Filter projects">
            {filters.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                className="chip pj-filter"
                aria-pressed={filter === id}
                onClick={() => pickFilter(id)}
              >
                {label}
                <span className="pj-filter__count num" aria-hidden="true">
                  {all.filter((p) => matches(p, id)).length}
                </span>
              </button>
            ))}
          </div>
          <p className="sr-only" role="status">
            Showing {shown} {shown === 1 ? 'project' : 'projects'}{filter === 'all' ? '' : ' in ' + activeLabel}
          </p>

          <ul className="pj-grid" role="list" ref={gridRef}>
            {all.flatMap((project, index) => {
              const nodes = [
                <ProjectCard
                  key={project.id}
                  project={project}
                  index={index}
                  open={openId === project.id}
                  hidden={!matches(project, filter)}
                  onToggle={toggle}
                  onClose={close}
                />,
              ];
              if (index !== studyIndex) nodes.push(studyFor(index, null));
              if (index === anchor) nodes.push(studyFor(studyIndex, study.phase));
              return nodes;
            })}
          </ul>
        </div>
      </div>
    </section>
  );
}
