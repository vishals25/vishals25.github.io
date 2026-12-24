import { useEffect, useRef, useState } from 'react';
import Chomper, { ChomperBuddy, ChomperShape } from './Chomper';
import './Blueprint.css';

// Blueprint: the system-architecture diagram a backend developer draws, used as
// the site's recurring motif. It traces a request through the stack:
// client → DNS → CDN edge → front end → REST API → cache and database, with
// side branches for a job queue and object storage. Decorative only.
//
// All geometry is plain data, rounded once, so the server and the browser
// write identical markup. Packets move with transform + opacity keyframes that
// are generated from the same waypoints as the wires they travel on.

const r1 = (v) => Math.round(v * 10) / 10;

const ICONS = {
  globe: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM1.5 8h13M8 1.5c-2.6 2-2.6 11 0 13M8 1.5c2.6 2 2.6 11 0 13',
  route: 'M3 3.5h7l3 2.5-3 2.5H3ZM8 8.5v6',
  shield: 'M8 1.5l5.5 2v4.2c0 3.2-2.3 5.6-5.5 6.8-3.2-1.2-5.5-3.6-5.5-6.8V3.5Z',
  browser: 'M3.5 2.5h9a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-9a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2ZM1.5 6h13M6 9l-1.6 1.5L6 12M10 9l1.6 1.5L10 12',
  server: 'M2 2.5h12v4.5H2ZM2 9h12v4.5H2ZM4.5 4.75h1M4.5 11.25h1',
  bolt: 'M9 1.5 3.5 9H8l-1 5.5L12.5 7H8Z',
  database: 'M2.5 4c0-1.4 2.5-2.5 5.5-2.5s5.5 1.1 5.5 2.5v8c0 1.4-2.5 2.5-5.5 2.5S2.5 13.4 2.5 12ZM2.5 4c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5M2.5 8c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5',
  queue: 'M2 3.5h12M2 8h12M2 12.5h6.5M11 10.5l2.5 2-2.5 2',
  bucket: 'M2.5 3.5h11l-1.5 10.5h-8ZM2.5 3.5c0 1 2.5 1.7 5.5 1.7s5.5-.7 5.5-1.7',
  // Network-layer devices, drawn for this site in the classic topology-diagram manner
  cloud: 'M4.6 12.5a3 3 0 0 1-.5-5.95 4 4 0 0 1 7.7-.95 3.2 3.2 0 0 1 .1 6.9Z',
  router: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13ZM8 3.8v3M6.8 5 8 3.8 9.2 5M8 12.2v-3M6.8 11l1.2 1.2L9.2 11M3.8 8h3M5 6.8 3.8 8 5 9.2M12.2 8h-3M11 6.8 12.2 8 11 9.2',
  switch: 'M1.5 4h13v8h-13ZM4 6.7h7.5M10 5.4l1.5 1.3L10 8M12 9.6H4.5M6 8.3 4.5 9.6 6 10.9',
  firewall: 'M1.5 3h13v10h-13ZM1.5 6.3h13M1.5 9.7h13M6 3v3.3M10.5 3v3.3M4 6.3v3.4M8.3 6.3v3.4M12.3 6.3v3.4M6 9.7V13M10.5 9.7V13',
  balancer: 'M1.5 8H6M6 8l3.5-4.5H14M6 8h8M6 8l3.5 4.5H14M12.7 2.3 14 3.5l-1.3 1.2M12.7 6.8 14 8l-1.3 1.2M12.7 11.3 14 12.5l-1.3 1.2',
  vpn: 'M1.5 5h3.2v6H1.5ZM11.3 5h3.2v6h-3.2ZM4.7 6.6h6.6M4.7 9.4h6.6M7 8h2',
};

/** Orthogonal polyline through pts with rounded elbows. */
function wirePath(pts, radius = 9) {
  let d = 'M' + pts[0][0] + ' ' + pts[0][1];
  for (let i = 1; i < pts.length; i += 1) {
    const [x, y] = pts[i];
    const next = pts[i + 1];
    if (!next) {
      d += 'L' + x + ' ' + y;
      break;
    }
    const [px, py] = pts[i - 1];
    const inLen = Math.hypot(x - px, y - py);
    const outLen = Math.hypot(next[0] - x, next[1] - y);
    const r = Math.min(radius, inLen / 2, outLen / 2);
    const ax = r1(x - ((x - px) / inLen) * r);
    const ay = r1(y - ((y - py) / inLen) * r);
    const bx = r1(x + ((next[0] - x) / outLen) * r);
    const by = r1(y + ((next[1] - y) / outLen) * r);
    d += 'L' + ax + ' ' + ay + 'Q' + x + ' ' + y + ' ' + bx + ' ' + by;
  }
  return d;
}

/** Arrowhead at the end of a polyline. */
function arrowPath(pts, size = 4.5) {
  const [x, y] = pts[pts.length - 1];
  const [px, py] = pts[pts.length - 2];
  const len = Math.hypot(x - px, y - py);
  const ux = (x - px) / len;
  const uy = (y - py) / len;
  const bx = x - ux * size * 1.5;
  const by = y - uy * size * 1.5;
  return 'M' + r1(bx - uy * size) + ' ' + r1(by + ux * size) + 'L' + x + ' ' + y + 'L' + r1(bx + uy * size) + ' ' + r1(by - ux * size);
}

/** Keyframes that carry a packet along pts between t0% and t1% of the cycle. */
function packetKeyframes(name, pts, t0, t1) {
  const lengths = pts.slice(1).map(([x, y], i) => Math.hypot(x - pts[i][0], y - pts[i][1]));
  const total = lengths.reduce((a, b) => a + b, 0);
  const at = ([x, y]) => 'transform:translate(' + x + 'px,' + y + 'px)';
  const last = pts[pts.length - 1];
  let css = '@keyframes ' + name + '{0%,' + t0 + '%{opacity:0;' + at(pts[0]) + '}' + r1(t0 + 0.8) + '%{opacity:1}';
  let run = 0;
  lengths.slice(0, -1).forEach((len, i) => {
    run += len;
    css += r1(t0 + ((t1 - t0) * run) / total) + '%{' + at(pts[i + 1]) + '}';
  });
  css += r1(t1 - 0.8) + '%{opacity:1}' + t1 + '%,100%{opacity:0;' + at(last) + '}}';
  return css;
}

