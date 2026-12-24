import { hrefFor, isPlainClick, navigateToSection } from '../navigation';

/**
 * Anchor to a section route; scrolls in-page on a plain click, works as a real
 * link otherwise (new tab, no JS, crawlers).
 *
 *   <SectionLink to="projects" className="btn btn-primary">View projects</SectionLink>
 *
 * `to` is a section id from src/navigation.js. `onNavigate` runs just before
 * the scroll (use it to close a menu). Other props go to the <a>.
 */
export default function SectionLink({ to, onNavigate, onClick, children, ...rest }) {
  const handleClick = (e) => {
    onClick?.(e);
    if (e.defaultPrevented || !isPlainClick(e)) return;
    e.preventDefault();
    onNavigate?.();
    navigateToSection(to);
  };
  return (
    <a href={hrefFor(to)} onClick={handleClick} {...rest}>
      {children}
    </a>
  );
}
