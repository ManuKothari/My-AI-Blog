// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  auditFeedText,
  auditDuplicates,
  auditHtml,
  auditSitemap,
  auditStatus,
  expectedSchemaTypes,
  parseSitemapLocs,
} from "../../scripts/audit-site.mjs";

const ORIGIN = "https://manukothari.com";

type PageOpts = {
  pathname?: string;
  canonicals?: string[];
  ogUrl?: string | null;
  ogImage?: string | null;
  title?: string | null;
  description?: string | null;
  lang?: string | null;
  rss?: boolean;
  types?: string[];
  ldRaw?: string[];
  body?: string;
  /** Number of h1 elements to emit; defaults to one. */
  h1?: number;
};

/** Emits a head that satisfies every HTML rule for the given pathname. */
function page(o: PageOpts = {}): { pathname: string; html: string; origin: string } {
  const pathname = o.pathname ?? "/blog/example";
  const url = pathname === "/" ? ORIGIN : `${ORIGIN}${encodeURI(pathname)}`;
  const canonicals = o.canonicals ?? [url];
  const types = o.types ?? expectedSchemaTypes(pathname);
  const ld = o.ldRaw ?? types.map((t) => JSON.stringify({ "@context": "https://schema.org", "@type": t }));
  const lang = o.lang === null ? "" : ` lang="${o.lang ?? "en"}"`;
  const parts = [
    o.title === null ? "" : `<title>${o.title ?? "A title"}</title>`,
    o.description === null ? "" : `<meta name="description" content="${o.description ?? "A description"}"/>`,
    ...canonicals.map((c) => `<link rel="canonical" href="${c}"/>`),
    o.rss === false ? "" : `<link rel="alternate" type="application/rss+xml" href="${ORIGIN}/rss.xml"/>`,
    o.ogUrl === null ? "" : `<meta property="og:url" content="${o.ogUrl ?? url}"/>`,
    `<meta property="og:title" content="T"/><meta property="og:description" content="D"/>`,
    o.ogImage === null ? "" : `<meta property="og:image" content="${o.ogImage ?? `${ORIGIN}/opengraph-image`}"/>`,
    ...ld.map((j) => `<script type="application/ld+json">${j}</script>`),
  ];
  const html = `<!DOCTYPE html><html${lang}><head>${parts.join("")}</head><body>${"<h1>Heading</h1>".repeat(o.h1 ?? 1)}${o.body ?? ""}</body></html>`;
  return { pathname, html, origin: ORIGIN };
}

const hasRule = (violations: { rule: string }[], rule: string) =>
  violations.some((v) => v.rule === rule);

type RuleCase = { rule: string; run: (ok: boolean) => { rule: string }[] };

const html = (ok: PageOpts, bad: PageOpts) => (pass: boolean) => auditHtml(page(pass ? ok : bad));

const RULE_CASES: RuleCase[] = [
  { rule: "canonical.single", run: html({}, { canonicals: [] }) },
  { rule: "canonical.origin", run: html({}, { canonicals: ["http://localhost:3000/blog/example"] }) },
  { rule: "canonical.path", run: html({}, { canonicals: [`${ORIGIN}/blog/other`] }) },
  { rule: "og.url-matches-canonical", run: html({}, { ogUrl: `${ORIGIN}/blog/other` }) },
  { rule: "og.required", run: html({}, { ogImage: null }) },
  { rule: "meta.title", run: html({}, { title: null }) },
  { rule: "meta.description", run: html({}, { description: null }) },
  { rule: "domain.forbidden", run: html({}, { body: "<p>http://localhost:3000</p>" }) },
  { rule: "feed.autodiscovery", run: html({}, { rss: false }) },
  { rule: "jsonld.parse", run: html({}, { ldRaw: ["{not json"] }) },
  { rule: "jsonld.expected", run: html({}, { types: ["BreadcrumbList"] }) },
  {
    rule: "anchor.resolves",
    run: html(
      { body: '<a href="#intro">x</a><h2 id="intro">Intro</h2>' },
      { body: '<a href="#intro">x</a><h2 id="other">Intro</h2>' },
    ),
  },
  { rule: "html.lang", run: html({}, { lang: null }) },
  { rule: "h1.single", run: html({}, { h1: 0 }) },
  { rule: "h1.single", run: html({}, { h1: 2 }) },
  {
    rule: "img.alt",
    run: html(
      { body: '<img src="/a.png" alt="A chart"/><img src="/b.png" alt=""/>' },
      { body: '<img src="/a.png"/>' },
    ),
  },
  {
    rule: "meta.title-unique",
    run: (ok) =>
      auditDuplicates([
        { path: "/a", title: "One", description: "d1" },
        { path: "/b", title: ok ? "Two" : "One", description: "d2" },
      ]),
  },
  {
    rule: "meta.description-unique",
    run: (ok) =>
      auditDuplicates([
        { path: "/a", title: "One", description: "same" },
        { path: "/b", title: "Two", description: ok ? "other" : "same" },
      ]),
  },
  {
    rule: "http.status",
    run: (ok) =>
      ok
        ? [
            ...auditStatus({ pathname: "/a", status: 200 }),
            ...auditStatus({ pathname: "/a", status: 308, location: "/b", targetStatus: 200 }),
          ]
        : [
            ...auditStatus({ pathname: "/a", status: 404 }),
            ...auditStatus({ pathname: "/a", status: 308, location: "/b", targetStatus: 404 }),
          ],
  },
  {
    rule: "sitemap.origin",
    run: (ok) =>
      auditSitemap({
        xml: `<urlset><url><loc>${ok ? ORIGIN : "http://localhost:3000"}/blog</loc></url></urlset>`,
        origin: ORIGIN,
      }),
  },
];