/** Keyframes that make a node's halo pulse once, as a packet arrives at t%. */
function pulseKeyframes(name, t) {
  return '@keyframes ' + name + '{0%,' + r1(t - 1) + '%{opacity:0;transform:scale(1)}' + r1(t + 1.5)
    + '%{opacity:.9;transform:scale(1.03)}' + r1(t + 9) + '%,100%{opacity:0;transform:scale(1.1)}}';
}

const keyframesFor = (prefix, wires) => Object.entries(wires)
  .map(([key, w]) => packetKeyframes(prefix + key, w.pts, w.t[0], w.t[1]) + pulseKeyframes(prefix + key + '-in', w.t[1]))
  .join('');

const NODE_W = 118;
const NODE_H = 40;

function Node({ x, y, icon, label, sub, pulse, gold = false }) {
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <rect
        className="bp-halo"
        style={pulse ? { animationName: pulse } : undefined}
        x="-4"
        y="-4"
        width={NODE_W + 8}
        height={NODE_H + 8}
        rx="13"
      />
      <rect className="bp-node" width={NODE_W} height={NODE_H} rx="10" />
      <path className={gold ? 'bp-icon bp-gold' : 'bp-icon'} transform="translate(11 12)" d={ICONS[icon]} />
      <text className="bp-label" x="36" y={sub ? 17 : 24}>{label}</text>
      {sub ? <text className="bp-sub" x="36" y="29.5">{sub}</text> : null}
    </g>
  );
}

function Tile({ x, y, icon, label, pulse, size = 34 }) {
  const pad = (size - 16) / 2;
  return (
    <g transform={'translate(' + x + ' ' + y + ')'}>
      <rect
        className="bp-halo"
        style={pulse ? { animationName: pulse } : undefined}
        x="-3"
        y="-3"
        width={size + 6}
        height={size + 6}
        rx="12"
      />
      <rect className="bp-node" width={size} height={size} rx="9" />
      <path className="bp-icon" transform={'translate(' + pad + ' ' + pad + ')'} d={ICONS[icon]} />
      {label ? <text className="bp-label bp-label--center" x={size / 2} y={size + 13}>{label}</text> : null}
    </g>
  );
}

function Wire({ pts, k = 0, dashed = false }) {
  return (
    <>
      <path className={dashed ? 'bp-wire bp-wire--dashed' : 'bp-wire'} style={{ '--k': k }} pathLength="1" d={wirePath(pts)} />
      <path className="bp-arrow" style={{ '--k': k }} d={arrowPath(pts)} />
    </>
  );
}

const Packet = ({ name, gold = false }) => (
  <circle className={gold ? 'bp-packet bp-gold-fill' : 'bp-packet'} style={{ animationName: name }} r="3.2" />
);

const Junction = ({ x, y }) => <circle className="bp-junction" cx={x} cy={y} r="2.6" />;
const Note = ({ x, y, children, anchor }) => (
  <text className="bp-note" x={x} y={y} textAnchor={anchor}>{children}</text>
);
const Tick = ({ x, y }) => <path className="bp-tick" d={'M' + (x - 5) + ' ' + y + 'h10M' + x + ' ' + (y - 5) + 'v10'} />;

/* ---- full: the whole request path, laid out around an empty centre ---------
   viewBox 600 × 700. The rectangle x 130–470, y 125–550 is left clear for a
   card placed on top. */
const FULL_WIRES = {
  dns: { pts: [[134, 48], [241, 48]], t: [0, 8] },
  cdn: { pts: [[359, 48], [466, 48]], t: [8, 16] },
  web: { pts: [[535, 68], [535, 210]], t: [16, 27] },
  api: { pts: [[535, 250], [535, 400]], t: [27, 38] },
  cache: { pts: [[570, 440], [570, 650], [518, 650]], t: [38, 54] },
  db: { pts: [[505, 440], [505, 600], [189, 600], [189, 630]], t: [38, 62] },
  jobs: { pts: [[478, 420], [122, 420]], t: [40, 58], dashed: true },
  assets: { pts: [[476, 230], [122, 230]], t: [27, 45], dashed: true },
  write: { pts: [[63, 440], [63, 650], [130, 650]], t: [58, 74], dashed: true },
};
const FULL_CSS = keyframesFor('bp-full-', FULL_WIRES);

