# Vishal S — Portfolio

Personal portfolio of Vishal S, a software engineer based in Coimbatore, India.
Live at **https://svishal.in/** (see [Deployment](#deployment) for the base-path rules).

A single-page site built with **React 19 + Vite** and plain CSS: no UI libraries, no icon packages, no router dependency, content bundled at build time.

## Routes

Every section has a real path, so links are shareable and crawlable:

| Route           | Section                      |
|-----------------|------------------------------|
| `/`             | Home (hero)                  |
| `/about`        | About                        |
| `/experience`   | Experience & education       |
| `/projects`     | Projects                     |
| `/skills`       | Skills                       |
| `/achievements` | Achievements & certifications|
| `/contact`      | Contact                      |

They are defined once in `src/navigation.js`. The build writes a static HTML file per route
(`dist/about/index.html`, …) plus `dist/404.html`, so they resolve on GitHub Pages without any
server-side routing. In the browser, nav links and CTAs scroll to the section and update the
address bar with `pushState`; scrolling updates it with `replaceState`; back/forward move between
sections; a full reload on `/about` lands on About. Old `#about`-style links still work as plain
browser anchors. All routes are the same document, so each route page sets its own `<title>` but
keeps the root URL as `rel="canonical"`.

## Structure

```
index.html              SEO head (meta, Open Graph, JSON-LD placeholder), theme script, font preload, reveal/loader gates, static loading screen
.env                    Public build settings: VITE_SITE_URL (overridden by the deploy workflow)
public/                 Static files served as-is (photo + WebP, og-photo.jpg, resume.pdf, icons; robots.txt,
                        sitemap.xml and site.webmanifest are templates filled in at build time)
scripts/prerender.mjs   Post-build: prerender, JSON-LD, inline CSS, route pages, 404.html, URL templates
src/
  main.jsx              Entry point (global CSS imported before components)
  App.jsx               Page composition, page background, command palette, section routing (load + back/forward)
  navigation.js         Section routes, hrefs, scroll + history helpers
  entry-server.jsx      Build-time render entry used by scripts/prerender.mjs
  index.css             Design system: tokens (light + [data-theme='dark']), fonts, type scale, reset, layout,
                        shared classes (frame, buttons, chips, cards, glow card, marquee, reveal), theme transition
  hooks/                useTheme, useReveal, useSpotlight, useCountUp, useInView, usePrefersReducedMotion
  seo.js                JSON-LD graph (WebSite, ProfilePage, Person, projects) generated from data/
  data/                 All site content as JSON
  components/           One component + one CSS file per section
    Navbar (floating pill + mobile sheet), ThemeToggle, CommandPalette, ScrollProgress,
    Blueprint (line-art motif + the page-long network background), Marquee, TerminalDivider (command-line section divider),
    Chomper (Byte, the mascot: path follower, hero name reveal, Contact wire, background buddy),
    Hero, About, Experience, Projects,
    Skills, Achievements, Contact (+ ContactForm, footer), Icons,
    SectionLink (anchor to a section route)
```

## Editing content

All text lives in `src/data/`. Edit the JSON and the page updates; no component changes needed.

| File                  | What it holds                                   |
|-----------------------|-------------------------------------------------|
| `profile.json`        | Name, role, headline, summary, stack line, availability, links, resume file, GitHub username, optional `leetcode` URL and `contactFormEndpoint` |
| `experience.json`     | Roles: company, title, `employment` (Full-time / Internship), period, summary, highlights, tech, optional `roles` (promotion timeline within one company) and `caseStudy` anchor |
| `education.json`      | Degree, institution, period, CGPA               |
| `projects.json`       | `filters` and the `projects` list: each has `kind`, `categories`, a one-sentence `summary` (shown on the card), `role`, `problem` (a string or a list of paragraphs), `built` and `impact` bullets (`lead` + `text`, or `lead` + a `points` list), `stack`, optional `title` (case-study heading), `overview` (like `problem`), `cardTags` (stack items shown on the card, default 4), `metrics`, `pipeline` steps and `links` |
| `skills.json`         | Skill groups; items listed in `core` are highlighted |
| `achievements.json`   | Publications / academic highlights              |
| `certifications.json` | Certificates with issuer, date and verification link (empty link = plain text) |

A project's step-by-step diagram comes from its `pipeline` array in `projects.json`.

### Contact form (optional)

