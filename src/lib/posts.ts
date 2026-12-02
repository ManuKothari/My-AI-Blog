import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  updated?: string;
  tags: string[];
  series?: string;
  seriesOrder?: number;
  readingTime: number;
  wordCount: number;
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const POSTS_DIR = path.join(process.cwd(), "content/posts");

export async function getAllPostSlugs(): Promise<string[]> {
  const files = await fs.readdir(POSTS_DIR);
  return files
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

/** Counts prose words in a body that has already had its frontmatter removed. */
function countWords(content: string): number {
  const stripped = content
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]*)\]\(.*?\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[#*_~>|=-]/g, "");
  return stripped.split(/\s+/).filter((w) => w.length > 0).length;
}

/** Reads one post's raw MDX source; rejects with the fs error (ENOENT when absent). */
async function readPostSource(slug: string): Promise<string> {
  return fs.readFile(path.join(POSTS_DIR, `${slug}.mdx`), "utf8");
}

function invalid(slug: string, field: string, expected: string): Error {
  return new Error(`Post "${slug}": frontmatter field "${field}" ${expected}`);
}

function requireText(slug: string, field: string, value: unknown): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw invalid(slug, field, "must be a non-empty string");
  }
  return value;
}

function requireTags(slug: string, value: unknown): string[] {
  if (
    !Array.isArray(value) ||
    !value.every((t) => typeof t === "string" && t.trim() !== "")
  ) {
    throw invalid(slug, "tags", "must be an array of non-empty strings");
  }
  return value;
}

/**
 * Normalizes a frontmatter date to `YYYY-MM-DD`. gray-matter turns an unquoted
 * YAML date into a `Date`; its UTC calendar day is the authored day.
 */
function requireIsoDate(slug: string, field: string, value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10);
  }
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00Z`);
    if (
      !Number.isNaN(parsed.getTime()) &&
      parsed.toISOString().slice(0, 10) === value
    ) {
      return value;
    }
  }
  throw invalid(slug, field, "must be a real calendar date (YYYY-MM-DD)");
}

/**
 * Parses and validates one post. The filename slug always wins over any
 * frontmatter `slug`, and invalid frontmatter throws so broken content fails
 * the build instead of shipping.
 */
export function parsePost(slug: string, raw: string): PostMeta {
  const { data, content } = matter(raw);
  const wordCount = countWords(content);
  const meta: PostMeta = {
    slug,
    title: requireText(slug, "title", data.title),
    description: requireText(slug, "description", data.description),
    date: requireIsoDate(slug, "date", data.date),
    tags: requireTags(slug, data.tags),
    wordCount,
    readingTime: estimateReadingTime(wordCount),
  };
  if (data.updated !== undefined) {
    meta.updated = requireIsoDate(slug, "updated", data.updated);
  }
  if (data.series !== undefined) {
    meta.series = requireText(slug, "series", data.series);
  }
  if (data.seriesOrder !== undefined) {
    const order = data.seriesOrder;
    if (typeof order !== "number" || !Number.isInteger(order) || order < 1) {
      throw invalid(slug, "seriesOrder", "must be a positive integer");
    }
    meta.seriesOrder = order;
  }
  return meta;
}

/** Formats an ISO calendar date as "May 20, 2026" in UTC so builds agree everywhere. */
export function formatPostDate(isoDate: string): string {
  return new Date(isoDate).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  });
}

export const getAllPosts = cache(async (): Promise<PostMeta[]> => {
  const slugs = await getAllPostSlugs();
  const posts = await Promise.all(
    slugs.map(async (slug) => parsePost(slug, await readPostSource(slug))),
  );
  return posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
});

/**
 * Uncached loader behind `getPostMeta`. Returns null for an invalid slug or a
 * missing file; every other failure, including bad frontmatter, propagates.
 */
export async function loadPostMeta(
  slug: string,
  readSource: (slug: string) => Promise<string> = readPostSource,
): Promise<PostMeta | null> {
  if (!SLUG_RE.test(slug)) return null;
  let raw: string;
  try {
    raw = await readSource(slug);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
  return parsePost(slug, raw);
}

export const getPostMeta = cache((slug: string) => loadPostMeta(slug));

export type Heading = {
  id: string;
  text: string;
  level: number;
};

/**
 * Lists the level-2 and level-3 headings of a markdown document.
 *
 * IDs must stay identical to the ones `rehype-slug` writes into the rendered
 * page, so one `GithubSlugger` runs in document order (duplicates get the same
 * `-1`, `-2` suffixes). Fenced code is skipped.
 */
export function extractHeadings(markdown: string): Heading[] {
  const slugger = new GithubSlugger();
  const headings: Heading[] = [];
  let fence: string | null = null;
  for (const line of markdown.split("\n")) {
    const fenceMatch = line.match(/^\s*(`{3,}|~{3,})/);
    if (fenceMatch) {
      const marker = fenceMatch[1][0];
      if (fence === null) fence = marker;
      else if (fence === marker) fence = null;
      continue;
    }
    if (fence !== null) continue;
    const match = line.match(/^(#{2,3})\s+(.+?)\s*$/);
    if (!match) continue;
    const text = match[2]
      .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
      .replace(/[`*_~]/g, "")
      .trim();
    headings.push({ id: slugger.slug(text), text, level: match[1].length });
  }
  return headings;
}

export async function getPostHeadings(slug: string): Promise<Heading[]> {
  if (!SLUG_RE.test(slug)) return [];
  try {
    const raw = await readPostSource(slug);
    return extractHeadings(matter(raw).content);
  } catch {
    return [];
  }
}

export function estimateReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 200));
}
