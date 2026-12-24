import { useCallback, useEffect, useState } from 'react';
import profile from './data/profile.json';
import experience from './data/experience.json';
import education from './data/education.json';
import projects from './data/projects.json';
import skills from './data/skills.json';
import certifications from './data/certifications.json';
import achievements from './data/achievements.json';
import { PageBackground } from './components/Blueprint';
import Navbar from './components/Navbar';
import ScrollProgress from './components/ScrollProgress';
import CommandPalette from './components/CommandPalette';
import Hero from './components/Hero';
import TerminalDivider from './components/TerminalDivider';
import About from './components/About';
import Experience from './components/Experience';
import Projects from './components/Projects';
import Skills from './components/Skills';
import Achievements from './components/Achievements';
import Contact, { SiteFooter } from './components/Contact';
import useReveal from './hooks/useReveal';
import useSpotlight from './hooks/useSpotlight';
import { idForPath, scrollToSection } from './navigation';

// Section routes: /about, /projects, … land on their section, and the browser's
// back/forward buttons move between sections without a reload.
function useSectionRoutes() {
  useEffect(() => {
    if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual';

    const onPop = () => scrollToSection(idForPath(window.location.pathname) ?? 'top');
    window.addEventListener('popstate', onPop);
    const cleanups = [() => window.removeEventListener('popstate', onPop)];

    const id = idForPath(window.location.pathname);
    if (id && id !== 'top' && !window.location.hash && window.scrollY === 0) {
      scrollToSection(id, { smooth: false });

      // Web fonts and images arriving after that first scroll shift the layout
      // and leave the section sitting low. For a few seconds, re-align whenever
      // the page height changes, until the visitor interacts or scrolls on (the
      // nav observer rewrites the path as they do).
      const resync = () => {
        if (idForPath(window.location.pathname) === id) scrollToSection(id, { smooth: false });
      };
      const ro = 'ResizeObserver' in window ? new ResizeObserver(resync) : null;
      ro?.observe(document.body);
      const interactions = ['wheel', 'touchstart', 'keydown', 'pointerdown'];
      const stop = () => {
        ro?.disconnect();
        clearTimeout(timer);
        interactions.forEach((ev) => window.removeEventListener(ev, stop));
      };
      const timer = setTimeout(stop, 4000);
      interactions.forEach((ev) => window.addEventListener(ev, stop, { passive: true }));
      cleanups.push(stop);
    }

    return () => cleanups.forEach((fn) => fn());
  }, []);
}

// The loading screen is static HTML in index.html (so it paints before any JS
// and lifts on a CSS timer). Once it has faded, drop it from the DOM.
function useLoaderCleanup() {
  useEffect(() => {
    const el = document.getElementById('loader');
    if (!el) return undefined;
    const onEnd = (e) => {
      if (e.target === el) el.remove(); // ignore the mark's own animations bubbling up
    };
    el.addEventListener('animationend', onEnd);
    const t = setTimeout(() => el.remove(), 2500); // belt and braces
    return () => {
      el.removeEventListener('animationend', onEnd);
      clearTimeout(t);
    };
  }, []);
}

// Cmd/Ctrl+K anywhere, or "/" when not typing, opens the command palette.
function usePaletteShortcut(setOpen) {
  useEffect(() => {
    const onKey = (e) => {
      if (e.defaultPrevented) return;
      const key = e.key.toLowerCase();
      if (key === 'k' && (e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
        e.preventDefault();
        setOpen((v) => !v);
        return;
      }
      if (key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target;
      const typing = t instanceof HTMLElement
        && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName));
      if (typing) return;
      e.preventDefault();
      setOpen(true);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [setOpen]);
}

export default function App() {
  const [paletteOpen, setPaletteOpen] = useState(false);
  const openPalette = useCallback(() => setPaletteOpen(true), []);
  const closePalette = useCallback(() => setPaletteOpen(false), []);

  useReveal();
  useSpotlight();
  useLoaderCleanup();
  useSectionRoutes();
  usePaletteShortcut(setPaletteOpen);

  return (
    <>
      <PageBackground />
      <a className="skip-link" href="#main">Skip to content</a>
      <Navbar profile={profile} onOpenPalette={openPalette} />
      <ScrollProgress />
      <main id="main" tabIndex={-1}>
        <Hero profile={profile} />
        <TerminalDivider command="whoami" response="-> about.md" />
        <About profile={profile} education={education} />
        <TerminalDivider command="git log --oneline --author=vishal" short="git log --oneline" response="-> work history" />
        <Experience experience={experience} education={education} />
        <TerminalDivider command="ls ~/projects" response={`-> ${projects.projects.length} projects`} />
        <Projects projects={projects} />
        <TerminalDivider command="cat stack.yml" response={`-> ${skills.groups.length} groups`} />
        <Skills skills={skills} />
        <TerminalDivider command="grep -r certified ./" response={`-> ${certifications.length} certifications`} />
        <Achievements achievements={achievements} certifications={certifications} />
        <TerminalDivider command="curl -X POST /contact" response="-> 200 OK" />
        <Contact profile={profile} />
      </main>
      <SiteFooter profile={profile} />
      <CommandPalette open={paletteOpen} onClose={closePalette} profile={profile} />
    </>
  );
}