function Full() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: FULL_CSS }} />
      <Tick x={12} y={12} />
      <Tick x={588} y={12} />
      <Tick x={12} y={688} />
      <Tick x={588} y={688} />
      <path className="bp-rule" d="M134 96h332M134 90v12M466 90v12" />
      <Note x={300} y={110} anchor="middle">edge → origin</Note>

      {Object.entries(FULL_WIRES).map(([key, wire], i) => (
        <Wire key={key} pts={wire.pts} k={i} dashed={wire.dashed} />
      ))}

      <Note x={187} y={40} anchor="middle">resolve</Note>
      <Note x={412} y={40} anchor="middle">TLS</Note>
      <Note x={545} y={144}>200 OK</Note>
      <Note x={545} y={330}>GET /api/v1</Note>
      <Note x={562} y={560} anchor="end">TTL 60s</Note>
      <Note x={347} y={592} anchor="middle">p95 42ms</Note>
      <Note x={300} y={412} anchor="middle">enqueue</Note>
      <Note x={300} y={222} anchor="middle">static assets</Note>

      <Junction x={535} y={130} />
      <Junction x={505} y={600} />
      <Junction x={63} y={650} />
      <Junction x={570} y={650} />

      <Node x={16} y={28} icon="globe" label="CLIENT" sub="network" />
      <Node x={241} y={28} icon="route" label="DNS" sub="lookup" pulse="bp-full-dns-in" />
      <Node x={466} y={28} icon="shield" label="CDN EDGE" sub="CloudFront" pulse="bp-full-cdn-in" />
      <Node x={476} y={210} icon="browser" label="FRONTEND" sub="React" pulse="bp-full-web-in" />
      <Node x={478} y={400} icon="server" label="REST API" sub="Rails · FastAPI" pulse="bp-full-api-in" />
      <Node x={400} y={630} icon="bolt" label="CACHE" sub="Redis" pulse="bp-full-cache-in" gold />
      <Node x={130} y={630} icon="database" label="DATABASE" sub="PostgreSQL" pulse="bp-full-db-in" />
      <Node x={4} y={400} icon="queue" label="JOB QUEUE" sub="workers" pulse="bp-full-jobs-in" />
      <Node x={4} y={210} icon="bucket" label="STORAGE" sub="objects" pulse="bp-full-assets-in" />

      {Object.keys(FULL_WIRES).map((key) => (
        <Packet key={key} name={'bp-full-' + key} gold={key === 'cache'} />
      ))}
    </>
  );
}

/* ---- path: the request path as one compact row of six icon tiles ---------- */
const PATH_STOPS = [
  ['globe', 'CLIENT'],
  ['route', 'DNS'],
  ['shield', 'CDN'],
  ['browser', 'WEB'],
  ['server', 'API'],
  ['database', 'DATA'],
].map(([icon, label], i) => ({ icon, label, x: 3 + i * 60 }));
const PATH_WIRES = Object.fromEntries(PATH_STOPS.slice(1).map((stop, i) => [
  'h' + i,
  { pts: [[PATH_STOPS[i].x + 37, 20], [stop.x - 4, 20]], t: [i * 13, i * 13 + 13] },
]));
const PATH_CSS = keyframesFor('bp-path-', PATH_WIRES);

function Path() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: PATH_CSS }} />
      {Object.entries(PATH_WIRES).map(([key, wire], i) => (
        <Wire key={key} pts={wire.pts} k={i} />
      ))}
      {PATH_STOPS.map((stop, i) => (
        <Tile key={stop.label} x={stop.x} y={3} icon={stop.icon} label={stop.label} pulse={i ? 'bp-path-h' + (i - 1) + '-in' : undefined} />
      ))}
      {Object.keys(PATH_WIRES).map((key, i, all) => (
        <Packet key={key} name={'bp-path-' + key} gold={i === all.length - 1} />
      ))}
    </>
  );
}

/* ---- cluster: API fanning out to cache and database ----------------------- */
const CLUSTER_WIRES = {
  cache: { pts: [[43, 55], [84, 55], [84, 24], [124, 24]], t: [0, 30] },
  db: { pts: [[43, 55], [84, 55], [84, 86], [124, 86]], t: [42, 72] },
};
const CLUSTER_CSS = keyframesFor('bp-cluster-', CLUSTER_WIRES);

function Cluster() {
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: CLUSTER_CSS }} />
      <Wire pts={CLUSTER_WIRES.cache.pts} k={0} />
      <Wire pts={CLUSTER_WIRES.db.pts} k={1} />
      <Junction x={84} y={55} />
      <Tile x={5} y={38} icon="server" />
      <Node x={128} y={4} icon="bolt" label="CACHE" sub="TTL 60s" pulse="bp-cluster-cache-in" gold />
      <Node x={128} y={66} icon="database" label="DATABASE" sub="primary" pulse="bp-cluster-db-in" />
      <Packet name="bp-cluster-cache" gold />
      <Packet name="bp-cluster-db" />
    </>
  );
}

const VARIANTS = {
  full: { box: [600, 700], cycle: '11s' },
  path: { box: [340, 56], cycle: '8s' },
  cluster: { box: [252, 110], cycle: '6s' },
  node: { box: [126, 48] },
  tile: { box: [42, 42] },
};

