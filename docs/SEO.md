# SEO playbook for manukothari.com

An honest guide to what the site already does, how search engines will treat it, and what the owner still has to do by hand. Nothing here promises a ranking. Search engines publish no guarantees, and a new domain starts with no authority at all.

## 1. What is implemented

### Technical

| Area | Implementation | Where |
| --- | --- | --- |
| Canonical URLs | One canonical per page via `alternates.canonical`; `og:url` always equals it. Origin is a constant (`https://manukothari.com`), never an env var. | `src/lib/seo.ts`, `src/lib/site.ts` |
| www to apex | 308 redirect, both at Vercel and as a `redirects()` rule. | `next.config.ts` |
| Sitemap | `/sitemap.xml` lists home, writing, series, topics, pages, demos, posts, and indexable tags. `lastModified` derives from content (`updated ?? date`), never the build clock. | `src/app/sitemap.ts` |
| robots.txt | Allow all, disallow `/api/`, `Sitemap:` line. | `src/app/robots.ts` |
| Robots meta | Index pages carry `index, follow` plus `max-snippet:-1`, `max-image-preview:large`, `max-video-preview:-1`. Thin tag pages (one post, no hub) are `noindex, follow` and absent from the sitemap. | `INDEX_ROBOTS` in `src/lib/seo.ts`, `src/lib/topics.ts` |
| Titles and descriptions | Titles stay within 60 characters including the ` — Manu Kothari` suffix (longer titles switch to an absolute title). Descriptions are truncated at a word boundary at 160 characters. The audit script fails on duplicates. | `buildPageMetadata`, `buildArticleMetadata`, `buildCollectionMetadata` |
| JSON-LD | `WebSite` and `Person` (home), `ProfilePage` (about), `BlogPosting` with `datePublished`, `dateModified` (from `updated`), and `isPartOf` a `CreativeWorkSeries` whose `url` is the series page; `CollectionPage` with an `ItemList` of absolute URLs on `/series` and each pillar; `BreadcrumbList` on every inner page. | `src/lib/json-ld.ts` |
| Open Graph and Twitter | Per-post and per-series generated cards (`opengraph-image`), a default card for other pages, `summary_large_image`. | `src/app/blog/[slug]/opengraph-image.tsx`, `src/app/series/[slug]/opengraph-image.tsx`, `src/lib/og.tsx` |
| Feeds | RSS 2.0 at `/rss.xml` with one `<category>` per tag and `dc:creator`; `lastBuildDate` follows the newest `updated`. RSS 2.0 has no per-item modified element, so revisions surface through `lastBuildDate` only. `/llms.txt` lists series (with ordered parts), writing, topics, and pages. | `src/lib/feeds.ts` |
| Verification | `GOOGLE_SITE_VERIFICATION` and `BING_SITE_VERIFICATION` env vars emit the verification meta tags when set. | `buildVerification` in `src/lib/seo.ts` |
| Performance | Every content page is statically generated (`generateStaticParams`, `dynamicParams = false`). Fonts are vendored through `next/font/local`. No Content-Security-Policy nonce, because that would force dynamic rendering. Cookieless analytics. | `next.config.ts`, `src/app/layout.tsx` |
| Audit | `npm run audit:site` crawls the sitemap against a running build and checks status, canonical, OG, JSON-LD types, one H1, image alt, feed hygiene, and duplicate titles and descriptions. | `scripts/audit-site.mjs` |

### On-page patterns

- Visible breadcrumbs that match the `BreadcrumbList`: Home, Series, series name, post for series posts; Home, Writing, post otherwise.
- Series pillar pages (`/series/agentic-workflows`, `/series/production-rag`) with an answer-first intro, audience, prerequisites, outcomes, a numbered reading path, and links to the topic hub and the other series.
- Topic hubs (`/blog/tags/<tag>`) with curated "Start here" lists. Posts link up to their series and hub; the series banner on every part links to the pillar.
- Every post header shows the publish date, and "Updated <date>" only when `updated` differs from `date`.
- Related reading cards, a table of contents, stable heading ids, and series previous/next navigation.
- The internal-link test (`__tests__/content/internal-links.test.ts`) fails the build on broken internal links, dead heading fragments, generic anchor text ("here", "this post"), or anchors that quote retired post titles.

