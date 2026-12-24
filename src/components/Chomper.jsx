import { useEffect, useRef } from 'react';
import './Chomper.css';

// "Byte": the site's small original character, a friendly chip that travels a
// wire and eats the bits on it. A rounded-square body split into two jaws that
// hinge at the back, one solid eye, two pin legs and a gold antenna. Line art.
//
// It renders an SVG <g> drawn around its own centre in a 24-unit box facing
// right, so it must sit inside an <svg>. The caller moves the outer group
// (transform: translate) and may turn it with the --chomper-turn / --chomper-flip
// variables; add .is-chomping to it (or to its parent) to make the jaws work,
// otherwise they rest half open.
//
//   <g ref={ref} className="my-mover"><Chomper size={22} /></g>
//
// Colours: --chomper-stroke, --chomper-fill (the surface it sits on), --chomper-gold.
export default function Chomper({ size = 22, className }) {
  const s = Math.round((size / 24) * 1000) / 1000;
  return (
    <g className={'chomper' + (className ? ' ' + className : '')}>
      <g className="chomper__turn">
        <g transform={'scale(' + s + ') translate(-10 0)'}>
          <g className="chomper__jaw chomper__jaw--top">
            <path className="chomper__gold" d="M6 -10V-13.4" />
            <circle className="chomper__bead" cx="6" cy="-14.6" r="1.5" />
            <path className="chomper__body" d="M0 0V-5Q0 -10 5 -10H15Q20 -10 20 -5V-2.4L10.5 0" />
            <circle className="chomper__eye" cx="13.2" cy="-5.2" r="1.55" />
          </g>
          <g className="chomper__jaw chomper__jaw--bottom">
            <path className="chomper__body" d="M0 0V5Q0 10 5 10H15Q20 10 20 5V2.4L10.5 0" />
            <path className="chomper__leg" d="M6 10V12.8M13.5 10V12.8" />
          </g>
        </g>
      </g>
    </g>
  );
}

// The same character, large and still: a dotted outline with a few bits (dotted
// rings) leaving its open mouth. A faint background figure. ChomperShape is the
// drawing as an SVG <g> in the same 24-unit box (for use inside another svg);
// ChomperFigure wraps it in its own svg, facing two o'clock. Colour with
// --chomper-stroke; size and place it in CSS or with a transform.
const BITS = [9, 16.5, 24, 31.5];

export function ChomperShape({ angle = -30, bits = 4 }) {
  return (
    <g transform={'rotate(' + angle + ')'}>
      <g transform="translate(-10 0)">
        <g transform="rotate(-15)">
          <path className="chomper-figure__line" d="M6 -10V-13.2" />
          <circle className="chomper-figure__bit" cx="6" cy="-14.8" r="0.9" />
          <path className="chomper-figure__line" d="M0 0V-4.5Q0 -10 5.5 -10H14.5Q20 -10 20 -4.5V-2.6L10.5 0" />
          <circle className="chomper-figure__line chomper-figure__eye" cx="13" cy="-5.3" r="1.7" />
        </g>
        <g transform="rotate(15)">
          <path className="chomper-figure__line" d="M0 0V4.5Q0 10 5.5 10H14.5Q20 10 20 4.5V2.6L10.5 0M6 10V13M13.5 10V13" />
        </g>
      </g>
      {BITS.slice(0, bits).map((x) => (
        <circle key={x} className="chomper-figure__line chomper-figure__ring" cx={x} cy="0" r="1.25" />
      ))}
    </g>
  );
}

export function ChomperFigure({ className }) {
  return (
    <svg
      className={'chomper-figure' + (className ? ' ' + className : '')}
      viewBox="-16 -24 56 42"
      aria-hidden="true"
      focusable="false"
    >
      <ChomperShape />
    </svg>
  );
}

// The buddy: one small Byte that lives in the page background (fixed in the
// left margin on wide screens, hidden where there is no margin) and runs a
// fixed, scripted routine on a 44 second loop: breathe, blink, look left and
// right, walk a few steps and back, eat a bit, hop, sleep, wake. It never
// reacts to the pointer, is not focusable, and is all CSS keyframes (transform
// and opacity). Paused while the tab is hidden; still under reduced motion.
export function ChomperBuddy() {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const sync = () => el.classList.toggle('is-paused', document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);
  return (
    <svg ref={ref} className="buddy" viewBox="0 0 104 72" aria-hidden="true" focusable="false">
      <path className="buddy__ground" d="M4 67H100" />
      <g className="buddy__walk">
        <circle className="buddy__bit" cx="60" cy="42" r="2.4" />
        <path className="buddy__z" d="M46 10h6l-6 7h6" />
        <g className="buddy__hop">
          <g transform="translate(28 42)">
            <g className="buddy__breathe">
              <Chomper size={44} />
            </g>
          </g>
        </g>
      </g>
    </svg>
  );
}
