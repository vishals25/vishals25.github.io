import { useId } from 'react';
import useTheme from '../hooks/useTheme';
import './ThemeToggle.css';

/**
 * Sun and moon in one icon that morphs. It is drawn entirely from [data-theme] in
 * CSS, so the server render and the first client render are identical; only
 * the accessible name changes after mount, and it says what a press will do.
 */
export default function ThemeToggle({ className = '' }) {
  const { theme, toggle } = useTheme();
  const maskId = useId();
  const label = theme ? `Switch to ${theme === 'dark' ? 'light' : 'dark'} theme` : 'Switch colour theme';

  return (
    <button
      type="button"
      className={`btn-icon theme-toggle${className ? ` ${className}` : ''}`}
      onClick={toggle}
      aria-label={label}
      title={label}
    >
      <svg className="theme-toggle__icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
        <mask id={maskId}>
          <rect width="24" height="24" fill="#fff" />
          <circle className="theme-toggle__bite" cx="16.5" cy="7.5" r="6.5" fill="#000" />
        </mask>
        <g className="theme-toggle__rays">
          <path d="M12 1.75v2.5M12 19.75v2.5M1.75 12h2.5M19.75 12h2.5M4.75 4.75l1.77 1.77M17.48 17.48l1.77 1.77M4.75 19.25l1.77-1.77M17.48 6.52l1.77-1.77" />
        </g>
        <g mask={`url(#${maskId})`}>
          <circle className="theme-toggle__disc" cx="12" cy="12" r="4.75" />
        </g>
      </svg>
    </button>
  );
}