The site is static, so the form only renders when an endpoint is configured. Create a form at
[Formspree](https://formspree.io) (or any service accepting JSON `POST` with `Accept: application/json`)
and either set `contactFormEndpoint` in `profile.json` or build with `VITE_CONTACT_ENDPOINT=<url>`.
The form includes validation, loading/success/error states, a honeypot and duplicate-submit protection.

To update the resume, replace `public/resume.pdf`. To update the photo, replace `public/me.jpg` / `me.webp` (1024×1024) and `public/me-sm.jpg` / `me-sm.webp` (480×480); About crops it in CSS (the hero has no photo).

## Design system

"Royal blue on porcelain": a light-first palette (porcelain `#F4F7FF`, navy ink, royal blue `#2346D8`, a little gold for hairlines), with an opt-in dark theme. Everything is driven by CSS custom properties in `src/index.css`; components never hard-code colours.

- **Theme.** `<html data-theme="light|dark">` is set before first paint by a small inline script in `index.html`: `?theme=dark|light` (not stored, handy for previews), else the choice stored in `localStorage.theme`, else light. First visits are always light, whatever the system prefers. `src/hooks/useTheme.js` owns it afterwards; the toggle in the navbar reveals the new theme in a circle from the button (View Transitions API), cross-fades where that is missing, and swaps instantly under reduced motion. `<meta name="theme-color">` and the loading screen follow the theme.
- **Fonts.** Self-hosted variable fonts from `@fontsource-variable/*` (latin subset, declared in `src/index.css`): Instrument Sans for display and body, Fraunces italic for the one accent word in a heading, JetBrains Mono for labels and data. Only Instrument Sans is preloaded. No third-party font requests.
- **Background.** `PageBackground` (in `components/Blueprint.jsx`, rendered once by `App`) draws soft aurora gradients, a dotted engineering grid and a line-art network topology that runs the length of the page: devices in the side margins, one hop per section, with a small drawing of a familiar problem at each layer (firewall rules, failover, cache misses, rate limiting, invalidation, replication lag). Byte, a small chip character, follows the scroll position along it and eats the bit dots on the wire; a second, small one idles in the lower left margin on wide screens on a scripted loop. It is laid out after mount from the real section positions; on narrow screens it reduces to a thin rail. Decorative only.
- **Shared pieces.** `.frame` (hairline box with corner registration marks), the heading fade, pill buttons and chips, cards with a pointer spotlight, the glow card, `<Marquee />`, `<Blueprint />` fragments, scroll reveal (`.reveal`, `.reveal-stagger`), and the command palette (Cmd/Ctrl+K or `/`).
- **Motion.** Transform and opacity only, hover effects only for fine pointers, and everything is off or instant under `prefers-reduced-motion`.

## Commands

```bash
npm install       # install dependencies
npm run dev       # start the dev server
npm run lint      # run ESLint
npm run build     # production build into dist/
npm run preview   # preview the production build
npm run deploy    # manual fallback: publish dist/ to the gh-pages branch
```

### Base path and site URL

The build takes two settings, both with sensible local defaults:

| Setting         | Where                         | Default                        | Meaning                                              |
|-----------------|-------------------------------|--------------------------------|------------------------------------------------------|
| `BASE_PATH`     | environment (`vite.config.js`)| `/`                            | Path prefix for assets and routes (`/` or `/<repo>/`) |
| `VITE_SITE_URL` | `.env` or environment         | `https://svishal.in/` | Canonical URL (origin + base path, trailing slash)    |

Asset URLs in components use `import.meta.env.BASE_URL`; absolute URLs (canonical, Open Graph,
JSON-LD, sitemap, manifest) use `VITE_SITE_URL`. To build for a project page instead of the root:

```bash
BASE_PATH=/portfolio/ VITE_SITE_URL=https://vishals25.github.io/portfolio/ npm run build
```

## Prerendering & SEO

`npm run build` also renders the page to static HTML (`src/entry-server.jsx` → `scripts/prerender.mjs`)
and injects it into `dist/index.html`, so crawlers and link previews see the full content without
running JavaScript; `src/main.jsx` then hydrates it. Anything rendered on first paint must not read
browser-only APIs (`window`, `sessionStorage`) during render. Read them in effects instead.

The same step replaces the JSON-LD placeholder in `index.html` with a graph built from `src/data`
(`src/seo.js`), inlines the built stylesheet so first paint needs no extra request, and stamps
today's date into `sitemap.xml`. Share previews use `public/og-photo.jpg` (1200×630) and the hero headline from `profile.json`.

## Loading screen

The loading mark is static markup in `index.html` with inline CSS (in the current theme's colours), so it paints with the first
frame and fades on its own timer (under a second) without waiting for the JS bundle. `App.jsx` removes the
node once the fade ends. It is hidden entirely without JavaScript or when the visitor prefers
reduced motion.

## Deployment

Pushing to `main` deploys automatically: `.github/workflows/deploy.yml` installs, lints, builds and
publishes `dist/` to GitHub Pages. The repo's **Settings → Pages → Source** must be set to
**GitHub Actions**. (Serving `main` directly would publish the unbuilt source `index.html`, which
renders a blank page.)

The workflow derives `BASE_PATH` and `VITE_SITE_URL` from the repository, so the same code works
in all three setups:

| Setup                                   | URL                                   | What to do                                              |
|-----------------------------------------|---------------------------------------|---------------------------------------------------------|
| Repo named `vishals25.github.io`        | `https://vishals25.github.io/`        | Rename this repo (Settings → General → Repository name) |
| Any other repo name, e.g. `portfolio`   | `https://vishals25.github.io/portfolio/` | Nothing; base path becomes `/portfolio/`             |
| Custom domain                           | `https://<domain>/`                   | **Current setup** (`svishal.in`). Add `public/CNAME` containing the domain and point DNS at GitHub Pages |

Serving at the root needs the repo to be the user site (`<owner>.github.io`); GitHub Pages has no
other way to put a project repo at the root. After renaming, the old `/portfolio/` URL stops
resolving. To keep it alive, create a tiny repo named `portfolio` whose `index.html` contains
`<meta http-equiv="refresh" content="0; url=https://vishals25.github.io/">`.

Route pages (`/about`, …) are real files in `dist/`, and `404.html` is a copy of the home page, so
any unknown path still renders the site (with a 404 status, which is fine for a static host).