## 2. How search engines will find and rank this site

### Discovery and indexing timeline (new domain)

The domain is new. Expect the following as typical, not guaranteed:

- Days 1 to 7: Googlebot and Bingbot fetch `robots.txt` and the sitemap once it is submitted. Home and a handful of posts may be crawled. Indexing of an unknown domain is selective; "Discovered, currently not indexed" and "Crawled, currently not indexed" are normal early statuses.
- Weeks 2 to 6: most posts and the series pages tend to be indexed if they are internally linked and not near-duplicates. Pages appear for exact-title and brand queries (`Manu Kothari`) first.
- Months 2 to 6: impressions for long-tail, specific queries accumulate. Competitive head terms ("RAG", "AI agents") are dominated by established publishers and documentation; this site is unlikely to rank for them in the first year, if ever.
- Ranking is volatile for new sites. Early positions often move substantially for weeks without any change on the site.

### What actually moves rankings

1. **Intent match.** A page ranks when it answers the query better than the alternatives. Each post states its answer in the opening paragraph and targets one specific problem ("what each RAG pattern fixes and costs", "a policy gate for agents").
2. **Topical authority through pillar and cluster.** Ten posts in two series, tied to two pillars and five hubs, signal depth on agentic workflows and production RAG. Authority grows from additional, genuinely distinct posts that link into the same pillars, not from rewording existing ones.
3. **Backlinks.** Links from relevant, independent sites remain among the strongest signals, and on a new domain they are the scarcest one. Section 5 covers how to earn them.
4. **Core Web Vitals and page experience.** Static output and vendored fonts give a good baseline. Verify with the Core Web Vitals report in Search Console once enough field data exists (it needs real traffic) and with PageSpeed Insights. Treat it as a tiebreaker rather than a lever.
5. **Freshness.** Matters for fast-moving topics such as model versions and framework APIs. A real revision with a new `updated` date helps; a cosmetic one does not and can erode trust.
6. **Engagement and satisfaction.** Search engines do not publish how these are used. Clear structure, working code, and honest limits keep readers on the page and returning.

### What cannot be promised

- Any specific ranking, traffic level, or indexing date.
- That structured data produces rich results. `BlogPosting`, `CollectionPage`, and `BreadcrumbList` make the pages machine-readable; Google decides whether to show enhancements (breadcrumbs are the most likely).
- That `llms.txt` influences AI assistants or AI search. It is a low-cost convention, not a documented ranking input.
- Immunity from algorithm updates. Content quality systems reward pages that help readers, and they re-evaluate continuously.

## 3. On-page checklist for every new post

- [ ] **Title:** 60 characters or fewer including the suffix (about 45 for the title itself), primary keyword first, specific over clever.
- [ ] **Description:** 140 to 158 characters; states the outcome and the angle, no clipped ellipsis.
- [ ] **Answer-first paragraph:** the first paragraph answers the question or states the result before any backstory.
- [ ] **Headings:** descriptive `##` and `###` in a logical hierarchy; one H1 (the title, rendered by the post header, never repeated in the MDX). Phrase some headings as the questions readers search.
- [ ] **Internal links:** 4 to 8 contextual links with descriptive anchor text (never "here" or "this post"); link to the series page or topic hub; link to the previous and next part if it belongs to a series. The test enforces resolvability and anchor quality, not quantity.
- [ ] **Series membership:** set `series` (exactly matching a definition in `src/lib/series.ts`), `seriesOrder` (contiguous from 1), and keep dates non-decreasing with order. A new series needs a definition first, or the build fails by design.
- [ ] **Tags:** reuse existing tags; a tag used once is `noindex` until a second post or a hub exists.
- [ ] **Images and diagrams:** meaningful `alt` text; original diagrams over stock imagery.
- [ ] **Code:** only snippets that were run; label anything that was only syntax-checked.
- [ ] **`updated`:** change only for material revisions (corrected claim, new data, changed API). Never for typos.
- [ ] **Claims:** log unverifiable claims in `docs/CONTENT_REVIEW.md` and resolve them before promoting the post.
- [ ] **After publishing:** run `npm run audit:site` against the build, request indexing in Search Console, and add the post to the relevant hub's `startHere` list and series (if any).

