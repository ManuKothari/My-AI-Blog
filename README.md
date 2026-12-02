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

## Deployment

Deployed 2026-12-01 to the Vercel project `my-ai-blog` (team `manukothari-4304s-projects`, project ID `prj_J4nwgFpOV5JPcjVxsle6EY0cKB02`) as production deployment `dpl_6jxFumTpoBVy5nuYCZXv1eeCeeWi` (`my-ai-blog-34zspax44-manukothari-4304s-projects.vercel.app`). The directory is never linked; every command passes `--project`.

```bash
npm run deploy:check -- --project my-ai-blog   # image scan, then `vercel deploy --dry` gate (no upload)
npm run deploy -- --project my-ai-blog         # same checks, then one `vercel deploy --prod --yes`
```

The CLI uploads the working tree and ignores `.gitignore`, so `.vercelignore` is an allowlist of build inputs. The guard reads only the `files` listing of the dry run (the `ignored` array is excluded from upload), fails closed when that listing is missing, rejects secrets and tooling paths, and requires a lockfile that resolves from `registry.npmjs.org` only. `npm run audit:images` runs first. Never run `vercel link`, `vercel env pull`, or `vercel env ls --json`.

### Domains

`https://manukothari.com` is canonical. `www.manukothari.com` redirects to it with a 308 (Vercel domain redirect, backed by a `redirects()` rule in `next.config.ts`). The nameservers stay at name.com; only DNS records point at Vercel. Certificates for both hosts are issued by Vercel (auto-renewing).

| Host | Type | Value | TTL | name.com record ID |
|---|---|---|---|---|
| `@` | A | `216.198.79.1` | 300 | 294615341 |
| `@` | A | `64.29.17.1` | 300 | 294615345 |
| `www` | CNAME | `d5f09d6c19a371c4.vercel-dns-017.com` | 300 | 294615346 |
| `@` | TXT | `v=spf1 -all` | 300 | 294615349 |
| `_dmarc` | TXT | `v=DMARC1; p=reject` | 300 | 294615351 |

The SPF and DMARC records declare that the domain sends no mail. Replace both before adopting any email provider.

### Operations

- Analytics: Vercel Web Analytics (cookieless) is enabled. Speed Insights is not.
- Gemini: production uses the pre-existing `GOOGLE_GENERATIVE_AI_API_KEY`. `/api/chat`, `/api/analyze`, and `/api/embeddings` are public and unthrottled, and every call bills the key. Request bodies are capped; cap the key itself with a free-tier Google AI Studio project or a daily Generative Language API quota.
- Git: the project is connected to `ManuKothari/My-AI-Blog` with production branch `main`. This branch was deployed through the CLI, so merge it promptly; a push to `main` otherwise redeploys older code.
- Search engines: no verification tokens are configured. Discovery relies on the `Sitemap` line in `robots.txt`.
- Expiry: the domain expires 2027-12-01 with auto-renew OFF. Renewal is manual and is never performed by automation.

### Rollback

- Code: `vercel rollback <deployment-url> --yes --project my-ai-blog --scope manukothari-4304s-projects`. The previous production deployment is `my-ai-blog-801kqkag2-manukothari-4304s-projects.vercel.app`.
- DNS: `DELETE https://api.name.com/v4/domains/manukothari.com/records/<id>` for the record IDs above only. Do not touch registrar settings (lock, privacy, renewal, nameservers).
