#!/usr/bin/env node
/**
 * Site audit harness: crawls the generated sitemap plus the legacy URL
 * inventory and checks canonical, social, structured-data, feed, anchor,
 * heading, image-alt, cross-page uniqueness, and status rules against a
 * running server (`next start`).
 *
 * Pure checkers are named exports; `main` receives its effects and runs only
 * when the file is executed directly.
 */
import { runIfMain } from "./lib/run-cli.mjs";

const DEFAULT_BASE = "http://localhost:3000";
const DEFAULT_ORIGIN = "https://manukothari.com";
const FORBIDDEN_DOMAINS = ["localhost", "manukothari.dev"];
const FEED_PATHS = ["/rss.xml", "/llms.txt", "/sitemap.xml", "/robots.txt"];

const POST_SLUGS = [
  "advanced-rag-patterns-production",
  "agentic-ai-stack-frameworks",
  "agentic-rag-google-adk",
  "evaluating-rag-gemini-judge",
  "fine-tuning-gemma-vertex-ai",
  "multimodal-rag-gemini",
];

const TAGS = [
  "rag",
  "tutorial",
  "gemini",
  "production",
  "google%20adk",
  "architecture",
  "agents",
  "vertex%20ai",
  "vector%20search",
  "retrieval",
  "multimodal",
  "mcp",
  "lora",
  "llm-as-judge",
  "langgraph",
  "gemma",
  "fine-tuning",
  "evaluation",
];

/** Every URL ever published; each must keep returning 200 (or 308 to a 200). */
export const LEGACY_PATHS = [
  "/",
  "/blog",
  "/blog/tags",
  "/about",
  "/demos",
  "/demos/multimodal",
  "/demos/embeddings",
  ...POST_SLUGS.map((s) => `/blog/${s}`),
  ...POST_SLUGS.map((s) => `/blog/${s}/opengraph-image`),
  ...TAGS.map((t) => `/blog/tags/${t}`),
  "/rss.xml",
  "/sitemap.xml",
  "/robots.txt",
  "/opengraph-image",
  "/favicon.ico",
  "/manu-kothari.jpg",
  "/api/search-index",
];

