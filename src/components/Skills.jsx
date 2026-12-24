import { useEffect, useMemo, useRef, useState } from 'react';
import { CloseIcon, SearchIcon } from './Icons';
import { prefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import './Skills.css';

const ALL = 'all';
const EXIT_MS = 200; // matches --dur: the leaving groups fade before layout changes

const slug = (label) =>
  label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

// Bold the part of a skill name that matches the search text
function Name({ text, query }) {
  if (!query) return text;
  const at = text.toLowerCase().indexOf(query);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="skills__hit">{text.slice(at, at + query.length)}</mark>
      {text.slice(at + query.length)}
    </>
  );
}

export default function Skills({ skills }) {
  const { note } = skills;
  const groups = useMemo(
    () =>
      (skills.groups ?? []).map(({ label, items = [], core = [] }) => ({
        id: slug(label),
        label,
        items: items.map((name) => ({ name, core: core.includes(name) })),
      })),
    [skills.groups],
  );
  const total = groups.reduce((sum, g) => sum + g.items.length, 0);

  const [query, setQuery] = useState('');
  const [active, setActive] = useState(ALL); // the pressed filter
  const [shown, setShown] = useState(ALL); // what is laid out; trails `active` by the exit animation
  const [live, setLive] = useState(false); // entry animation only after the first interaction
  const inputRef = useRef(null);
  const timer = useRef(0);

  useEffect(() => () => clearTimeout(timer.current), []);

  const q = query.trim().toLowerCase();
  const matched = groups.map((g) => ({
    ...g,
    hits: q ? g.items.filter((item) => item.name.toLowerCase().includes(q)) : g.items,
  }));
  const matchedTotal = matched.reduce((sum, g) => sum + g.hits.length, 0);
  const inScope = (id, scope) => scope === ALL || scope === id;
  const visible = matched.filter((g) => inScope(g.id, shown) && g.hits.length > 0);
  const count = matched
    .filter((g) => inScope(g.id, active))
    .reduce((sum, g) => sum + g.hits.length, 0);
  const activeLabel = groups.find((g) => g.id === active)?.label;
  const filtered = active !== ALL || q !== '';

  const select = (id, target) => {
    target?.scrollIntoView?.({
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
      block: 'nearest',
      inline: 'center',
    });
    if (id === active) return;
    setActive(id);
    setLive(true);
    clearTimeout(timer.current);
    if (prefersReducedMotion()) setShown(id);
    else timer.current = setTimeout(() => setShown(id), EXIT_MS);
  };

  const reset = () => {
    clearTimeout(timer.current);
    setQuery('');
    setActive(ALL);
    setShown(ALL);
    setLive(true);
    inputRef.current?.focus();
  };

  let status;
  if (!filtered) status = `Showing all ${total} skills`;
  else if (count === 0) status = `No skills${activeLabel ? ` in ${activeLabel}` : ''}${q ? ` match “${query.trim()}”` : ''}`;
  else {
    status = `Showing ${count} of ${total} skills${activeLabel ? ` in ${activeLabel}` : ''}${
      q ? ` matching “${query.trim()}”` : ''
    }`;
  }

  const filters = [
    { id: ALL, label: 'All', n: matchedTotal },
    ...matched.map((g) => ({ id: g.id, label: g.label, n: g.hits.length })),
  ];

  return (
    <section id="skills" className="section" aria-labelledby="skills-title">
      <div className="container">
       <div className="frame skills__frame">
        <header className="section-head skills__head reveal">
          <p className="label" data-index="04">Skills</p>
          <h2 id="skills-title">
            Technical <em>toolkit</em>
          </h2>
          <p>What I work with, grouped by where it sits in the stack. Pick a group or type a name to narrow it down.</p>
        </header>

        <div className="reveal">
          <div className="skills__tools">
            <div className="skills__search">
              <label className="sr-only" htmlFor="skills-search">
                Search skills
              </label>
              <SearchIcon className="skills__search-icon" />
              <input
                ref={inputRef}
                id="skills-search"
                className="skills__input"
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck="false"
                placeholder="Search skills, for example Rails"
                aria-controls="skills-groups"
                aria-describedby="skills-status"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setLive(true);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && query) {
                    e.preventDefault();
                    e.stopPropagation();
                    setQuery('');
                  }
                }}
              />
              {query && (
                <button
                  type="button"
                  className="skills__clear"
                  aria-label="Clear search"
                  onClick={() => {
                    setQuery('');
                    inputRef.current?.focus();
                  }}
                >
                  <CloseIcon />
                </button>
              )}
            </div>

            <div className="skills__filters" role="group" aria-label="Filter skills by group">
              {filters.map(({ id, label, n }) => (
                <button
                  key={id}
                  type="button"
                  className={`chip skills__filter${n === 0 ? ' is-empty' : ''}`}
                  aria-pressed={active === id}
                  aria-controls="skills-groups"
                  onClick={(e) => select(id, e.currentTarget)}
                >
                  {label}
                  <span className="skills__filter-count">
                    {n}
                    <span className="sr-only"> skills</span>
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="skills__meta">
            <div className="skills__result">
              <p id="skills-status" className="skills__status" role="status" aria-live="polite" aria-atomic="true">
                {status}
              </p>
              {filtered && (
                <button type="button" className="skills__reset" onClick={reset}>
                  Show all
                </button>
              )}
            </div>
            {note && (
              <p className="skills__legend">
                <span className="skills__key" aria-hidden="true" />
                {note}
              </p>
            )}
          </div>

          <ul id="skills-groups" className="skills__groups" role="list" data-live={live} data-count={visible.length}>
            {matched.map((group) => {
              const laidOut = inScope(group.id, shown) && group.hits.length > 0;
              const leaving = laidOut && !inScope(group.id, active);
              const core = group.hits.filter((item) => item.core);
              const rest = group.hits.filter((item) => !item.core);
              const headingId = `skills-group-${group.id}`;
              return (
                <li
                  key={group.id}
                  className={`skills__group${leaving ? ' is-leaving' : ''}`}
                  style={{ '--n': Math.max(0, visible.indexOf(group)) }}
                  hidden={!laidOut}
                  aria-hidden={leaving || undefined}
                >
                 <div className="skills__card">
                  <div className="skills__group-head">
                    <h3 id={headingId} className="skills__group-name">
                      {group.label}
                    </h3>
                    <p className="skills__group-count">
                      {q ? `${group.hits.length} / ${group.items.length}` : group.items.length}
                      <span className="sr-only">{q ? ' skills match' : ' skills'}</span>
                    </p>
                  </div>
                  <div className="skills__lists">
                    {core.length > 0 && (
                      <ul className="skills__list" role="list" aria-label={`${group.label}: core stack`}>
                        {core.map((item) => (
                          <li key={item.name} className="skills__chip">
                            <span>
                              <Name text={item.name} query={q} />
                              <span className="sr-only"> (core)</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {rest.length > 0 && (
                      <ul className="skills__list" role="list" aria-label={`${group.label}: also used`}>
                        {rest.map((item) => (
                          <li key={item.name} className="skills__tag">
                            <span>
                              <Name text={item.name} query={q} />
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                 </div>
                </li>
              );
            })}
          </ul>

          {filtered && count === 0 && (
            <p className="skills__empty">
              Nothing here by that name. Try a shorter search, or another group.
            </p>
          )}
        </div>
       </div>
      </div>
    </section>
  );
}