## 4. Search Console and Bing Webmaster setup

### Google Search Console

1. Create a **Domain property** for `manukothari.com`. It covers every subdomain and protocol.
2. Verify with the DNS TXT record Google provides. The nameservers are at name.com, and records can be added through the name.com API with the token workflow described in the README (`POST https://api.name.com/v4/domains/manukothari.com/records` with `type: TXT`, `host: @`, and the verification string; the README's Operations and Rollback sections list the existing record IDs and the delete call). Keep the SPF and DMARC records intact. Alternative: a **URL-prefix property** verified by setting `GOOGLE_SITE_VERIFICATION` in the Vercel project environment and redeploying; the repo already renders the meta tag.
3. Submit `https://manukothari.com/sitemap.xml` under Sitemaps.
4. Use **URL Inspection** on `/`, `/series/agentic-workflows`, `/series/production-rag`, and each post; select "Request indexing" for new URLs (quota is small, so prioritize pillars and new posts).
5. Confirm the `www` host redirects (308) and that only the apex appears in coverage reports.

### Bing Webmaster Tools

1. Add the site, then either import it from Search Console (fastest) or verify through a DNS CNAME/TXT record or `BING_SITE_VERIFICATION` (rendered as `msvalidate.01`).
2. Submit the sitemap. Bing also offers IndexNow for instant URL pings; it is optional and not wired into this repo.

### What to monitor weekly

- **Pages report:** indexed versus not indexed; read the reason for each excluded URL. Thin tag pages are excluded on purpose.
- **Performance report:** impressions, clicks, CTR, and average position by page and by query. Look for pages with many impressions and a low CTR (rewrite title and description) and queries ranking in positions 8 to 20 (strengthen those pages or link to them more).
- **Sitemaps:** last read date and discovered URL count; it should equal the sitemap size.
- **Core Web Vitals and HTTPS reports** once data appears.
- **Manual actions and security issues:** should stay empty.
- **Bing:** the Search Performance report and crawl errors.

## 5. Off-page plan

Backlinks are earned by being worth citing. Do these in order of value.

1. **Link-worthy assets.**
   - The `rag-eval` package (`github.com/ManuKothari/rag-eval`): a runnable evaluation harness is more linkable than any essay. Give its README a clear install, a worked example, and a link to the RAG evaluation post and the Production RAG series.
   - The two series pillar pages: they are the canonical references to share.
   - Original artifacts inside posts: tables, decision matrices, the policy-gate code, evaluation datasets (clearly labeled as synthetic).
2. **Profile links.** GitHub profile README and each repo README link to the relevant pillar; LinkedIn Featured section holds the two series pillars; add the site to conference, podcast, and speaker pages as they appear. Keep the same name and short bio everywhere (the site's `Person` schema lists GitHub and LinkedIn in `sameAs`).
3. **Cross-posting with canonicals.** dev.to and Hashnode support a canonical URL setting: set it to the manukothari.com post, and publish after the original is indexed. Medium's import tool sets the canonical automatically. Syndicate a shortened or adapted version, never an identical copy with no canonical.
4. **Community sharing, without spam.** Share a post only where it answers an open question or adds data: Hacker News (a "Show HN" for `rag-eval`, or the post title as is), relevant subreddits (read each one's self-promotion rules first), and newsletters that accept submissions. Participate in those communities beyond your own links. One post per community per cycle, no repost loops, no coordinated upvoting, and no purchased links; these risk penalties and reputational damage.
5. **Direct outreach.** When a post corrects, extends, or benchmarks someone's published work, tell the author. Cite sources precisely and link out generously; outbound links to primary sources are a quality signal for readers.

## 6. E-E-A-T and quality: a frank section

Search engines state that AI-assisted drafting is permitted. What they act against is scaled, unreviewed, or unoriginal content that exists to rank rather than to help. These posts were drafted and rewritten with AI assistance. The risk is therefore not the tooling; it is the absence of verifiable first-hand substance.

The strongest differentiator is **experience that cannot be generated**: results the owner measured, code the owner ran, mistakes the owner made, and diagrams the owner drew. Until those are in the posts, the content is competent synthesis, which many sites also publish.

Priorities:

1. Work through `docs/CONTENT_REVIEW.md` and verify each claim against current primary sources before promoting a post.
2. Replace every synthetic or illustrative dataset and cost figure with real measurements wherever the owner has them, and keep the "synthetic" label where not.
3. Name the author prominently (the author card and `Person` schema are in place) and keep the About page factual.

### Five first-hand additions per series

**Agentic Workflows in Practice**

1. A real run log from an agent the owner operates: the trace of one failed run, annotated with the step where the harness stopped it and why.
2. Measured token and cost numbers for one workflow before and after context clearing and compaction, with the model, date, and prompt sizes stated.
3. A screenshot or diagram of the owner's actual orchestration (for example the code-review fan-out), drawn by hand, with the pattern the owner chose and the one abandoned.
4. A real evaluation set: 20 to 50 actual trajectories scored by the owner, with the judge-versus-human agreement computed (replacing the 15 synthetic runs, or placed beside them).
5. A short incident write-up from an agent that misbehaved in a real or staging environment, with the guardrail that would have, or did, catch it.

**Production RAG**

1. A real corpus: size, source, and the retrieval hit-rate measured on 30 or more real queries, replacing illustrative numbers.
2. A before-and-after table from the owner's own pipeline for one advanced pattern (reranking, hybrid search, or corrective RAG) with measured latency, cost per query, and quality change.
3. A trace from the ADK agent on a real question, including a wasted search and the stop rule firing.
4. The owner's human-labeled calibration set for the judge, with the labeling instructions and the measured agreement (the numbers the judge post currently presents illustratively).
5. A failure gallery: five real queries the pipeline answered wrongly, the cause of each, and the fix, with screenshots.

### Dates

Dates should reflect real publication and revision history over the long run. The current post dates were set editorially so the content reads as a spaced schedule, and each post carries `updated: 2026-12-02`. Going forward, publish on the actual date, and use `updated` only when a revision is material. Misleading freshness signals can be treated as manipulation and cost trust that is hard to rebuild. Consider restating the true publication history in `docs/CONTENT_REVIEW.md` or on the posts themselves if exact dates matter to readers.

## 7. A 90-day cadence

### Publishing rhythm

- **Weeks 1 to 2:** verify both search consoles, submit the sitemap, request indexing for the home page, both pillars, and every post. Complete the first-hand additions for the most-read post of each series. Update GitHub and LinkedIn profile links.
- **Weeks 3 to 12:** publish one substantial post every two to three weeks, each tied to a series or hub. A new series part must follow the checklist in section 3. Prefer fewer, deeper posts over frequent thin ones.
- **Week 4 and week 8:** share the `rag-eval` package and one pillar in one or two communities, as in section 5.

### Refresh rule

Review every post at 90 days, and sooner when a referenced model, API, or paper changes. If a fact changed, fix it, update the text, and bump `updated`. If nothing changed, do not touch the date. Retire or merge posts that never receive impressions after six months and duplicate another post's intent.

### What to measure

Track weekly in a spreadsheet, and review monthly:

| Metric | Source | What it tells you |
| --- | --- | --- |
| Impressions | Search Console, Performance | Whether the site is being shown at all |
| Average position | Search Console, by page and query | Where to focus (positions 8 to 20 are the opportunity) |
| CTR | Search Console | Title and description quality |
| Indexed pages | Search Console, Pages | Crawl and quality problems; target is every sitemap URL |
| Referring domains | Bing Webmaster, GitHub traffic, a free backlink checker | Whether outreach produces independent links |
| Engagement | Vercel Web Analytics (cookieless) | Which posts hold readers |

Reasonable early goals are indexing of every sitemap URL, a growing impressions curve, and the first independent referring domains. Rankings, if they come, come later and unevenly.
