import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/posts";

export const metadata: Metadata = {
  title: "Tags",
  description: "Browse articles by topic.",
  alternates: { canonical: "/blog/tags" },
};

export default async function TagsPage() {
  const posts = await getAllPosts();
  const tagCounts = new Map<string, number>();

  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      const key = tag.toLowerCase();
      tagCounts.set(key, (tagCounts.get(key) ?? 0) + 1);
    }
  }

  const sorted = [...tagCounts.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-12 border-b pb-8">
        <Link
          href="/blog"
          className="text-sm text-blue-600 dark:text-blue-400"
        >
          &larr; All articles
        </Link>
        <h1 className="text-4xl font-bold mt-4">Tags</h1>
        <p className="text-zinc-500 mt-2">Browse articles by topic.</p>
      </header>
      <div className="flex flex-wrap gap-3">
        {sorted.map(([tag, count]) => (
          <Link
            key={tag}
            href={`/blog/tags/${tag}`}
            className="px-4 py-2 rounded-full border border-zinc-200 dark:border-zinc-700 text-sm hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors"
          >
            #{tag}{" "}
            <span className="text-zinc-400 ml-1">({count})</span>
          </Link>
        ))}
      </div>
    </main>
  );
}
