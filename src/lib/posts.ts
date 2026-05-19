import { promises as fs } from "node:fs";
import path from "node:path";
import { cache } from "react";
import matter from "gray-matter";

export type PostMeta = {
  slug: string;
  title: string;
  description: string;
  date: string;
  tags: string[];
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

function countWords(content: string): number {
  const stripped = content
    .replace(/---[\s\S]*?---/, "")
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`[^`]*`/g, "")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\[([^\]]*)\]\(.*?\)/g, "$1")
    .replace(/<[^>]+>/g, "")
    .replace(/[#*_~>|=-]/g, "");
  return stripped.split(/\s+/).filter((w) => w.length > 0).length;
}

export async function getAllPosts(): Promise<PostMeta[]> {
  const slugs = await getAllPostSlugs();
  const posts = await Promise.all(
    slugs.map(async (slug) => {
      const raw = await fs.readFile(
        path.join(POSTS_DIR, `${slug}.mdx`),
        "utf8",
      );
      const { data, content } = matter(raw);
      const wordCount = countWords(content);
      return {
        slug,
        ...(data as Omit<PostMeta, "slug" | "readingTime" | "wordCount">),
        wordCount,
        readingTime: estimateReadingTime(wordCount),
      };
    }),
  );
  return posts.sort(
    (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
  );
}

export const getPostMeta = cache(
  async (slug: string): Promise<PostMeta | null> => {
    if (!SLUG_RE.test(slug)) return null;
    try {
      const raw = await fs.readFile(
        path.join(POSTS_DIR, `${slug}.mdx`),
        "utf8",
      );
      const { data, content } = matter(raw);
      const wordCount = countWords(content);
      return {
        slug,
        ...(data as Omit<PostMeta, "slug" | "readingTime" | "wordCount">),
        wordCount,
        readingTime: estimateReadingTime(wordCount),
      };
    } catch {
      return null;
    }
  },
);

export type Heading = {
  id: string;
  text: string;
  level: number;
};

export async function getPostHeadings(slug: string): Promise<Heading[]> {
  if (!SLUG_RE.test(slug)) return [];
  try {
    const raw = await fs.readFile(
      path.join(POSTS_DIR, `${slug}.mdx`),
      "utf8",
    );
    const { content } = matter(raw);
    const headings: Heading[] = [];
    for (const match of content.matchAll(/^(#{2,3})\s+(.+)$/gm)) {
      const text = match[2].replace(/[`*_~]/g, "").trim();
      const id = text
        .toLowerCase()
        .replace(/[^\w\s-]/g, "")
        .replace(/\s+/g, "-");
      headings.push({ id, text, level: match[1].length });
    }
    return headings;
  } catch {
    return [];
  }
}

export function estimateReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 200));
}
