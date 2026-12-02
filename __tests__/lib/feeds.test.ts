// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { PostMeta } from "@/lib/posts";
import { buildLlmsTxt, buildRssXml, escapeXml } from "@/lib/feeds";

import { makePost } from "../fixtures/post";

const post = (overrides: Partial<PostMeta> = {}) =>
  makePost({
    slug: "first",
    title: "First",
    description: "First description",
    date: "2026-05-20",
    tags: ["rag", "evaluation"],
    readingTime: 3,
    wordCount: 600,
    ...overrides,
  });

describe("escapeXml", () => {
  it("escapes the five XML special characters", () => {
    expect(escapeXml(`<a href="x">Tom & 'Jerry'</a>`)).toBe(
      "&lt;a href=&quot;x&quot;&gt;Tom &amp; &apos;Jerry&apos;&lt;/a&gt;",
    );
  });
});

describe("buildRssXml", () => {
  it("escapes markup in titles and descriptions", () => {
    const xml = buildRssXml({
      posts: [post({ title: "A <b> & C", description: "x > y" })],
    });
    expect(xml).toContain("<title>A &lt;b&gt; &amp; C</title>");
    expect(xml).toContain("<description>x &gt; y</description>");
  });

  it("emits absolute links and guids", () => {
    const xml = buildRssXml({ posts: [post()] });
    expect(xml).toContain("<link>https://manukothari.com/blog/first</link>");
    expect(xml).toContain(
      '<guid isPermaLink="true">https://manukothari.com/blog/first</guid>',
    );
    expect(xml).toContain(
      '<atom:link href="https://manukothari.com/rss.xml" rel="self"',
    );
    expect(xml).not.toContain("localhost");
  });

  it("emits one category per tag and a dc:creator", () => {
    const xml = buildRssXml({ posts: [post()] });
    expect(xml).toContain("<category>rag</category>");
    expect(xml).toContain("<category>evaluation</category>");
    expect(xml).toContain("<dc:creator>Manu Kothari</dc:creator>");
    expect(xml).toContain('xmlns:dc="http://purl.org/dc/elements/1.1/"');
  });

  it("sets lastBuildDate from the newest post", () => {
    const xml = buildRssXml({
      posts: [
        post({ slug: "a", date: "2026-01-01" }),
        post({ slug: "b", date: "2026-02-01", updated: "2026-03-05" }),
      ],
    });
    expect(xml).toContain(
      "<lastBuildDate>Thu, 05 Mar 2026 00:00:00 GMT</lastBuildDate>",
    );
  });

  it("produces a valid channel without posts", () => {
    const xml = buildRssXml({ posts: [] });
    expect(xml).toContain("<channel>");
    expect(xml).toContain("</channel>");
    expect(xml).not.toContain("<item>");
    expect(xml).toContain("<lastBuildDate>");
  });
});

describe("buildLlmsTxt", () => {
  it("lists every post with its description", () => {
    const txt = buildLlmsTxt({
      posts: [
        post(),
        post({ slug: "second", title: "Second", description: "Other" }),
      ],
      pages: [{ title: "About", path: "/about", description: "Who I am" }],
    });
    expect(txt.startsWith("# Manu Kothari")).toBe(true);
    expect(txt).toContain(
      "- [First](https://manukothari.com/blog/first): First description",
    );
    expect(txt).toContain(
      "- [Second](https://manukothari.com/blog/second): Other",
    );
    expect(txt).toContain(
      "- [About](https://manukothari.com/about): Who I am",
    );
    expect(txt).toContain("https://manukothari.com/rss.xml");
    expect(txt).toContain("https://manukothari.com/sitemap.xml");
  });

  it("lists topic hubs under a Topics section when provided", () => {
    const txt = buildLlmsTxt({
      posts: [post()],
      pages: [],
      topics: [
        { title: "Agentic Workflows", path: "/blog/tags/agentic-workflows", description: "Six parts" },
      ],
    });
    expect(txt).toContain("## Topics");
    expect(txt).toContain(
      "- [Agentic Workflows](https://manukothari.com/blog/tags/agentic-workflows): Six parts",
    );
  });

  it("omits the Topics section when none are given", () => {
    expect(buildLlmsTxt({ posts: [post()], pages: [] })).not.toContain("## Topics");
  });

  it("lists each series with its ordered parts under a Series section", () => {
    const parts = [
      post({ slug: "one", title: "One", description: "First part" }),
      post({ slug: "two", title: "Two", description: "Second part" }),
    ];
    const txt = buildLlmsTxt({
      posts: parts,
      pages: [],
      series: [
        {
          title: "Production RAG",
          path: "/series/production-rag",
          description: "Four parts",
          posts: parts,
        },
      ],
    });
    expect(txt).toContain("## Series");
    expect(txt).toContain(
      "- [Production RAG](https://manukothari.com/series/production-rag): Four parts",
    );
    const lines = txt.split("\n");
    const first = lines.findIndex((l) => l.startsWith("  1. [One]"));
    expect(lines[first]).toBe("  1. [One](https://manukothari.com/blog/one): First part");
    expect(lines[first + 1]).toBe("  2. [Two](https://manukothari.com/blog/two): Second part");
    expect(txt.indexOf("## Series")).toBeLessThan(txt.indexOf("## Writing"));
  });

  it("omits the Series section when none are given", () => {
    expect(buildLlmsTxt({ posts: [post()], pages: [] })).not.toContain("## Series");
  });
});
