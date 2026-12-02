// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  DEFAULT_OG_IMAGE,
  INDEX_ROBOTS,
  TITLE_SUFFIX,
  buildArticleMetadata,
  buildCollectionMetadata,
  buildPageMetadata,
  buildVerification,
  formatPostTitle,
  truncateMeta,
} from "@/lib/seo";
import { siteConfig } from "@/lib/site";
import { makePost } from "../fixtures/post";

const post = makePost({
  slug: "evaluating-rag",
  title: "Evaluating RAG",
  description: "How to evaluate retrieval pipelines.",
  date: "2026-05-20",
  tags: ["rag", "evaluation"],
  readingTime: 5,
  wordCount: 1000,
});

describe("truncateMeta", () => {
  it("leaves short text unchanged", () => {
    expect(truncateMeta("A  short\n line")).toBe("A short line");
  });

  it("cuts at a word boundary with an ellipsis within the limit", () => {
    const text = "alpha beta gamma delta epsilon zeta";
    const result = truncateMeta(text, 20);
    expect(result).toBe("alpha beta gamma…");
    expect(result.length).toBeLessThanOrEqual(20);
  });

  it("strips trailing punctuation before the ellipsis", () => {
    expect(truncateMeta("alpha beta, gamma delta", 12)).toBe("alpha beta…");
  });

  it("hard-cuts a single long word", () => {
    const result = truncateMeta("x".repeat(50), 10);
    expect(result).toBe(`${"x".repeat(9)}…`);
  });
});

describe("formatPostTitle", () => {
  it("keeps the template for short titles", () => {
    expect(formatPostTitle("Short title")).toBe("Short title");
  });

  it("uses an absolute title beyond the 60-character budget", () => {
    const title = "t".repeat(60 - TITLE_SUFFIX.length + 1);
    expect(formatPostTitle(title)).toEqual({ absolute: title });
  });

  it("keeps the template exactly at the budget", () => {
    const title = "t".repeat(60 - TITLE_SUFFIX.length);
    expect(formatPostTitle(title)).toBe(title);
  });
});

describe("buildPageMetadata", () => {
  const meta = buildPageMetadata({
    title: "About",
    description: "About Manu.",
    path: "/about",
  });

  it("sets og url equal to canonical", () => {
    expect(meta.alternates?.canonical).toBe("/about");
    expect(meta.openGraph?.url).toBe("/about");
  });

  it("always includes the RSS alternate", () => {
    expect(meta.alternates?.types).toEqual({
      "application/rss+xml": "/rss.xml",
    });
  });

  it("includes the default OG image", () => {
    expect(meta.openGraph?.images).toEqual([DEFAULT_OG_IMAGE]);
    expect(meta.twitter?.images).toEqual([DEFAULT_OG_IMAGE.url]);
  });

  it("appends the brand suffix to social titles", () => {
    expect(meta.openGraph?.title).toBe(`About${TITLE_SUFFIX}`);
    expect(meta.twitter?.title).toBe(`About${TITLE_SUFFIX}`);
  });

  it("does not repeat the brand when the title already carries it", () => {
    const home = buildPageMetadata({
      title: siteConfig.title,
      description: "d",
      path: "/",
    });
    expect(home.openGraph?.title).toBe(siteConfig.title);
    expect(home.twitter?.title).toBe(siteConfig.title);
  });

  it("passes robots through for thin pages", () => {
    const thin = buildPageMetadata({
      title: "Thin",
      description: "d",
      path: "/blog/tags/thin",
      robots: { index: false, follow: true },
    });
    expect(thin.robots).toEqual({ index: false, follow: true });
    expect(meta.robots).toBeUndefined();
  });
});

describe("buildArticleMetadata", () => {
  it("omits images so the file-based post image applies", () => {
    const meta = buildArticleMetadata(post);
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).not.toHaveProperty("images");
    expect(meta.alternates?.canonical).toBe("/blog/evaluating-rag");
    expect(meta.alternates?.types).toEqual({
      "application/rss+xml": "/rss.xml",
    });
  });

  it("falls back modifiedTime to the publish date", () => {
    const meta = buildArticleMetadata(post);
    expect(meta.openGraph).toMatchObject({
      type: "article",
      publishedTime: "2026-05-20",
      modifiedTime: "2026-05-20",
      section: "rag",
      tags: ["rag", "evaluation"],
    });
    const updated = buildArticleMetadata({ ...post, updated: "2026-06-01" });
    expect(updated.openGraph).toMatchObject({ modifiedTime: "2026-06-01" });
  });

  it("uses the series as the article section", () => {
    const meta = buildArticleMetadata({ ...post, series: "Production RAG" });
    expect(meta.openGraph).toMatchObject({ section: "Production RAG" });
  });
});

describe("buildCollectionMetadata", () => {
  const meta = buildCollectionMetadata({
    title: "Production RAG: 4-part series",
    description: "Four parts on retrieval.",
    path: "/series/production-rag",
  });

  it("omits images so the file-based series card applies", () => {
    expect(meta.openGraph).not.toHaveProperty("images");
    expect(meta.twitter).not.toHaveProperty("images");
  });

  it("sets canonical, og url, and branded social titles", () => {
    expect(meta.alternates?.canonical).toBe("/series/production-rag");
    expect(meta.openGraph?.url).toBe("/series/production-rag");
    expect(meta.openGraph?.title).toBe(`Production RAG: 4-part series${TITLE_SUFFIX}`);
  });

  it("switches to an absolute title when the template would exceed 60 characters", () => {
    const long = "t".repeat(60 - TITLE_SUFFIX.length + 1);
    expect(
      buildCollectionMetadata({ title: long, description: "d", path: "/series/x" }).title,
    ).toEqual({ absolute: long });
  });
});

describe("INDEX_ROBOTS", () => {
  it("allows large snippets, large image previews, and unlimited video previews", () => {
    expect(INDEX_ROBOTS).toMatchObject({
      index: true,
      follow: true,
      googleBot: {
        "max-snippet": -1,
        "max-image-preview": "large",
        "max-video-preview": -1,
      },
    });
  });
});

describe("buildVerification", () => {
  it("omits unset providers", () => {
    expect(buildVerification({})).toBeUndefined();
    expect(buildVerification({ GOOGLE_SITE_VERIFICATION: "g" })).toEqual({
      google: "g",
    });
    expect(buildVerification({ BING_SITE_VERIFICATION: "b" })).toEqual({
      other: { "msvalidate.01": "b" },
    });
  });
});
