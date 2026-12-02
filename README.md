# manukothari.com

Personal site and engineering notebook for Manu Kothari, built with Next.js 16 (App Router), MDX, and Tailwind CSS 4. The canonical origin is `https://manukothari.com`.

## Development

```bash
npm install --registry https://registry.npmjs.org
npm run dev        # http://localhost:3000
npm run lint
npm run typecheck
npm run build && npm run start
```

Fonts (Geist, Geist Mono) are vendored under `src/app/fonts/`, so builds run offline.

## Testing

```bash
npm test           # vitest run (non-interactive)
npm run test:watch
```

Tests live in `__tests__/`, mirroring the source path, and run on Vitest with React Testing Library. Vitest cannot render async Server Components, so server-rendered output is verified by the site audit below.

## Authoring posts

Posts are MDX files in `content/posts/`. Frontmatter is validated at build time, so a malformed post fails the build instead of shipping.

- Required fields: `title`, `description`, `date` (`YYYY-MM-DD`), `tags` (an array of non-empty strings).
- Optional fields: `updated` (`YYYY-MM-DD`), `series` (a shared series name), `seriesOrder` (a positive integer).
- The filename is the URL slug and must never change.
- `##` and `###` headings feed the table of contents.
- Inline math uses `$$...$$`; a single `$` is plain text, so prices such as `$0.003` render as written.

## Site audit

`npm run audit:site` crawls the sitemap and the legacy URL inventory on a running server, then checks canonical links, Open Graph tags, JSON-LD, feed autodiscovery, in-page anchors, forbidden domains, and HTTP status.

```bash
npm run build && npm run start &
npm run audit:site -- --report-only            # print findings, always exit 0
npm run audit:site -- --path /blog/tags --exact
```

Flags: `--base URL` (server to crawl, default `http://localhost:3000`), `--origin URL` (expected canonical origin, default `https://manukothari.com`), `--path PREFIX`, `--exact`, `--report-only`. The run ends with `Audited N URLs: M violations` and exits 1 on any violation unless `--report-only` is set.

`npm run audit:images` fails when any image under `public/`, `src/`, or `content/` carries EXIF or XMP GPS metadata, and `npm run deploy` runs it first.
