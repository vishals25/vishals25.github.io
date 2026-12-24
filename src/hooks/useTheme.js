import { useCallback, useSyncExternalStore } from 'react';
import { prefersReducedMotion } from './usePrefersReducedMotion';

// The theme lives on <html data-theme="light|dark">. The inline script in
// index.html sets it before first paint (?theme= override, else the stored
// choice, else light: first visits never follow the system preference);
// this module owns it afterwards.
const STORAGE_KEY = 'theme';
const THEME_COLOR = { light: '#F4F7FF', dark: '#060A1C' }; // --bg of each theme
const listeners = new Set();
let wired = false;

const isTheme = (value) => value === 'light' || value === 'dark';

function readTheme() {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function apply(theme) {
  document.documentElement.dataset.theme = theme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', THEME_COLOR[theme]);
  listeners.forEach((notify) => notify());
}

// Circular reveal from `origin` ({ x, y } in viewport px) where the View
// Transitions API exists, a short cross-fade elsewhere, instant with reduced motion.
function swap(theme, origin) {
  const root = document.documentElement;
  if (prefersReducedMotion()) {
    apply(theme);
    return;
  }

  if (typeof document.startViewTransition === 'function') {
    const x = origin?.x ?? window.innerWidth / 2;
    const y = origin?.y ?? 0;
    const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.style.setProperty('--vt-x', `${x}px`);
    root.style.setProperty('--vt-y', `${y}px`);
    root.style.setProperty('--vt-r', `${Math.ceil(radius)}px`);
    root.classList.add('theme-vt');
    const done = () => root.classList.remove('theme-vt');
    try {
      document.startViewTransition(() => apply(theme)).finished.then(done, done);
    } catch {
      done();
      apply(theme);
    }
    return;
  }

  root.classList.add('theme-fade');
  apply(theme);
  window.setTimeout(() => root.classList.remove('theme-fade'), 360);
}

function wire() {
  if (wired) return;
  wired = true;
  // Keep other tabs in step
  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY && isTheme(e.newValue) && e.newValue !== readTheme()) apply(e.newValue);
  });
}

function subscribe(onChange) {
  wire();
  listeners.add(onChange);
  return () => listeners.delete(onChange);
}

function originOf(source) {
  if (!source) return undefined;
  if (typeof source.x === 'number' && typeof source.y === 'number' && !source.currentTarget) {
    return { x: source.x, y: source.y };
  }
  const el = source.currentTarget ?? source.target ?? source;
  if (typeof el?.getBoundingClientRect !== 'function') return undefined;
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

/** Set and remember a theme. `source`: a click event, an element or { x, y } to reveal from. */
export function setTheme(theme, source) {
  if (!isTheme(theme)) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    /* storage blocked: the choice lasts for this page view */
  }
  if (theme !== readTheme()) swap(theme, originOf(source));
}

/** Flip the theme. Pass the click event so the reveal starts at the control. */
export function toggleTheme(source) {
  setTheme(readTheme() === 'dark' ? 'light' : 'dark', source);
}

/**
 * const { theme, toggle, setTheme } = useTheme();
 * theme is null on the server and during hydration, then 'light' | 'dark'.
 * Style with [data-theme] and tokens in CSS; use `theme` only for labels.
 */
export default function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => null);
  const toggle = useCallback((source) => toggleTheme(source), []);
  return { theme, toggle, setTheme };
}
