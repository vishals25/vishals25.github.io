import { useEffect, useRef, useState } from 'react';
import ContactForm from './ContactForm';
import SectionLink from './SectionLink';
import Chomper, { ChomperFigure } from './Chomper';
import useInView from '../hooks/useInView';
import { SECTIONS } from '../navigation';
import {
  ArrowUpIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CopyIcon,
  FileIcon,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
} from './Icons';
import './Contact.css';

// Called from a click handler only. Tries the async clipboard first, then the
// selection-based fallback (older browsers, non-secure contexts).
async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return;
    } catch {
      /* permission denied or unavailable: try the fallback below */
    }
  }
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed';
  ta.style.opacity = '0';
  document.body.appendChild(ta);
  ta.select();
  const ok = document.execCommand('copy');
  document.body.removeChild(ta);
  if (!ok) throw new Error('copy failed');
}

export default function Contact({ profile }) {
  const [copy, setCopy] = useState('idle'); // idle | copied | failed
  const timer = useRef(null);
  const stageRef = useRef(null);
  const inView = useInView(stageRef, { threshold: 0.15 });
  const resumeHref = import.meta.env.BASE_URL + profile.resumeLink;
  const formEndpoint = import.meta.env.VITE_CONTACT_ENDPOINT || profile.contactFormEndpoint;

  useEffect(() => () => clearTimeout(timer.current), []);

  const handleCopy = async () => {
    let next = 'copied';
    try {
      await copyText(profile.email);
    } catch {
      next = 'failed';
    }
    setCopy(next);
    clearTimeout(timer.current);
    // Feedback only; the button is usable again immediately.
    timer.current = setTimeout(() => setCopy('idle'), 2400);
  };

  const copied = copy === 'copied';
  const channels = [
    { href: profile.linkedin, label: 'LinkedIn', detail: 'Connect or message', icon: <LinkedInIcon /> },
    { href: profile.github, label: 'GitHub', detail: '@' + profile.githubUser, icon: <GitHubIcon /> },
    { href: resumeHref, label: 'Resume', detail: 'PDF', icon: <FileIcon /> },
  ];

  return (
    <section id="contact" className="section contact" aria-labelledby="contact-title">
      <div className="container">
        <div ref={stageRef} className={'contact__stage' + (inView ? ' is-in-view' : '') + (formEndpoint ? '' : ' contact__stage--solo')}
        >
          <div className="contact__panel reveal" data-reveal="fade" aria-hidden="true">
            <ChomperFigure className="contact__figure" />
          </div>

          <div className="contact__intro reveal">
            <div className="contact__lede">
            <p className="label" data-index="06">Contact</p>
            <h2 id="contact-title">
              Have a role, a project or a hard problem? Let&rsquo;s <em>talk.</em>
            </h2>
            <p className="contact__lead">
              I&rsquo;m open to new opportunities. Email is the fastest way to reach me.
            </p>
            </div>

            <div className="contact__reach">
            <div className="contact__email">
              <a className="contact__email-link" href={'mailto:' + profile.email}>
                <span>{profile.email}</span>
              </a>
              <div className="contact__actions">
                <a className="contact__mail" href={'mailto:' + profile.email}>
                  <MailIcon />
                  Email me
                </a>
                <button
                  type="button"
                  className={'contact__copy' + (copied ? ' is-copied' : '')}
                  onClick={handleCopy}
                >
                  {copied ? <CheckIcon /> : <CopyIcon />}
                  {copied ? 'Copied' : 'Copy'}
                  <span className="sr-only"> email address</span>
                </button>
                {/* Decoration: a wire of bit dots comes in from the edge of the panel;
                    Byte eats along it once and rests beside the buttons. */}
                <span className="contact__wire" aria-hidden="true">
                  <span className="contact__wire-line" />
                  <span className="contact__bits">
                    <span className="contact__bits-row" />
                  </span>
                  <span className="contact__byte">
                    <svg className="contact__byte-svg" viewBox="0 0 36 40" width="36" height="40" focusable="false">
                      <g transform="translate(18 21)">
                        <Chomper size={20} />
                      </g>
                    </svg>
                  </span>
                </span>
              </div>
              <span className="sr-only" role="status">
                {copied ? 'Email address copied to clipboard' : ''}
                {copy === 'failed' ? 'Could not copy. The address is ' + profile.email : ''}
              </span>
              {copy === 'failed' && (
                <p className="contact__copy-failed">Couldn&rsquo;t copy here. Press and hold the address instead.</p>
              )}
            </div>

            <ul className="contact__channels" role="list">
              {channels.map(({ href, label, detail, icon }) => (
                <li key={label}>
                  <a className="contact__channel" href={href} target="_blank" rel="noopener noreferrer">
                    <span className="contact__channel-icon">{icon}</span>
                    <span className="contact__channel-text">
                      <strong>{label}</strong>
                      <span>{detail}</span>
                    </span>
                    <ArrowUpRightIcon />
                    <span className="sr-only"> (opens in a new tab)</span>
                  </a>
                </li>
              ))}
            </ul>
            </div>
          </div>

          {formEndpoint && (
            <div className="contact__form reveal" style={{ '--i': 2 }}>
              <h3>Send a message</h3>
              <ContactForm endpoint={formEndpoint} email={profile.email} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function SiteFooter({ profile }) {
  const year = new Date().getFullYear();
  const initials = profile.name.split(' ').map((w) => w[0]).join('').slice(0, 2);
  const resumeHref = import.meta.env.BASE_URL + profile.resumeLink;
  const sections = SECTIONS.filter((s) => s.id !== 'top');
  const elsewhere = [
    { href: profile.github, label: 'GitHub' },
    { href: profile.linkedin, label: 'LinkedIn' },
    { href: resumeHref, label: 'Resume (PDF)' },
  ];

  return (
    <footer className="site-footer">
      <div className="container">
        <div className="site-footer__inner">
          <div className="site-footer__brand">
            <SectionLink to="top" className="site-footer__mark">
              <span className="site-footer__badge" aria-hidden="true">{initials}</span>
              {profile.name}
            </SectionLink>
            <p>
              {profile.role} · {profile.basedIn}
            </p>
          </div>

          <nav className="site-footer__nav" aria-label="Footer">
            <div>
              <p className="label" id="footer-sections">Sections</p>
              <ul className="site-footer__links site-footer__links--cols" role="list" aria-labelledby="footer-sections">
                {sections.map(({ id, label }) => (
                  <li key={id}>
                    <SectionLink to={id}>{label}</SectionLink>
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="label" id="footer-elsewhere">Elsewhere</p>
              <ul className="site-footer__links" role="list" aria-labelledby="footer-elsewhere">
                <li>
                  <a href={'mailto:' + profile.email}>Email</a>
                </li>
                {elsewhere.map(({ href, label }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer">
                      {label}
                      <span className="sr-only"> (opens in a new tab)</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          <div className="site-footer__base">
            <p className="site-footer__colophon">
              &copy; <span suppressHydrationWarning>{year}</span> {profile.name}. Set in Instrument
              Sans, Fraunces and JetBrains Mono; built with React and Vite.
            </p>
            <SectionLink to="top" className="btn btn-secondary btn-sm site-footer__top">
              <ArrowUpIcon />
              Back to top
            </SectionLink>
          </div>
        </div>
      </div>
    </footer>
  );
}
