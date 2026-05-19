import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { notFound } from "next/navigation";

export const dynamicParams = false;

export async function generateStaticParams() {
  const posts = await getAllPosts();
  const tags = new Set<string>();
  for (const post of posts) {
    for (const tag of post.tags ?? []) {
      tags.add(tag.toLowerCase());
    }
  }
  return [...tags].map((tag) => ({ tag }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ tag: string }>;
}): Promise<Metadata> {
  const { tag } = await params;
  const decoded = decodeURIComponent(tag);
  return {
    title: `#${decoded}`,
    description: `Articles tagged with "${decoded}".`,
    alternates: { canonical: `/blog/tags/${decoded}` },
  };
}

export default async function TagPage({
  params,
}: {
  params: Promise<{ tag: string }>;
}) {
  const { tag } = await params;
  const decoded = decodeURIComponent(tag).toLowerCase();
  const allPosts = await getAllPosts();
  const posts = allPosts.filter((p) =>
    p.tags?.some((t) => t.toLowerCase() === decoded),
  );

  if (posts.length === 0) notFound();

  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-12 border-b pb-8">
        <Link
          href="/blog/tags"
          className="text-sm text-blue-600 dark:text-blue-400"
        >
          &larr; All tags
        </Link>
        <h1 className="text-4xl font-bold mt-4">#{decoded}</h1>
        <p className="text-zinc-500 mt-2">
          {posts.length} {posts.length === 1 ? "article" : "articles"}
        </p>
      </header>
      <ul className="space-y-6">
        {posts.map((post) => (
          <li
            key={post.slug}
            className="border p-6 rounded-xl shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-3 text-sm text-zinc-500">
              <time dateTime={post.date}>
                {new Date(post.date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <span>&middot; {post.readingTime} min read</span>
            </div>
            <h2 className="text-2xl font-bold mt-2 mb-2">
              <Link
                href={`/blog/${post.slug}`}
                className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
              >
                {post.title}
              </Link>
            </h2>
            <p className="text-zinc-700 dark:text-zinc-300">
              {post.description}
            </p>
          </li>
        ))}
      </ul>
    </main>
  );
}