/** Decodes the five entities Next emits inside attribute values. */
function decodeEntities(value) {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function parseAttributes(source) {
  const attrs = {};
  const re = /([^\s"'=<>/]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'))?/g;
  for (const m of source.matchAll(re)) {
    attrs[m[1].toLowerCase()] = decodeEntities(m[2] ?? m[3] ?? "");
  }
  return attrs;
}

/**
 * Paths are compared in decoded form so that `vector%20search` equals
 * `vector search` regardless of which side arrives percent-encoded.
 */
function decodePath(path) {
  try {
    return decodeURIComponent(path);
  } catch {
    return path;
  }
}

function comparableUrl(href, origin) {
  const url = new URL(href, origin);
  return `${url.origin}${decodePath(url.pathname)}${url.search}`;
}

export function parseSitemapLocs(xml) {
  return [...xml.matchAll(/<loc>\s*([^<]*?)\s*<\/loc>/g)].map((m) =>
    decodeEntities(m[1]),
  );
}

export function extractHead(html) {
  const jsonLd = [];
  const withoutLd = html.replace(
    /<script\b([^>]*)>([\s\S]*?)<\/script>/gi,
    (_, attrs, body) => {
      if (/type\s*=\s*["']application\/ld\+json["']/i.test(attrs)) {
        jsonLd.push(body);
      }
      return "";
    },
  );

  const head = {
    title: null,
    description: null,
    lang: null,
    canonicals: [],
    og: {},
    twitter: {},
    alternates: [],
    jsonLd,
    ids: new Set(),
    anchors: [],
  };

  const titleMatch = withoutLd.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  if (titleMatch) head.title = decodeEntities(titleMatch[1]).trim();

  const tagRe = /<([a-zA-Z][\w-]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/g;
  for (const m of withoutLd.matchAll(tagRe)) {
    const tag = m[1].toLowerCase();
    const attrs = parseAttributes(m[2]);
    if (attrs.id) head.ids.add(attrs.id);
    if (tag === "html" && attrs.lang) head.lang = attrs.lang;
    if (tag === "a" && attrs.href?.startsWith("#") && attrs.href.length > 1) {
      head.anchors.push(decodePath(attrs.href.slice(1)));
    }
    if (tag === "meta") {
      const key = attrs.property ?? attrs.name;
      if (key === "description") head.description = attrs.content ?? "";
      else if (key?.startsWith("og:")) head.og[key] = attrs.content ?? "";
      else if (key?.startsWith("twitter:")) head.twitter[key] = attrs.content ?? "";
    }
    if (tag === "link") {
      const rel = (attrs.rel ?? "").toLowerCase();
      if (rel === "canonical") head.canonicals.push(attrs.href ?? "");
      if (rel === "alternate") head.alternates.push(attrs);
    }
  }
  return head;
}

export function expectedSchemaTypes(pathname) {
  const path = decodePath(pathname);
  if (path === "/") return ["WebSite", "Person"];
  if (path === "/about") return ["ProfilePage"];
  if (path === "/series" || /^\/series\/[^/]+$/.test(path)) {
    return ["CollectionPage", "BreadcrumbList"];
  }
  if (/^\/blog\/(?!tags(?:\/|$))[^/]+$/.test(path)) {
    return ["BlogPosting", "BreadcrumbList"];
  }
  return ["BreadcrumbList"];
}

function collectTypes(node, found) {
  if (Array.isArray(node)) {
    node.forEach((n) => collectTypes(n, found));
  } else if (node && typeof node === "object") {
    const type = node["@type"];
    if (typeof type === "string") found.add(type);
    else if (Array.isArray(type)) type.forEach((t) => found.add(t));
    collectTypes(node["@graph"], found);
  }
}

function violation(rule, path, message) {
  return { rule, path, message };
}

export function auditHtml({ pathname, html, origin }) {
  const path = decodePath(pathname);
  const head = extractHead(html);
  const out = [];
  const add = (rule, message) => out.push(violation(rule, path, message));

  if (head.canonicals.length !== 1) {
    add("canonical.single", `expected 1 canonical link, found ${head.canonicals.length}`);
  }
  const canonical = head.canonicals[0];
  if (canonical) {
    const url = new URL(canonical, origin);
    if (url.origin !== new URL(origin).origin) {
      add("canonical.origin", `canonical points at ${url.origin}`);
    }
    if (decodePath(url.pathname) !== path) {
      add("canonical.path", `canonical path ${decodePath(url.pathname)} differs from ${path}`);
    }
    const ogUrl = head.og["og:url"];
    if (!ogUrl || comparableUrl(ogUrl, origin) !== comparableUrl(canonical, origin)) {
      add("og.url-matches-canonical", `og:url is ${ogUrl ?? "missing"}`);
    }
  }

  for (const key of ["og:title", "og:description", "og:image"]) {
    if (!head.og[key]) add("og.required", `${key} is missing`);
  }
  const image = head.og["og:image"];
  if (image && new URL(image, origin).origin !== new URL(origin).origin) {
    add("og.required", `og:image is not on ${origin}`);
  } else if (image && !/^https?:\/\//.test(image)) {
    add("og.required", "og:image is not absolute");
  }

  if (!head.title) add("meta.title", "title is missing or empty");
  if (!head.description) add("meta.description", "meta description is missing or empty");

  for (const domain of FORBIDDEN_DOMAINS) {
    if (html.includes(domain)) add("domain.forbidden", `found ${domain}`);
  }

  const hasRss = head.alternates.some(
    (a) =>
      a.type === "application/rss+xml" &&
      comparableUrl(a.href ?? "", origin) === `${new URL(origin).origin}/rss.xml`,
  );
  if (!hasRss) add("feed.autodiscovery", "RSS alternate link is missing");

  const found = new Set();
  for (const block of head.jsonLd) {
    try {
      collectTypes(JSON.parse(block), found);
    } catch {
      add("jsonld.parse", "a JSON-LD block is not valid JSON");
    }
  }
  const missing = expectedSchemaTypes(path).filter((t) => !found.has(t));
  if (missing.length > 0) add("jsonld.expected", `missing ${missing.join(", ")}`);

  for (const anchor of new Set(head.anchors)) {
    if (!head.ids.has(anchor)) add("anchor.resolves", `#${anchor} has no target`);
  }
  if (!head.lang) add("html.lang", "html lang attribute is missing");

  const h1Count = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1Count !== 1) add("h1.single", `expected exactly 1 h1, found ${h1Count}`);

  const missingAlt = (html.match(/<img\b[^>]*>/gi) ?? []).filter(
    (tag) => !/\salt\s*=/i.test(tag),
  ).length;
  if (missingAlt > 0) add("img.alt", `${missingAlt} img without an alt attribute`);

  return out;
}

/**
 * Cross-page rule: every page needs its own title and description. Pages with
 * an empty value are skipped here; `meta.title`/`meta.description` flag those.
 * @param {{ path: string, title: string | null, description: string | null }[]} pages
 */
export function auditDuplicates(pages) {
  const out = [];
  for (const [field, rule] of [
    ["title", "meta.title-unique"],
    ["description", "meta.description-unique"],
  ]) {
    const byValue = new Map();
    for (const page of pages) {
      const value = page[field]?.trim();
      if (value) byValue.set(value, [...(byValue.get(value) ?? []), page.path]);
    }
    for (const [value, paths] of byValue) {
      if (paths.length < 2) continue;
      for (const path of paths) {
        out.push(violation(rule, path, `${field} shared with ${paths.length - 1} other page(s): ${value.slice(0, 60)}`));
      }
    }
  }
  return out;
}

/** @param {{ name: string, text: string, origin?: string }} input */
export function auditFeedText({ name, text }) {
  return FORBIDDEN_DOMAINS.filter((d) => text.includes(d)).map((d) =>
    violation("domain.forbidden", name, `found ${d}`),
  );
}

export function auditSitemap({ xml, origin }) {
  const prefix = new URL(origin).origin;
  return parseSitemapLocs(xml)
    .filter((loc) => loc !== prefix && !loc.startsWith(`${prefix}/`))
    .map((loc) => violation("sitemap.origin", "/sitemap.xml", `${loc} is not on ${prefix}`));
}

/** @param {{ pathname: string, status: number, location?: string, targetStatus?: number }} input */
export function auditStatus({ pathname, status, location, targetStatus }) {
  if (status === 200) return [];
  if (status === 308 && targetStatus === 200) return [];
  const detail = status === 308 ? ` to ${location ?? "?"} (${targetStatus ?? "unresolved"})` : "";
  return [violation("http.status", decodePath(pathname), `status ${status}${detail}`)];
}

function parseArgs(argv) {
  const opts = { base: DEFAULT_BASE, origin: DEFAULT_ORIGIN, path: null, exact: false, reportOnly: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--base") opts.base = argv[++i];
    else if (arg === "--origin") opts.origin = argv[++i];
    else if (arg === "--path") opts.path = argv[++i];
    else if (arg === "--exact") opts.exact = true;
    else if (arg === "--report-only") opts.reportOnly = true;
  }
  return opts;
}

function selected(path, opts) {
  if (!opts.path) return true;
  const decoded = decodePath(path);
  return opts.exact ? decoded === opts.path : decoded.startsWith(opts.path);
}

async function fetchPage(fetchImpl, base, path) {
  const res = await fetchImpl(new URL(path, base), { redirect: "manual" });
  const result = {
    status: res.status,
    location: res.headers.get("location") ?? undefined,
    type: res.headers.get("content-type") ?? "",
    res,
  };
  if (res.status === 308 && result.location) {
    const target = await fetchImpl(new URL(result.location, base), { redirect: "manual" });
    result.targetStatus = target.status;
    await target.body?.cancel();
  }
  return result;
}

export async function main(argv, deps = {}) {
  const fetchImpl = deps.fetch ?? globalThis.fetch;
  const log = deps.log ?? ((line) => console.log(line));
  const opts = parseArgs(argv);

  const violations = [];
  const sitemapRes = await fetchPage(fetchImpl, opts.base, "/sitemap.xml");
  const sitemapXml = sitemapRes.status === 200 ? await sitemapRes.res.text() : "";
  if (sitemapRes.status !== 200) await sitemapRes.res.body?.cancel();
  const sitemapPaths = parseSitemapLocs(sitemapXml).map((loc) => {
    const url = new URL(loc);
    return url.pathname + url.search;
  });

  const paths = [...new Set([...sitemapPaths, ...LEGACY_PATHS, ...FEED_PATHS])].filter((p) =>
    selected(p, opts),
  );

  const seen = new Map();
  for (const path of paths) {
    const page = await fetchPage(fetchImpl, opts.base, path);
    violations.push(...auditStatus({ pathname: path, ...page }));
    const isFeed = FEED_PATHS.includes(path);
    if (page.status === 200 && page.type.includes("text/html")) {
      const html = await page.res.text();
      violations.push(...auditHtml({ pathname: path, html, origin: opts.origin }));
      const head = extractHead(html);
      seen.set(decodePath(path), { path: decodePath(path), title: head.title, description: head.description });
    } else if (page.status === 200 && isFeed) {
      const text = await page.res.text();
      violations.push(...auditFeedText({ name: path, text, origin: opts.origin }));
      if (path === "/sitemap.xml") {
        violations.push(...auditSitemap({ xml: text, origin: opts.origin }));
      }
    } else {
      await page.res.body?.cancel();
    }
  }

  violations.push(...auditDuplicates([...seen.values()]));

  const byRule = new Map();
  for (const v of violations) {
    byRule.set(v.rule, [...(byRule.get(v.rule) ?? []), v]);
  }
  for (const [rule, items] of [...byRule].sort()) {
    log(`${rule} (${items.length})`);
    for (const v of items) log(`  ${v.path}  ${v.message}`);
  }
  log(`Audited ${paths.length} URLs: ${violations.length} violations`);
  return violations.length > 0 && !opts.reportOnly ? 1 : 0;
}

runIfMain(import.meta.url, main);