describe("audit rules", () => {
  it.each(RULE_CASES)("$rule passes a compliant fixture and flags a broken one", ({ rule, run }) => {
    expect(hasRule(run(true), rule)).toBe(false);
    expect(hasRule(run(false), rule)).toBe(true);
  });

  it("flags every failing http.status fixture, not just one", () => {
    const failing = RULE_CASES.find((c) => c.rule === "http.status")!.run(false);
    expect(failing).toHaveLength(2);
  });
});

describe("canonical path comparison", () => {
  it("root canonical is the bare origin", () => {
    const result = auditHtml(page({ pathname: "/", canonicals: [ORIGIN], ogUrl: ORIGIN }));
    expect(hasRule(result, "canonical.path")).toBe(false);
  });

  it("a %20 tag canonical matches the decoded path", () => {
    const good = auditHtml(page({ pathname: "/blog/tags/vector search" }));
    const bad = auditHtml(
      page({ pathname: "/blog/tags/vector search", canonicals: [`${ORIGIN}/blog/tags/vector-search`] }),
    );
    expect(hasRule(good, "canonical.path")).toBe(false);
    expect(hasRule(bad, "canonical.path")).toBe(true);
  });

  it("an entity-encoded canonical is decoded before comparison", () => {
    const url = `${ORIGIN}/blog/example?a=1&amp;b=2`;
    const result = auditHtml(page({ canonicals: [url], ogUrl: url }));
    expect(hasRule(result, "og.url-matches-canonical")).toBe(false);
    expect(hasRule(result, "canonical.single")).toBe(false);
  });
});

describe("expectedSchemaTypes", () => {
  it.each([
    ["/", ["WebSite", "Person"]],
    ["/about", ["ProfilePage"]],
    ["/blog/evaluating-rag-gemini-judge", ["BlogPosting", "BreadcrumbList"]],
    ["/blog/tags/rag", ["BreadcrumbList"]],
    ["/now", ["BreadcrumbList"]],
    ["/series", ["CollectionPage", "BreadcrumbList"]],
    ["/series/production-rag", ["CollectionPage", "BreadcrumbList"]],
  ])("%s", (pathname, types) => {
    expect(expectedSchemaTypes(pathname)).toEqual(types);
  });
});

describe("auditDuplicates", () => {
  it("reports each page sharing a title or description", () => {
    const result = auditDuplicates([
      { path: "/a", title: "Same", description: "x" },
      { path: "/b", title: "Same", description: "y" },
      { path: "/c", title: "Same", description: "z" },
    ]);
    expect(result.map((v) => v.path)).toEqual(["/a", "/b", "/c"]);
  });

  it("ignores pages with an empty title or description", () => {
    expect(
      auditDuplicates([
        { path: "/a", title: "", description: "" },
        { path: "/b", title: "", description: "" },
      ]),
    ).toEqual([]);
  });
});

describe("feeds and sitemap parsing", () => {
  it("auditFeedText flags localhost in RSS", () => {
    const result = auditFeedText({
      name: "/rss.xml",
      text: "<link>http://localhost:3000/blog/x</link>",
      origin: ORIGIN,
    });
    expect(hasRule(result, "domain.forbidden")).toBe(true);
  });

  it("parseSitemapLocs returns every loc", () => {
    const xml = "<urlset><url><loc>https://a.test/x</loc></url><url><loc>https://a.test/y&amp;z</loc></url></urlset>";
    expect(parseSitemapLocs(xml)).toEqual(["https://a.test/x", "https://a.test/y&z"]);
  });
});

describe("module import", () => {
  const originalArgv = process.argv;

  afterEach(() => {
    process.argv = originalArgv;
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("importing the module does not crawl when it is not the entry point", async () => {
    const fetchStub = vi.fn().mockRejectedValue(new Error("unexpected fetch"));
    vi.stubGlobal("fetch", fetchStub);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    process.argv = ["node", "/somewhere/else.mjs"];

    vi.resetModules();
    await import("../../scripts/audit-site.mjs");
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(fetchStub).not.toHaveBeenCalled();
  });
});
