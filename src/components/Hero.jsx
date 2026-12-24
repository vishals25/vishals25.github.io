import SectionLink from './SectionLink';
import Marquee from './Marquee';
import Chomper from './Chomper';
import { ArrowRightIcon, ExternalLink, FileIcon, GitHubIcon, LinkedInIcon, PinIcon } from './Icons';
import './Hero.css';

const BASE = import.meta.env.BASE_URL;

export default function Hero({ profile }) {
  const resumeHref = BASE + profile.resumeLink;
  const roleWords = profile.role.split(' ');
  const roleLast = roleWords.pop();

  return (
    <section id="top" className="hero" aria-labelledby="hero-title">
      <div className="container">
        <div className="frame frame--flush hero__frame">
          <div className="hero__block">
            <p className="chip hero__status hero__anim" style={{ '--i': 0 }}>
              <span className="dot" aria-hidden="true" />
              {profile.availability}
            </p>

            <h1 id="hero-title" className="hero__title">
              {/* The name is real text, always. On load Byte runs along its baseline
                  and the letters appear behind it: a CSS clip only (Hero.css). */}
              <span className="hero__name-wrap">
                <span className="hero__name heading-fade">{profile.name}</span>
                <span className="hero__byte" aria-hidden="true">
                  <svg className="hero__byte-svg" viewBox="0 0 36 40" focusable="false">
                    <g transform="translate(18 22)">
                      <Chomper size={24} />
                    </g>
                  </svg>
                </span>
              </span>
              <span className="sr-only">, </span>
              <span className="hero__role hero__anim" style={{ '--i': 2 }}>
                {roleWords.join(' ')} <em>{roleLast}</em>
              </span>
            </h1>

            <p className="hero__headline hero__anim" style={{ '--i': 3 }}>
              {profile.headline}
            </p>

            <p className="hero__summary hero__anim" style={{ '--i': 4 }}>
              {profile.summary}
            </p>

            <div className="hero__ctas hero__anim" style={{ '--i': 5 }}>
              <SectionLink to="projects" className="btn btn-royal btn-lg">
                View projects
                <ArrowRightIcon />
              </SectionLink>
              <SectionLink to="contact" className="btn btn-secondary btn-lg">
                Get in touch
              </SectionLink>
            </div>

            <ul className="hero__links hero__anim" style={{ '--i': 6 }} aria-label="Profiles, resume and location">
              <li>
                <ExternalLink className="hero__link" href={profile.github}>
                  <GitHubIcon /> GitHub
                </ExternalLink>
              </li>
              <li>
                <ExternalLink className="hero__link" href={profile.linkedin}>
                  <LinkedInIcon /> LinkedIn
                </ExternalLink>
              </li>
              <li>
                <a className="hero__link" href={resumeHref} target="_blank" rel="noopener">
                  <FileIcon /> Resume <span className="hero__link-meta">PDF</span>
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              </li>
              {profile.basedIn && (
                <li className="hero__link hero__place">
                  <PinIcon />
                  <span className="sr-only">Based in </span>
                  {profile.basedIn}
                </li>
              )}
            </ul>
          </div>

          <div className="hero__strip hero__anim" style={{ '--i': 7 }}>
            <p className="label hero__strip-label">Core stack</p>
            <Marquee items={profile.stack} label="Core technologies" className="hero__marquee" />
          </div>
        </div>
      </div>
    </section>
  );
}
