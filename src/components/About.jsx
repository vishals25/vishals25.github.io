import { useRef, useState } from 'react';
import SectionLink from './SectionLink';
import { ArrowRightIcon } from './Icons';
import useCountUp from '../hooks/useCountUp';
import './About.css';

const BASE = import.meta.env.BASE_URL;

// "plain *emphasised* plain" -> text with one <em>
function withEmphasis(text) {
  return String(text ?? '')
    .split('*')
    .map((part, i) => (i % 2 === 1 ? <em key={i}>{part}</em> : part));
}

function Stat({ value, label, detail, index }) {
  const ref = useCountUp(value);
  return (
    <li className="about__stat spotlight reveal" style={{ '--i': index }}>
      <span ref={ref} className="stat__value about__stat-value">{value}</span>
      <span className="about__stat-label">{label}</span>
      {detail && <span className="about__stat-detail">{detail}</span>}
    </li>
  );
}

export default function About({ profile, education = [] }) {
  const about = profile.about ?? {};
  const blocks = about.blocks ?? [];
  const school = education[0];
  const [active, setActive] = useState(0);
  const tabRefs = useRef([]);

  const [cgpa, cgpaScale] = (school?.cgpa ?? '').split('/').map((s) => s.trim());
  const stats = [
    ...(about.stats ?? []),
    profile.stack?.length && {
      value: String(profile.stack.length),
      label: about.stackStatLabel ?? 'Technologies in my core stack',
      detail: about.stackStatDetail,
    },
    cgpa && {
      value: cgpa,
      label: cgpaScale ? `CGPA out of ${cgpaScale}` : 'CGPA',
      detail: school.institution,
    },
  ].filter(Boolean);

  const onTabKeyDown = (e) => {
    const last = blocks.length - 1;
    let next = null;
    if (e.key === 'ArrowRight') next = active === last ? 0 : active + 1;
    else if (e.key === 'ArrowLeft') next = active === 0 ? last : active - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <div className="container">
        <div className="frame about__frame about__spread">
        <header className="section-head about__head reveal">
          <p className="label" data-index="01">About</p>
          <h2 id="about-title">
            {withEmphasis(about.title ?? 'About me')}
          </h2>
        </header>

        <p className="about__statement reveal">
          <span className="about__statement-lead">{about.statement ?? profile.headline}</span>{' '}
          <span className="about__statement-rest">{about.summary ?? profile.summary}</span>
        </p>

        <div className="about__aside reveal">
          <figure className="about__print">
            <span className="about__pin" aria-hidden="true" />
            <picture>
              <source type="image/webp" srcSet={`${BASE}me-sm.webp`} />
              <img
                className="about__photo"
                src={`${BASE}me-sm.jpg`}
                width="480"
                height="600"
                alt={`Portrait of ${profile.name}`}
                loading="lazy"
                decoding="async"
              />
            </picture>
            {about.photoCaption && <figcaption className="about__caption">{about.photoCaption}</figcaption>}
          </figure>

          {school && (
            <dl className="about__edu">
              <dt className="label">Education</dt>
              <dd>
                <span className="about__edu-degree">{school.degree}</span>
                <span className="about__edu-meta">{school.institution}</span>
                <span className="about__edu-meta">
                  {school.period}
                  {school.cgpa && <> · <span className="about__edu-cgpa">CGPA {school.cgpa}</span></>}
                </span>
              </dd>
            </dl>
          )}
        </div>

        {stats.length > 0 && (
          <ul className="about__stats" role="list" aria-label="At a glance">
            {stats.map((stat, i) => (
              <Stat key={stat.label} index={i} {...stat} />
            ))}
          </ul>
        )}

        {blocks.length > 0 && (
          <div className="about__blocks reveal">
            <div className="about__tabs" role="tablist" aria-label="About me">
              {blocks.map((block, i) => (
                <button
                  key={block.id}
                  ref={(el) => {
                    tabRefs.current[i] = el;
                  }}
                  type="button"
                  role="tab"
                  id={`about-tab-${block.id}`}
                  className="about__tab"
                  aria-selected={i === active}
                  aria-controls={`about-panel-${block.id}`}
                  tabIndex={i === active ? 0 : -1}
                  onClick={() => setActive(i)}
                  onKeyDown={onTabKeyDown}
                >
                  {block.tab ?? block.label}
                </button>
              ))}
            </div>

            {blocks.map((block, i) => (
              <div
                key={block.id}
                role="tabpanel"
                id={`about-panel-${block.id}`}
                aria-labelledby={`about-tab-${block.id}`}
                className={`about__panel${i === active ? ' is-active' : ''}`}
              >
                <h3 className="label about__panel-label">{block.label}</h3>
                <div className="about__panel-body">
                  <ul className="bullets about__bullets">
                    {block.items.map((item) => (
                      <li key={item.lead}>
                        <strong>{item.lead}</strong> {item.text}
                      </li>
                    ))}
                  </ul>
                  {block.cta && (
                    <SectionLink to={block.cta.to} className="text-link about__cta">
                      {block.cta.label}
                      <ArrowRightIcon className="icon-arrow-e" aria-hidden="true" />
                    </SectionLink>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        </div>
      </div>
    </section>
  );
}
