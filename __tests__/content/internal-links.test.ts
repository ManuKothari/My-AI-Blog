// @vitest-environment node
import { promises as fs } from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { describe, expect, it } from "vitest";
import { extractHeadings, getAllPosts } from "@/lib/posts";
import { getAllSeries } from "@/lib/series";
import { getTagSummaries, normalizeTag } from "@/lib/topics";

const POSTS_DIR = path.join(process.cwd(), "content/posts");
const STATIC_ROUTES = new Set(["/", "/blog", "/series", "/about", "/now", "/projects", "/demos"]);
const GENERIC_ANCHORS = new Set([
  "here",
  "click here",
  "this post",
  "this article",
  "this page",
  "link",
  "this link",
  "read more",
  "more",
]);

type Found = { file: string; href: string; text: string | null };

/** Pre-rewrite titles (text before the colon); anchors quoting them are stale. */
const RETIRED_TITLE_STEMS = new Set([
  "beyond naive rag",
  "the agentic ai stack",
  "building agentic rag with google's agent development kit",
  "anatomy of an agentic workflow",
  "evaluating agent trajectories: beyond the final answer",
  "evaluating rag pipelines",
  "fine-tuning gemma 3 for domain-specific tasks on vertex ai",
  "guardrails and safe autonomy for agents",
  "building a multimodal rag pipeline for semantic image search using gemini 2.5",
  "orchestrating multi-agent workflows",
]);

/** Removes fenced code blocks so example snippets never count as links. */
function stripFences(source: string): string {
  return source.replace(/^(\s*)(`{3,}|~{3,})[\s\S]*?^\1\2[^\n]*$/gm, "");
}

/** Internal links with their anchor text: markdown `[text](/x)` and JSX `<a href="/x">text</a>`. */
function findInternalLinks(file: string, body: string): Found[] {
  const text = stripFences(body);
  const found: Found[] = [];
  for (const m of text.matchAll(/(?<!!)\[([^\]]*)\]\((\/[^)\s]*)\)/g)) {
    found.push({ file, href: m[2], text: m[1] });
  }
  for (const m of text.matchAll(/<a\b[^>]*\bhref="(\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/g)) {
    found.push({ file, href: m[1], text: m[2].replace(/<[^>]+>/g, "") });
  }
  for (const m of text.matchAll(/\bhref="(\/[^"]*)"/g)) {
    if (!found.some((f) => f.href === m[1])) found.push({ file, href: m[1], text: null });
  }
  return found;
}

async function loadLinks(): Promise<Found[]> {
  const files = (await fs.readdir(POSTS_DIR)).filter((f) => f.endsWith(".mdx"));
  const all: Found[] = [];
  for (const file of files) {
    const raw = await fs.readFile(path.join(POSTS_DIR, file), "utf8");
    all.push(...findInternalLinks(file, matter(raw).content));
  }
  return all;
}

describe("post internal links", () => {
  it("never quotes a retired post title as anchor text", async () => {
    const stale = (await loadLinks())
      .filter((l) => l.text !== null && RETIRED_TITLE_STEMS.has(l.text.trim().toLowerCase()))
      .map((l) => `${l.file}: [${l.text}](${l.href})`);
    expect(stale).toEqual([]);
  });

  it("every internal link resolves to a known route", async () => {
    const posts = await getAllPosts();
    const slugs = new Set(posts.map((p) => p.slug));
    const tags = new Set(getTagSummaries(posts).map((t) => t.tag));
    const seriesSlugs = new Set(getAllSeries(posts).map((s) => s.slug));
    const headingsBySlug = new Map<string, Set<string>>();
    for (const slug of slugs) {
      const raw = await fs.readFile(path.join(POSTS_DIR, `${slug}.mdx`), "utf8");
      headingsBySlug.set(slug, new Set(extractHeadings(matter(raw).content).map((h) => h.id)));
    }

    const broken: string[] = [];
    for (const { file, href } of await loadLinks()) {
      const [pathname, fragment] = href.split("#");
      const clean = pathname.replace(/\/$/, "") || "/";
      let ok = false;
      let slug: string | undefined;
      if (STATIC_ROUTES.has(clean) || clean.startsWith("/demos/")) ok = true;
      else if ((slug = clean.match(/^\/blog\/([^/]+)$/)?.[1]) && slug !== "tags") {
        ok = slugs.has(slug);
        if (ok && fragment) ok = headingsBySlug.get(slug)!.has(fragment);
      } else if (clean.match(/^\/blog\/tags\/[^/]+$/)) {
        ok = tags.has(normalizeTag(decodeURIComponent(clean.split("/").pop()!)));
      } else if (clean.match(/^\/series\/[^/]+$/)) {
        ok = seriesSlugs.has(clean.split("/").pop()!);
      }
      if (!ok) broken.push(`${file}: ${href}`);
    }
    expect(broken).toEqual([]);
  });

  it("uses descriptive anchor text", async () => {
    const generic = (await loadLinks())
      .filter((l) => l.text !== null && GENERIC_ANCHORS.has(l.text.trim().toLowerCase()))
      .map((l) => `${l.file}: [${l.text}](${l.href})`);
    expect(generic).toEqual([]);
  });

  it("does not leave empty anchor text", async () => {
    const empty = (await loadLinks())
      .filter((l) => l.text !== null && l.text.trim() === "")
      .map((l) => `${l.file}: ${l.href}`);
    expect(empty).toEqual([]);
  });
});

describe("link scanner", () => {
  it("ignores links inside fenced code and image syntax", () => {
    const body = ["```md", "[x](/nope)", "```", "![alt](/img.png)", "[ok](/about)"].join("\n");
    expect(findInternalLinks("f", body)).toEqual([{ file: "f", href: "/about", text: "ok" }]);
  });

  it("reads JSX anchors with their text", () => {
    const body = 'See <a href="/series">all series</a>.';
    expect(findInternalLinks("f", body)).toEqual([
      { file: "f", href: "/series", text: "all series" },
    ]);
  });
});