// Pause the packets whenever the diagram is not on screen
function usePauseOffscreen(ref, enabled) {
  useEffect(() => {
    const el = ref.current;
    if (!enabled || !el || !('IntersectionObserver' in window)) return undefined;
    const io = new IntersectionObserver(([entry]) => {
      el.classList.toggle('is-paused', !entry.isIntersecting);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref, enabled]);
}

/**
 * One piece of the blueprint. Decorative only: aria-hidden, no pointer events,
 * low contrast. Position it yourself (display: block).
 *
 *   <Blueprint variant="connector" label="GET /api/v1" />   section divider with a travelling packet
 *   <Blueprint variant="node" icon="database" label="DATABASE" sub="PostgreSQL" />
 *   <Blueprint variant="node" icon="bolt" />                icon-only tile, e.g. a card corner mark
 *   <Blueprint variant="cluster" />                         API → cache + database (footer)
 *   <Blueprint variant="path" />                            client → DNS → CDN → web → API → data, one row
 *   <Blueprint variant="full" draw />                       the whole diagram (hero only)
 *
 * variant   'connector' | 'node' | 'cluster' | 'path' | 'full'      (default 'connector')
 * icon      node only: 'globe' | 'route' | 'shield' | 'browser' | 'server' | 'bolt' | 'database' | 'queue' | 'bucket'
 * label     node: mono caption (omit for an icon-only tile). connector: small annotation on the line
 * sub       node only: second, lighter line
 * size      width: a number (px) or any CSS length; height follows the aspect ratio
 * draw      wires draw themselves in once on load (use above the fold only)
 * still     no travelling packets (they are also off under reduced motion and paused off-screen)
 * className, style   passed to the root element
 *
 * CSS variables (set on the element or a parent):
 *   --bp-opacity  overall strength (default 0.6; keep it low behind text)
 *   --bp-stroke, --bp-gold, --bp-fill, --bp-text   colours (default from the --blueprint tokens)
 */
export default function Blueprint({
  variant = 'connector',
  icon = 'server',
  label,
  sub,
  size,
  draw = false,
  still = false,
  className = '',
  style,
}) {
  const ref = useRef(null);
  const kind = variant === 'connector' || VARIANTS[variant] ? variant : 'connector';
  usePauseOffscreen(ref, !still && kind !== 'node');

  const classes = [
    'blueprint',
    'blueprint--' + kind,
    draw ? 'blueprint--draw' : '',
    still ? 'blueprint--still' : '',
    className,
  ].filter(Boolean).join(' ');
  const sized = size == null ? style : { ...style, '--bp-size': typeof size === 'number' ? size + 'px' : size };

  if (kind === 'connector') {
    return (
      <div ref={ref} className={classes} style={sized} aria-hidden="true">
        <span className="blueprint__line" />
        {label ? <span className="blueprint__note">{label}</span> : null}
        <span className="blueprint__runner">
          <span className="blueprint__packet" />
        </span>
      </div>
    );
  }

  const nodeIcon = ICONS[icon] ? icon : 'server';
  const shape = kind === 'node' && !label ? VARIANTS.tile : VARIANTS[kind];
  const [width, height] = shape.box;

  return (
    <svg
      ref={ref}
      className={kind === 'node' && !label ? classes + ' blueprint--tile' : classes}
      style={shape.cycle ? { ...sized, '--bp-cycle': shape.cycle } : sized}
      viewBox={'0 0 ' + width + ' ' + height}
      width={width}
      height={height}
      aria-hidden="true"
      focusable="false"
    >
      {kind === 'full' ? <Full /> : null}
      {kind === 'path' ? <Path /> : null}
      {kind === 'cluster' ? <Cluster /> : null}
      {kind === 'node' && label ? <Node x={4} y={4} icon={nodeIcon} label={label} sub={sub} /> : null}
      {kind === 'node' && !label ? <Tile x={4} y={4} icon={nodeIcon} /> : null}
    </svg>
  );
}

/* ---- Page background: a network topology down the whole document ---------- */

/* Vignettes: larger drawings that sit in the gaps between sections, each showing
   a difficulty engineers know from that layer. Drawn in a 280 × 124 box with
   the request path passing through at y = 62. */
const VG_W = 280;
const VG_H = 124;
const VG_MID = 62;

// Pieces of the request path inside a vignette: it stops at the outline of each shape
const through = (...spans) => spans.map(([a, b]) => 'M' + a + ' ' + VG_MID + 'H' + b).join('');

const VgTile = ({ x, icon, dashed }) => (
  <>
    <rect className={dashed ? 'vg-box vg-dash' : 'vg-box'} x={x} y="45" width="34" height="34" rx="9" />
    <path className="bp-icon" transform={'translate(' + (x + 9) + ' 54)'} d={ICONS[icon]} />
  </>
);

const VIGNETTES = {
  firewall: {
    title: 'FIREWALL',
    caption: 'allow 443 · deny all',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 122], [158, 292])} />
        <path className="vg-line vg-dash" d="M28 62Q28 98 58 98H112" />
        <rect className="vg-box" x="122" y="18" width="36" height="88" rx="3" />
        <path className="vg-line vg-thin" d="M122 33h36M122 47h36M122 62h36M122 77h36M122 91h36M140 18v15M131 33v14M149 33v14M140 47v15M131 62v15M149 62v15M140 77v14M131 91v15M149 91v15" />
        <path className="vg-line vg-warn" d="M109 93l10 10M119 93l-10 10" />
        <circle className="vg-packet vg-drop" cx="58" cy="98" r="3" />
        <text className="vg-text" x="172" y="54">allow 443</text>
        <text className="vg-text" x="60" y="116">deny</text>
      </>
    ),
  },
  balancer: {
    title: 'LOAD BALANCER',
    caption: 'health check failed · failover',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 22], [56, 200], [230, 292])} />
        <path className="vg-line vg-dash" d="M120 62V30H200" />
        <path className="vg-line" d="M120 62V102H200" />
        <VgTile x={22} icon="balancer" />
        <rect className="vg-box vg-dash vg-blink" x="200" y="16" width="30" height="28" rx="7" />
        <rect className="vg-box" x="200" y="48" width="30" height="28" rx="7" />
        <rect className="vg-box" x="200" y="88" width="30" height="28" rx="7" />
        <path className="bp-icon" transform="translate(207 54)" d={ICONS.server} />
        <path className="bp-icon" transform="translate(207 94)" d={ICONS.server} />
        <path className="vg-line vg-warn" d="M210 25l10 10M220 25l-10 10" />
        <text className="vg-text" x="160" y="25" textAnchor="middle">5xx</text>
        <text className="vg-text" x="160" y="116" textAnchor="middle">failover</text>
      </>
    ),
  },
  cdn: {
    title: 'CDN EDGE',
    caption: 'cache miss · purge',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 26], [60, 220], [254, 292])} />
        <path className="vg-line vg-dash" d="M237 45V28H72" />
        <path className="vg-line" d="M79 23.5 72 28l7 4.5" />
        <rect className="vg-box" x="34" y="16" width="18" height="22" rx="3" />
        <path className="vg-line vg-thin" d="M38 23h10M38 28h10M38 33h6" />
        <path className="vg-line vg-warn" d="M30 40 56 14" />
        <VgTile x={26} icon="shield" />
        <VgTile x={220} icon="server" />
        <text className="vg-text" x="140" y="55" textAnchor="middle">MISS</text>
        <text className="vg-text" x="150" y="23" textAnchor="middle">purge</text>
        <text className="vg-text" x="43" y="94" textAnchor="middle">edge</text>
        <text className="vg-text" x="237" y="94" textAnchor="middle">origin</text>
      </>
    ),
  },
  api: {
    title: 'REST API',
    caption: '429 · retry with backoff',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 8], [22, 27], [41, 46], [60, 65], [79, 128], [162, 232], [240, 292])} />
        <path className="vg-line vg-thin vg-dash" d="M162 62 232.4 27.7M162 62 232.2 45.1M162 62 232.2 78.9M162 62 232.4 96.3" />
        <path className="vg-line vg-dash" d="M84 50C70 24 36 24 24 46" />
        <path className="vg-line" d="M21 38l3 8 7-4" />
        <rect className="vg-box" x="8" y="55" width="14" height="14" rx="4" />
        <rect className="vg-box" x="27" y="55" width="14" height="14" rx="4" />
        <rect className="vg-box" x="46" y="55" width="14" height="14" rx="4" />
        <rect className="vg-box" x="65" y="55" width="14" height="14" rx="4" />
        <path className="vg-line" d="M94 40v14M94 70v14" />
        <path className="vg-line vg-warn" d="M86 62h16" />
        <VgTile x={128} icon="server" />
        <circle className="vg-box" cx="236" cy="26" r="4" />
        <circle className="vg-box" cx="236" cy="44" r="4" />
        <circle className="vg-box" cx="236" cy="62" r="4" />
        <circle className="vg-box" cx="236" cy="80" r="4" />
        <circle className="vg-box" cx="236" cy="98" r="4" />
        <text className="vg-text" x="94" y="34" textAnchor="middle">429</text>
        <text className="vg-text" x="54" y="22" textAnchor="middle">1s · 2s · 4s</text>
        <text className="vg-text" x="250" y="30">N+1</text>
      </>
    ),
  },
  cache: {
    title: 'CACHE',
    caption: 'invalidation · TTL 60s',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 30], [64, 292])} />
        <path className="vg-line" d="M64 62H92V33H120" />
        <path className="vg-line vg-dash" d="M92 62V91H120" />
        <VgTile x={30} icon="bolt" />
        <rect className="vg-box" x="120" y="18" width="152" height="30" rx="9" />
        <rect className="vg-box vg-dash" x="120" y="76" width="152" height="30" rx="9" />
        <text className="vg-text" x="134" y="37">user:42</text>
        <text className="vg-text" x="260" y="37" textAnchor="end">fresh</text>
        <text className="vg-text" x="134" y="95">user:17</text>
        <text className="vg-text" x="260" y="95" textAnchor="end">stale</text>
        <circle className="vg-line vg-warn" cx="212" cy="91" r="6.5" />
        <path className="vg-line vg-warn vg-tick" d="M212 91v-4.5" />
      </>
    ),
  },
  database: {
    title: 'DATABASE',
    caption: 'replication lag · row lock',
    draw: () => (
      <>
        <path className="vg-line" d={through([-12, 36], [82, 198], [244, 292])} />
        <path className="vg-box" d="M36 36c0-5.5 10.3-10 23-10s23 4.5 23 10v48c0 5.5-10.3 10-23 10s-23-4.5-23-10Z" />
        <path className="vg-line vg-thin" d="M36 36c0 5.5 10.3 10 23 10s23-4.5 23-10M36 56c0 5.5 10.3 10 23 10s23-4.5 23-10" />
        <path className="vg-box vg-dash" d="M198 36c0-5.5 10.3-10 23-10s23 4.5 23 10v48c0 5.5-10.3 10-23 10s-23-4.5-23-10Z" />
        <path className="vg-line vg-thin" d="M198 36c0 5.5 10.3 10 23 10s23-4.5 23-10" />
        <rect className="vg-line vg-warn" x="53" y="76" width="12" height="9" rx="2" />
        <path className="vg-line vg-warn" d="M56 76v-3a3 3 0 0 1 6 0v3" />
        <text className="vg-text" x="140" y="54" textAnchor="middle">lag</text>
        <path className="vg-line vg-warn vg-blink" d="M128 70h24M146 66l6 4-6 4" />
        <text className="vg-text" x="59" y="110" textAnchor="middle">primary</text>
        <text className="vg-text" x="221" y="110" textAnchor="middle">replica</text>
      </>
    ),
  },
};

