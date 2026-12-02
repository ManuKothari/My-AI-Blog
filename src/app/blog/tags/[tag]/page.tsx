import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getAllPosts, type PostMeta } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/json-ld";
import {
  getTagSummaries,
  getTopicHub,
  isIndexableTag,
  normalizeTag,
  tagHref,
} from "@/lib/topics";
import JsonLd from "../../../components/JsonLd";
import PageHeader from "../../../components/PageHeader";
import PostList from "../../../components/PostList";

type TagParams = { params: Promise<{ tag: string }> };

export const dynamicParams = false;

/** One static page per distinct lowercase tag, so every legacy URL stays live. */
export async function generateStaticParams() {
  return getTagSummaries(await getAllPosts()).map(({ tag }) => ({ tag }));
}

/** Resolves the route segment (encoded or not) to a tag and its posts. */
async function loadTag(params: TagParams["params"]) {
  const tag = normalizeTag(decodeURIComponent((await params).tag));
  const posts = (await getAllPosts()).filter((p) =>
    p.tags.some((t) => normalizeTag(t) === tag),
  );
  return { tag, posts };
}

export async function generateMetadata({ params }: TagParams): Promise<Metadata> {
  const { tag, posts } = await loadTag(params);
  const hub = getTopicHub(tag);
  const count = posts.length;
  return buildPageMetadata({
    title: hub?.title ?? `#${tag}`,
    description:
      hub?.intro ?? `${count} ${count === 1 ? "article" : "articles"} tagged "${tag}".`,
    path: tagHref(tag),
    robots: isIndexableTag(tag, count) ? undefined : { index: false, follow: true },
  });
}

/** Hub posts in curated order; slugs missing from the tag are skipped. */
function splitHubPosts(posts: PostMeta[], startHere: readonly string[]) {
  const bySlug = new Map(posts.map((p) => [p.slug, p]));
  const start = startHere.flatMap((slug) => bySlug.get(slug) ?? []);
  const featured = new Set(start.map((p) => p.slug));
  return { start, rest: posts.filter((p) => !featured.has(p.slug)) };
}

export default async function TagPage({ params }: TagParams) {
  const { tag, posts } = await loadTag(params);
  if (posts.length === 0) notFound();

  const hub = getTopicHub(tag);
  const { start, rest } = hub
    ? splitHubPosts(posts, hub.startHere)
    : { start: [], rest: posts };
  const count = `${posts.length} ${posts.length === 1 ? "article" : "articles"}`;

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker={hub ? "Topic" : "Tag"}
        title={hub ? hub.title : `#${tag}`}
        description={hub ? hub.intro : count}
      >
        <Link
          href="/blog/tags"
          className="text-sm font-medium text-accent underline-offset-4 hover:underline"
        >
          &larr; All topics
        </Link>
        {hub ? <span className="font-mono text-sm text-subtle">{count}</span> : null}
      </PageHeader>

      {start.length > 0 ? (
        <section aria-labelledby="start-here" className="mb-12">
          <h2 id="start-here" className="kicker mb-4">
            Start here
          </h2>
          <ol className="list-decimal space-y-2 pl-6 marker:font-mono marker:text-subtle">
            {start.map((post) => (
              <li key={post.slug}>
                <Link
                  href={`/blog/${post.slug}`}
                  className="font-medium transition-colors hover:text-accent"
                >
                  {post.title}
                </Link>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {rest.length > 0 ? (
        <section aria-labelledby="posts-heading">
          {start.length > 0 ? (
            <h2 id="posts-heading" className="kicker mb-4">
              More posts
            </h2>
          ) : (
            <h2 id="posts-heading" className="sr-only">
              Posts
            </h2>
          )}
          <PostList posts={rest} headingLevel={3} />
        </section>
      ) : null}

      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/blog" },
          { name: "Topics", path: "/blog/tags" },
          { name: hub?.title ?? `#${tag}`, path: tagHref(tag) },
        ])}
      />
    </main>
  );
}
