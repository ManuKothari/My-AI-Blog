import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/json-ld";
import JsonLd from "../components/JsonLd";
import PageHeader from "../components/PageHeader";
import PostList from "../components/PostList";

export const metadata: Metadata = buildPageMetadata({
  title: "Writing",
  description:
    "Long-form technical writing on production AI: retrieval-augmented generation, LLM evaluation, agents, fine-tuning, and multimodal systems.",
  path: "/blog",
});

export default async function BlogIndex() {
  const posts = await getAllPosts();
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker={`Writing · ${posts.length} posts`}
        title="Writing"
        description="Notes on shipping production AI."
      >
        <Link
          href="/blog/tags"
          className="text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          Browse by topic &rarr;
        </Link>
      </PageHeader>
      <PostList posts={posts} groupByYear />
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/blog" },
        ])}
      />
    </main>
  );
}