// One entry per section, top to bottom: internet and edge network, perimeter
// and load balancing, the application tier, then the data stores.
//   main   devices in the margin on the primary path: [icon, label, sub, position 0–1 down the section]
//   side   one device in the opposite margin, on a dashed branch
//   zone   a dashed subnet region around the main devices: [name, range]
//   gap    the vignette in the gap below this section (a key of VIGNETTES)
const PLAN = [
  { main: [['cloud', 'INTERNET', 'packet loss', 0.2], ['router', 'EDGE ROUTER', 'reroute', 0.62]], gap: 'firewall' },
  { main: [['route', 'DNS', 'TTL 300s', 0.35]], side: ['vpn', 'VPN TUNNEL', 'site-to-site', 0.45], gap: 'balancer' },
  { main: [['switch', 'CORE SWITCH', 'VLAN 10', 0.4]], zone: ['PUBLIC SUBNET', '10.0.1.0/24'], gap: 'cdn' },
  { main: [['browser', 'FRONTEND', 'hydration', 0.35]], gap: 'api' },
  { main: [['queue', 'JOB QUEUE', 'dead letter', 0.4]], zone: ['PRIVATE SUBNET', '10.0.2.0/24'], gap: 'cache' },
  { main: [['switch', 'ACCESS SWITCH', 'VLAN 20', 0.45]], gap: 'database' },
  { main: [['bucket', 'OBJECT STORAGE', 'signed URL expires', 0.4]], zone: ['DATA SUBNET', '10.0.3.0/24'] },
];
const WIDE_MARGIN = 96; // free space beside the content needed for labelled devices in the margins
const COMPACT_MARGIN = 34; // …for small icon-only devices; below this it is a rail
const CROSS = 90; // half the scroll window in which the probe crosses between sides
// Byte again, large, still and faint, in margins the path does not use (wide
// layout only): [section index, side (0 left, 1 right), fraction down the
// section, scale, facing angle, bits]. Three at most; restraint over count.
const FIGURES = [
  [2, 1, 0.42, 9, 100, 3],
  [3, 0, 0.6, 10.5, -78, 3],
  [6, 1, 0.62, 6.5, -105, 2],
];
const HOLD = 22; // scroll distance the probe rests for at each stop
const BYTE = { wide: 22, compact: 18, rail: 14 }; // size of the character on the path

