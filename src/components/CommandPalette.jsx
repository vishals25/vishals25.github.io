import { useEffect, useId, useMemo, useRef, useState } from 'react';
import useTheme from '../hooks/useTheme';
import { SECTIONS, navigateToSection } from '../navigation';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  CheckIcon,
  CloseIcon,
  CopyIcon,
  FileIcon,
  GitHubIcon,
  LinkedInIcon,
  MailIcon,
  MoonIcon,
  SearchIcon,
  SunIcon,
} from './Icons';
import './CommandPalette.css';

const openInNewTab = (href) => window.open(href, '_blank', 'noopener,noreferrer');

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and insecure origins: fall back to a hidden field
    const field = document.createElement('textarea');
    field.value = text;
    field.setAttribute('readonly', '');
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.append(field);
    field.select();
    try {
      return document.execCommand('copy');
    } catch {
      return false;
    } finally {
      field.remove();
    }
  }
}

/**
 * Command palette in a native modal <dialog>: the browser traps focus, makes
 * the page behind inert, closes on Escape and returns focus to the opener.
 * Opened with Cmd/Ctrl+K or "/" (wired in App) or the search button in the nav.
 * Works by keyboard (type to filter, arrows, Enter) and by touch (tap a row).
 */
export default function CommandPalette({ open, onClose, profile }) {
  const dialogRef = useRef(null);
  const inputRef = useRef(null);
  const listRef = useRef(null);
  const copyTimer = useRef(0);
  const uid = useId();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const { theme, toggle } = useTheme();

  const commands = useMemo(() => {
    const resumeHref = `${import.meta.env.BASE_URL}${profile.resumeLink}`;
    const toDark = theme !== 'dark';
    return [
      ...SECTIONS.map((s) => ({
        id: `go-${s.id}`,
        group: 'Go to',
        label: s.label,
        hint: `/${s.path}`,
        Icon: ArrowRightIcon,
        run: () => navigateToSection(s.id),
      })),
      {
        id: 'theme',
        group: 'Actions',
        label: `Switch to ${toDark ? 'dark' : 'light'} theme`,
        keywords: 'theme dark light mode appearance colour color sun moon',
        Icon: toDark ? MoonIcon : SunIcon,
        run: () => toggle({ x: window.innerWidth / 2, y: window.innerHeight / 3 }),
      },
      {
        id: 'copy-email',
        group: 'Actions',
        label: 'Copy email address',
        hint: profile.email,
        keywords: 'email mail contact copy',
        Icon: CopyIcon,
        copy: profile.email,
      },
      {
        id: 'email',
        group: 'Actions',
        label: 'Write an email',
        keywords: 'email mail contact message',
        Icon: MailIcon,
        run: () => {
          window.location.href = `mailto:${profile.email}`;
        },
      },
      {
        id: 'resume',
        group: 'Actions',
        label: 'Open resume',
        hint: 'PDF',
        keywords: 'resume cv pdf download',
        Icon: FileIcon,
        run: () => openInNewTab(resumeHref),
      },
      {
        id: 'github',
        group: 'Links',
        label: 'GitHub',
        hint: profile.githubUser ? `@${profile.githubUser}` : '',
        keywords: 'github code repositories source',
        Icon: GitHubIcon,
        external: true,
        run: () => openInNewTab(profile.github),
      },
      {
        id: 'linkedin',
        group: 'Links',
        label: 'LinkedIn',
        keywords: 'linkedin profile network',
        Icon: LinkedInIcon,
        external: true,
        run: () => openInNewTab(profile.linkedin),
      },
    ];
  }, [profile, theme, toggle]);

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return commands;
    return commands.filter((c) => {
      const haystack = `${c.label} ${c.group} ${c.hint ?? ''} ${c.keywords ?? ''}`.toLowerCase();
      return words.every((w) => haystack.includes(w));
    });
  }, [commands, query]);

  const activeIndex = Math.min(active, Math.max(0, results.length - 1));
  const optionId = (cmd) => `${uid}-${cmd.id}`;

  // Keep the native dialog in step with the `open` prop
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      // On touch, focus the list so the keyboard doesn't cover it until asked for
      const coarse = window.matchMedia('(pointer: coarse)').matches;
      listRef.current?.toggleAttribute('autofocus', coarse);
      inputRef.current?.toggleAttribute('autofocus', !coarse);
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Keep the highlighted row in view while arrowing
  useEffect(() => {
    if (!open) return;
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [open, activeIndex, query]);

  useEffect(() => () => window.clearTimeout(copyTimer.current), []);

  const dismiss = () => {
    const dialog = dialogRef.current;
    if (dialog?.open) dialog.close(); // fires onClose below
    else onClose();
  };

  // Fires for Escape, the close button, a backdrop tap and programmatic close
  const handleClose = () => {
    window.clearTimeout(copyTimer.current);
    setQuery('');
    setActive(0);
    setCopied(false);
    onClose();
  };

  const run = (cmd) => {
    if (!cmd) return;
    if (cmd.copy) {
      copyText(cmd.copy).then((ok) => {
        if (!ok) return;
        setCopied(true);
        copyTimer.current = window.setTimeout(dismiss, 900);
      });
      return;
    }
    dismiss();
    cmd.run();
  };

  const onKeyDown = (e) => {
    const last = results.length - 1;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive(activeIndex >= last ? 0 : activeIndex + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive(activeIndex <= 0 ? last : activeIndex - 1);
    } else if (e.key === 'Home' && e.target !== inputRef.current) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && e.target !== inputRef.current) {
      e.preventDefault();
      setActive(last);
    } else if (e.key === 'Enter' && e.target.tagName !== 'BUTTON') {
      e.preventDefault();
      run(results[activeIndex]);
    }
  };

  const groups = [];
  results.forEach((cmd, index) => {
    let group = groups.find((g) => g.name === cmd.group);
    if (!group) {
      group = { name: cmd.group, items: [] };
      groups.push(group);
    }
    group.items.push({ cmd, index });
  });

  return (
    <dialog
      ref={dialogRef}
      className="palette"
      aria-label="Search and commands"
      onClose={handleClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) dismiss(); // the backdrop
      }}
    >
      {/* Key handling for the combobox and the listbox inside */}
      <div className="palette__panel" onKeyDown={onKeyDown}>
        <div className="palette__search">
          <SearchIcon className="palette__search-icon" />
          <input
            ref={inputRef}
            className="palette__input"
            type="text"
            role="combobox"
            aria-label="Search sections and commands"
            aria-expanded="true"
            aria-controls={`${uid}-list`}
            aria-activedescendant={results.length ? optionId(results[activeIndex]) : undefined}
            aria-autocomplete="list"
            placeholder="Jump to a section or run a command"
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="go"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
          />
          <button type="button" className="btn-icon palette__close" onClick={dismiss} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div
          ref={listRef}
          id={`${uid}-list`}
          className="palette__list"
          role="listbox"
          aria-label="Commands"
          tabIndex={-1}
        >
          {groups.map((group) => (
            <div key={group.name} role="group" aria-labelledby={`${uid}-g-${group.name}`} className="palette__group">
              <p className="label palette__group-name" id={`${uid}-g-${group.name}`}>
                {group.name}
              </p>
              {group.items.map(({ cmd, index }) => {
                const done = copied && cmd.copy;
                const Icon = done ? CheckIcon : cmd.Icon;
                return (
                  <div
                    key={cmd.id}
                    id={optionId(cmd)}
                    role="option"
                    aria-selected={index === activeIndex}
                    className={`palette__option${done ? ' is-done' : ''}`}
                    onClick={() => run(cmd)}
                    onPointerMove={(e) => {
                      if (e.pointerType !== 'touch' && index !== activeIndex) setActive(index);
                    }}
                  >
                    <span className="palette__option-icon" aria-hidden="true">
                      <Icon />
                    </span>
                    <span className="palette__option-label">{done ? 'Copied to clipboard' : cmd.label}</span>
                    {cmd.hint && !done ? <span className="palette__option-hint">{cmd.hint}</span> : null}
                    {cmd.external ? <ArrowUpRightIcon className="palette__option-ext" /> : null}
                  </div>
                );
              })}
            </div>
          ))}
          {results.length === 0 ? (
            <p className="palette__empty">
              Nothing matches “{query.trim()}”. Try a section name, “theme” or “email”.
            </p>
          ) : null}
        </div>

        <p className="sr-only" role="status" aria-live="polite">
          {copied ? 'Email address copied to clipboard' : `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
        </p>

        <p className="palette__foot" aria-hidden="true">
          <span><kbd className="kbd">↑</kbd><kbd className="kbd">↓</kbd> move</span>
          <span><kbd className="kbd">↵</kbd> select</span>
          <span><kbd className="kbd">esc</kbd> close</span>
        </p>
      </div>
    </dialog>
  );
}
