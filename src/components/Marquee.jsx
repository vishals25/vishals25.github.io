/**
 * A strip of short items that scrolls sideways for ever. Pauses on hover and on
 * keyboard focus; under reduced motion it is a static, wrapped, centred row.
 * Styles are global (.marquee in index.css).
 *
 *   <Marquee items={profile.stack} label="Core technologies" />
 *   <Marquee items={logos} label="Tools" reverse duration={50} renderItem={(x) => <b>{x.name}</b>} itemKey={(x) => x.id} />
 *
 * items       array of strings (or anything, with renderItem)
 * label       accessible name of the list (required: say what the items are)
 * reverse     scroll left to right
 * duration    seconds for one full pass (default 36)
 * renderItem  (item, index) => node            itemKey  (item, index) => key
 * className   added to the root
 */
export default function Marquee({ items, label, reverse = false, duration, renderItem, itemKey, className = '' }) {
  const render = renderItem ?? ((item) => item);
  const key = itemKey ?? ((item, i) => (typeof item === 'string' ? item : i));
  const track = (hidden) => (
    <ul className="marquee__track" role="list" aria-label={hidden ? undefined : label} aria-hidden={hidden ? 'true' : undefined}>
      {items.map((item, i) => (
        <li key={key(item, i)} className="marquee__item">
          {render(item, i)}
        </li>
      ))}
    </ul>
  );

  return (
    <div
      className={`marquee${reverse ? ' marquee--reverse' : ''}${className ? ` ${className}` : ''}`}
      style={duration ? { '--marquee-dur': `${duration}s` } : undefined}
    >
      {track(false)}
      {track(true)}
    </div>
  );
}