const clamp = (min, v, max) => Math.min(max, Math.max(min, v));

// Stations are line art with nothing behind them, so the path has to stop at
// each outline. Cut the polyline wherever a gap ({ v: x } or { h: y }, from → to)
// lies on one of its straight runs, and return the pieces.
function splitWire(pts, gaps) {
  const pieces = [];
  let piece = [[pts[0].x, pts[0].y]];
  for (let i = 1; i < pts.length; i += 1) {
    const a = pts[i - 1];
    const b = pts[i];
    const vertical = a.x === b.x;
    const lo = vertical ? Math.min(a.y, b.y) : Math.min(a.x, b.x);
    const hi = vertical ? Math.max(a.y, b.y) : Math.max(a.x, b.x);
    const forward = vertical ? b.y >= a.y : b.x >= a.x;
    const cuts = gaps
      .filter((gap) => (vertical ? gap.v === a.x : gap.h === a.y) && gap.to > lo && gap.from < hi)
      .sort((p, q) => (forward ? p.from - q.from : q.from - p.from));
    cuts.forEach((gap) => {
      const enter = clamp(lo, forward ? gap.from : gap.to, hi);
      const leave = clamp(lo, forward ? gap.to : gap.from, hi);
      piece.push(vertical ? [a.x, enter] : [enter, a.y]);
      if (piece.length > 1 && (piece[0][0] !== piece[piece.length - 1][0] || piece[0][1] !== piece[piece.length - 1][1])) pieces.push(piece);
      piece = [vertical ? [a.x, leave] : [leave, a.y]];
    });
    piece.push([b.x, b.y]);
  }
  if (piece.length > 1) pieces.push(piece);
  // Drop zero-length runs left by a gap that ends exactly on a waypoint
  return pieces
    .map((p) => p.filter((pt, i) => i === 0 || pt[0] !== p[i - 1][0] || pt[1] !== p[i - 1][1]))
    .filter((p) => p.length > 1);
}

// Read the page and lay the topology out in document pixels.
//   wide     labelled devices, branches and subnets in both margins, vignettes in the gaps
//   compact  small icon-only devices in the gutters, vignettes in the gaps
//   rail     no margins (phones): a thin line down the left edge with a dot per stop
function measureTopology() {
  const sections = [...document.querySelectorAll('main > section[id]')].slice(0, PLAN.length);
  if (sections.length < 2) return null;
  const width = document.documentElement.clientWidth;
  const height = document.documentElement.scrollHeight;
  const tops = sections.map((s) => Math.round(s.getBoundingClientRect().top + window.scrollY));
  const bottoms = sections.map((s, i) => tops[i] + s.offsetHeight);
  const pad = sections.map((s) => {
    const cs = window.getComputedStyle(s);
    return [parseFloat(cs.paddingTop) || 0, parseFloat(cs.paddingBottom) || 0];
  });
  const container = document.querySelector('main .container');
  let edge = 16;
  if (container) {
    edge = container.getBoundingClientRect().left + (parseFloat(window.getComputedStyle(container).paddingLeft) || 0);
  }
  const mode = edge >= WIDE_MARGIN ? 'wide' : edge >= COMPACT_MARGIN ? 'compact' : 'rail';
  const tile = mode === 'wide' ? Math.round(clamp(48, edge * 0.42, 64)) : mode === 'compact' ? 24 : 9;
  const inset = mode === 'rail' ? 8.5 : Math.round(edge / 2);
  const sideX = (i) => (mode !== 'rail' && i % 2 ? width - inset : inset);
  const place = (i, f) => Math.round(clamp(tops[i] + pad[i][0] + 60 + tile / 2, tops[i] + f * (bottoms[i] - tops[i]), bottoms[i] - 110));

  const devices = [];
  const pts = [];
  const branches = [];
  const zones = [];
  const vignettes = [];
  const gaps = [];
  const labelRoom = mode === 'wide' ? 38 : 0; // the caption under a device

  sections.forEach((_, i) => {
    const plan = PLAN[i];
    const x = sideX(i);
    const short = bottoms[i] - tops[i] < 520;
    const mains = short ? plan.main.slice(0, 1) : plan.main;
    const placed = mains.map(([icon, label, sub, f]) => ({ icon, label, sub, x, y: place(i, short ? 0.5 : f) }));
    placed.forEach((d) => {
      devices.push({ ...d, at: d.y });
      pts.push({ x: d.x, y: d.y, at: d.y });
      if (mode !== 'rail') gaps.push({ v: d.x, from: d.y - tile / 2 - 3, to: d.y + tile / 2 + 3 + labelRoom });
    });

    if (mode === 'wide' && plan.zone && placed.length) {
      const w = Math.min(edge - 14, tile + 60);
      const zy = placed[0].y - tile / 2 - 40;
      const zh = placed[placed.length - 1].y - placed[0].y + tile + 110;
      zones.push({ name: plan.zone[0], range: plan.zone[1], x: x - w / 2, y: zy, w, h: zh });
      // The path also steps over the two zone captions
      gaps.push({ v: x, from: zy + 8, to: zy + 26 }, { v: x, from: zy + zh - 24, to: zy + zh - 6 });
    }

    if (mode === 'wide' && plan.side && i > 0) {
      const bx = sideX(i - 1);
      const by = place(i, plan.side[3]);
      branches.push({ x: bx, y0: Math.round(tops[i] + pad[i][0] / 2), y1: by - tile / 2 - 3 });
      devices.push({ icon: plan.side[0], label: plan.side[1], sub: plan.side[2], x: bx, y: by, at: by });
    }

    if (i === sections.length - 1) return;
    // The link to the next section crosses in that section's top padding (a
    // divider may sit between the two sections, so the boundary itself is taken)
    const room0 = pad[i + 1][0];
    const b = Math.round(tops[i + 1] + room0 / 2);
    const nx = sideX(i + 1);
    if (mode === 'rail') {
      if (plan.gap) devices.push({ icon: 'server', label: plan.gap, x, y: b, at: b });
      return;
    }
    const room = width - 2 * edge - 48;
    const scale = Math.min(1.4, (room0 - 12) / VG_H, room / VG_W);
    pts.push({ x, y: b, at: b - CROSS, corner: true });
    if (plan.gap && scale >= 0.6) {
      const cx = Math.round(x < nx ? edge + 24 + (VG_W * scale) / 2 + room * 0.08 : width - edge - 24 - (VG_W * scale) / 2 - room * 0.08);
      const s = Math.round(scale * 100) / 100;
      const vx = Math.round(cx - (VG_W * s) / 2);
      vignettes.push({ key: plan.gap, x: vx, y: b - VG_MID * s, scale: s, at: b });
      pts.push({ x: cx, y: b, at: b });
      gaps.push({ h: b, from: vx - 12 * s, to: vx + (VG_W + 12) * s });
    }
    pts.push({ x: nx, y: b, at: b + CROSS, corner: true });
  });

  const figures = mode !== 'wide' ? [] : FIGURES
    .filter(([i]) => i < sections.length && bottoms[i] - tops[i] > 620)
    .map(([i, side, f, scale, angle, bits]) => ({
      x: side ? width - Math.round(scale * 3.2) : Math.round(scale * 3.2),
      y: Math.round(tops[i] + f * (bottoms[i] - tops[i])),
      scale,
      angle,
      bits,
    }));

  const wires = splitWire(pts, gaps);
  return { width, height, mode, tile, devices, pts, wires, branches, zones, vignettes, figures };
}

