import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { ExternalLink, FileIcon, GitHubIcon, LinkedInIcon, MailIcon, SearchIcon } from './Icons';
import SectionLink from './SectionLink';
import ThemeToggle from './ThemeToggle';
import { NAV_LINKS, SECTIONS, hrefFor, isPlainClick, navigateToSection } from '../navigation';
import './Navbar.css';

const DESKTOP_MQ = '(min-width: 980px)';
// The bar keeps to the main sections (Contact is the filled pill); the sheet lists them all
const LINKS = NAV_LINKS.filter((s) => s.id !== 'contact');
const SHEET_LINKS = SECTIONS.filter((s) => s.id !== 'top');

export default function Navbar({ profile, onOpenPalette }) {
  const [scrolled, setScrolled] = useState(false); // false on server + first client render
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const toggleRef = useRef(null);
  const sheetRef = useRef(null);

  const resumeHref = import.meta.env.BASE_URL + profile.resumeLink;
  const initials = profile.name.split(' ').map((w) => w[0]).join('').slice(0, 2);

  // Lift the pill once the page has scrolled
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    const raf = requestAnimationFrame(onScroll); // sync with a restored scroll position
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // Active-section marker + keep the address bar on the section in view
  useEffect(() => {
    if (!('IntersectionObserver' in window)) return undefined;
    const sections = [...document.querySelectorAll('main > section[id]')];
    const mountedAt = performance.now();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const { id } = entry.target;
          setActive(id === 'top' ? '' : id);
          const href = hrefFor(id);
          // A case-study deep link (/projects#project-id) keeps its hash while the
          // Projects section is the active one. It also survives the first moments
          // of a load, when the observer still reports the top of the page before
          // the browser has scrolled to the linked card.
          const { hash } = window.location;
          const deepLink = hash.startsWith('#project-');
          if (deepLink && id !== 'projects' && performance.now() - mountedAt < 2500) return;
          const keep = deepLink && id === 'projects' ? hash : '';
          if (window.location.pathname !== href) {
            window.history.replaceState(null, '', href + window.location.search + keep);
          }
        });
      },
      { rootMargin: '-40% 0px -55% 0px' },
    );
    sections.forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, []);

  // Menu sheet: scroll lock, inert background, focus, Escape, auto-close on desktop
  useEffect(() => {
    if (!open) return undefined;
    const background = [
      document.querySelector('.skip-link'),
      document.getElementById('main'),
      document.querySelector('.site-footer'),
    ].filter(Boolean);

    document.body.classList.add('no-scroll');
    background.forEach((el) => { el.inert = true; });
    sheetRef.current?.querySelector('a')?.focus({ preventScroll: true });

    const onKey = (e) => {
      if (e.key === 'Escape') {
        setOpen(false);
        toggleRef.current?.focus();
      }
    };
    const mq = window.matchMedia(DESKTOP_MQ);
    const onMq = (e) => {
      if (e.matches) setOpen(false);
    };

    document.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      document.body.classList.remove('no-scroll');
      background.forEach((el) => { el.inert = false; });
      document.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  const close = () => setOpen(false);

  // Close the sheet first (releasing scroll lock + inert), then jump to the section.
  // Letting the browser follow the link while the body is locked leaves the page in place.
  const navigateFromSheet = (e, id) => {
    if (!isPlainClick(e)) return;
    e.preventDefault();
    flushSync(() => setOpen(false));
    navigateToSection(id);
  };

  const openPalette = () => {
    flushSync(() => setOpen(false));
    onOpenPalette?.();
  };

  const navClass = ['nav', scrolled ? 'is-scrolled' : '', open ? 'is-open' : ''].filter(Boolean).join(' ');

  return (
    <header className={navClass}>
      <div className="nav__bar">
        <SectionLink to="top" className="nav__brand" onNavigate={close}>
          <span className="nav__mark" aria-hidden="true">{initials}</span>
          <span className="nav__name">{profile.name}</span>
        </SectionLink>

        <nav className="nav__desktop" aria-label="Primary">
          <ul className="nav__links" role="list">
            {LINKS.map(({ id, label }) => (
              <li key={id}>
                <SectionLink
                  to={id}
                  className={active === id ? 'nav__link is-active' : 'nav__link'}
                  aria-current={active === id ? 'page' : undefined}
                >
                  {label}
                </SectionLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="nav__tools">
          <ExternalLink className="btn-icon nav__icon nav__icon--desktop" href={profile.github}>
            <GitHubIcon />
            <span className="sr-only">GitHub</span>
          </ExternalLink>
          <ExternalLink className="btn-icon nav__icon nav__icon--desktop" href={profile.linkedin}>
            <LinkedInIcon />
            <span className="sr-only">LinkedIn</span>
          </ExternalLink>
          <a className="btn-icon nav__icon nav__icon--desktop" href={resumeHref} target="_blank" rel="noopener">
            <FileIcon />
            <span className="sr-only">Resume, PDF (opens in a new tab)</span>
          </a>
          <span className="nav__rule" aria-hidden="true" />

          <button
            type="button"
            className="btn-icon nav__icon"
            onClick={openPalette}
            aria-label="Search and commands"
            aria-keyshortcuts="Meta+K Control+K /"
            title="Search and commands ( / )"
          >
            <SearchIcon />
          </button>

          <ThemeToggle className="nav__icon" />

          <SectionLink to="contact" className="btn btn-primary btn-sm nav__cta" onNavigate={close}>
            Get in touch
          </SectionLink>

          <button
            ref={toggleRef}
            type="button"
            className="btn-icon nav__icon nav__toggle"
            aria-expanded={open}
            aria-controls="mobile-menu"
            onClick={() => setOpen((v) => !v)}
          >
            <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            <span className="nav__toggle-bar" aria-hidden="true" />
            <span className="nav__toggle-bar" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div id="mobile-menu" ref={sheetRef} className="nav__sheet" hidden={!open}>
        <div className="nav__scrim" onClick={close} />
        <nav className="nav__panel" aria-label="Mobile">
          <ul className="nav__sheet-links" role="list">
            {SHEET_LINKS.map(({ id, label }, i) => (
              <li key={id}>
                <a
                  href={hrefFor(id)}
                  className={active === id ? 'nav__sheet-link is-active' : 'nav__sheet-link'}
                  aria-current={active === id ? 'page' : undefined}
                  onClick={(e) => navigateFromSheet(e, id)}
                >
                  <span className="nav__sheet-index" aria-hidden="true">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="nav__sheet-label">{label}</span>
                </a>
              </li>
            ))}
          </ul>
          <div className="nav__sheet-foot">
            <a className="btn btn-primary btn-lg nav__sheet-resume" href={resumeHref} target="_blank" rel="noopener" onClick={close}>
              <FileIcon />
              Resume (PDF)
            </a>
            <a className="btn-icon nav__sheet-icon" href={'mailto:' + profile.email} onClick={close}>
              <MailIcon />
              <span className="sr-only">Email</span>
            </a>
            <ExternalLink className="btn-icon nav__sheet-icon" href={profile.github} onClick={close}>
              <GitHubIcon />
              <span className="sr-only">GitHub</span>
            </ExternalLink>
            <ExternalLink className="btn-icon nav__sheet-icon" href={profile.linkedin} onClick={close}>
              <LinkedInIcon />
              <span className="sr-only">LinkedIn</span>
            </ExternalLink>
          </div>
        </nav>
      </div>
    </header>
  );
}
