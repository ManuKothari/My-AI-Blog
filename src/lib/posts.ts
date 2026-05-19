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
};

const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const POSTS_DIR = path.join(process.cwd(), "content/posts");

export async function getAllPostSlugs(): Promise<string[]> {
  const files = await fs.readdir(POSTS_DIR);
  return files
    .filter((f) => f.endsWith(".mdx"))
    .map((f) => f.replace(/\.mdx$/, ""));
}

export async function getAllPosts(): Promise<PostMeta[]> {
  const slugs = await getAllPostSlugs();
  const posts = await Promise.all(
    slugs.map(async (slug) => {
      const raw = await fs.readFile(
        path.join(POSTS_DIR, `${slug}.mdx`),
        "utf8",
      );
      const { data } = matter(raw);
      return { slug, ...(data as Omit<PostMeta, "slug">) };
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
      const { data } = matter(raw);
      return { slug, ...(data as Omit<PostMeta, "slug">) };
    } catch {
      return null;
    }
  },
);

export function estimateReadingTime(wordCount: number): number {
  return Math.max(1, Math.ceil(wordCount / 200));
}