function Device({ device, tile, mode }) {
  const { icon, label, sub, x, y, at } = device;
  if (mode === 'rail') {
    return <circle className="bp-junction topo__stop" data-at={at} cx={x} cy={y} r="3" />;
  }
  const scale = (tile * 0.5) / 16;
  const inner = tile * 0.25;
  return (
    <g className="topo__stop" data-at={at} transform={'translate(' + (x - tile / 2) + ' ' + (y - tile / 2) + ')'}>
      <rect className="bp-node" width={tile} height={tile} rx={Math.round(tile * 0.26)} />
      <path className="bp-icon bp-icon--fixed" transform={'translate(' + inner + ' ' + inner + ') scale(' + scale + ')'} d={ICONS[icon]} />
      {mode === 'wide' ? (
        <>
          <text className="topo__label" x={tile / 2} y={tile + 17}>{label}</text>
          {sub ? <text className="topo__sub" x={tile / 2} y={tile + 30}>{sub}</text> : null}
        </>
      ) : null}
    </g>
  );
}

function Vignette({ vignette }) {
  const spec = VIGNETTES[vignette.key];
  return (
    <g
      className="vg topo__stop"
      data-at={vignette.at}
      transform={'translate(' + vignette.x + ' ' + vignette.y + ') scale(' + vignette.scale + ')'}
    >
      {spec.draw()}
      <text className="vg-title" x="0" y="8">{spec.title}</text>
      <text className="vg-text" x={VG_W} y="8" textAnchor="end">{spec.caption}</text>
    </g>
  );
}

function Topology() {
  const [layout, setLayout] = useState(null);
  const svgRef = useRef(null);
  const probeRef = useRef(null);

  // Measure after mount and whenever the document changes size
  useEffect(() => {
    let raf = 0;
    let key = '';
    const update = () => {
      raf = 0;
      const next = measureTopology();
      const nextKey = JSON.stringify(next);
      if (nextKey === key) return;
      key = nextKey;
      setLayout(next);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    schedule();
    window.addEventListener('resize', schedule);
    const ro = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
    ro?.observe(document.body);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', schedule);
      ro?.disconnect();
    };
  }, []);

  // The probe: Byte (Chomper.jsx) follows the reader down the path, eating the
  // bit dots on the wire. Dots ahead of it stay, dots behind it are clipped
  // away, and scrolling back up restores them. It faces the way it travels,
  // rests for a beat at each stop, and chomps only while the page is scrolling.
  // One passive, rAF-throttled scroll listener; transforms, two clip
  // rectangles and class toggles only. Under reduced motion it still marks the
  // reader's position, with no chomp, turn or pulse animation (CSS).
  useEffect(() => {
    const probe = probeRef.current;
    const svg = svgRef.current;
    if (!layout || !probe || !svg) return undefined;

    const { pts, width, height } = layout;
    const stops = [...svg.querySelectorAll('[data-at]')];
    const scenes = stops.filter((el) => el.classList.contains('vg'));
    const below = svg.querySelector('.topo__ahead-below');
    const row = svg.querySelector('.topo__ahead-row');
    let raf = 0;
    let idle = 0;
    let first = true;
    const paint = () => {
      raf = 0;
      const centre = window.scrollY + window.innerHeight * 0.5;
      const t = clamp(pts[0].at, centre, pts[pts.length - 1].at);
      let k = 0;
      while (k < pts.length - 2 && pts[k + 1].at < t) k += 1;
      const a = pts[k];
      const b = pts[k + 1];
      const span = b.at - a.at;
      const hold = span > HOLD * 4 ? HOLD : 0;
      const f = span <= 0 ? 1 : clamp(0, (t - a.at - hold) / (span - 2 * hold), 1);
      const x = a.x + (b.x - a.x) * f;
      const y = a.y + (b.y - a.y) * f;
      probe.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
      // Facing: down a vertical run, left or right along a crossing
      const across = a.y === b.y && a.x !== b.x;
      const left = across && b.x < a.x;
      probe.style.setProperty('--chomper-turn', across ? (left ? '180deg' : '0deg') : '90deg');
      probe.style.setProperty('--chomper-flip', left ? '-1' : '1');
      // What is still to eat: everything below, plus the rest of the current crossing
      if (below && row) {
        const edge = across ? y + 5 : y;
        below.setAttribute('y', edge.toFixed(1));
        below.setAttribute('height', Math.max(0, height - edge).toFixed(1));
        row.setAttribute('y', (y - 5).toFixed(1));
        row.setAttribute('x', (across && !left ? x : 0).toFixed(1));
        row.setAttribute('width', (across ? (left ? x : width - x) : 0).toFixed(1));
      }
      stops.forEach((el) => el.classList.toggle('is-hit', Number(el.dataset.at) <= t + 1));
      scenes.forEach((el) => el.classList.toggle('is-on', Math.abs(Number(el.dataset.at) - centre) < window.innerHeight * 0.7));
      if (first) {
        first = false;
        return;
      }
      probe.classList.add('is-chomping');
      clearTimeout(idle);
      idle = setTimeout(() => probe.classList.remove('is-chomping'), 180);
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(paint);
    };
    probe.classList.add('is-live');
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      window.removeEventListener('scroll', schedule);
    };
  }, [layout]);

  if (!layout) return <svg ref={svgRef} className="blueprint topo" aria-hidden="true" focusable="false" />;

  const { width, height, mode, tile, devices, pts, wires, branches, zones, vignettes, figures } = layout;
  const wire = wires.map((piece) => wirePath(piece, mode === 'wide' ? 18 : 10)).join('');

  return (
    <svg
      ref={svgRef}
      className={'blueprint topo topo--' + mode}
      viewBox={'0 0 ' + width + ' ' + height}
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {figures.map((fig) => (
        <g key={fig.y} className="topo__figure" transform={'translate(' + fig.x + ' ' + fig.y + ') scale(' + fig.scale + ')'}>
          <ChomperShape angle={fig.angle} bits={fig.bits} />
        </g>
      ))}
      {zones.map((zone) => (
        <g key={zone.name}>
          <rect className="topo__zone" x={zone.x} y={zone.y} width={zone.w} height={zone.h} rx="16" />
          <text className="topo__zone-name" x={zone.x + zone.w / 2} y={zone.y + 21}>{zone.name}</text>
          <text className="topo__zone-range" x={zone.x + zone.w / 2} y={zone.y + zone.h - 11}>{zone.range}</text>
        </g>
      ))}
      <defs>
        {/* The part of the path the character has not reached yet (set on scroll) */}
        <clipPath id="topo-ahead" clipPathUnits="userSpaceOnUse">
          <rect className="topo__ahead-below" x="0" y="0" width={width} height={height} />
          <rect className="topo__ahead-row" x="0" y="0" width="0" height="10" />
        </clipPath>
      </defs>
      <path className="bp-wire topo__wire" d={wire} />
      <path className="topo__bits" d={wire} clipPath="url(#topo-ahead)" />
      {branches.map((branch) => (
        <path key={branch.y1} className="bp-wire topo__branch" d={'M' + branch.x + ' ' + branch.y0 + 'V' + branch.y1} />
      ))}
      {mode !== 'rail' ? pts.filter((p) => p.corner).map((p) => (
        <circle key={p.x + '-' + p.at} className="bp-junction" cx={p.x} cy={p.y} r={mode === 'wide' ? 3.2 : 2.4} />
      )) : null}
      {vignettes.map((vignette) => (
        <Vignette key={vignette.key} vignette={vignette} />
      ))}
      {devices.map((device) => (
        <Device key={device.label + device.y} device={device} tile={tile} mode={mode} />
      ))}
      <g ref={probeRef} className="topo__probe">
        <Chomper size={BYTE[mode]} />
      </g>
    </svg>
  );
}

/**
 * The page-level background, rendered once by App behind all content:
 *   1. slow aurora glows and the faint engineering grid, fixed to the viewport;
 *   2. a network topology drawn the full length of the document, in the manner
 *      of a classic network diagram. Devices sit in the side margins (internet
 *      cloud, edge router, DNS, VPN tunnel, switches, front end, job queue,
 *      object storage, with subnets as dashed regions); the path crosses from
 *      one side to the other in the gap between two sections, and each gap
 *      holds a larger vignette of a familiar difficulty at that layer:
 *      firewall allow/deny, load-balancer failover, CDN cache miss and purge,
 *      API rate limiting and N+1, cache invalidation, replication lag and row
 *      locks. Byte, a small chip character, follows the reader's scroll along
 *      the path and eats the bit dots on the wire as it goes.
 *      Every station is line art with nothing behind it (no fills, plates or
 *      label chips): the path stops at each outline and the page shows through.
 * Full drawing from about 1400px wide; small icon-only devices in the gutters
 * (vignettes kept) below that; a thin rail with dots on phones.
 * Decorative only; laid out after mount in document pixels, so nothing is
 * stretched and nothing shifts.
 */
export function PageBackground() {
  return (
    <>
      <div className="page-bg" aria-hidden="true">
        <div className="page-bg__aurora" />
        <div className="page-bg__grid" />
      </div>
      <Topology />
      <ChomperBuddy />
    </>
  );
}
