import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/json-ld";
import { getAllSeries } from "@/lib/series";
import { TOPIC_HUBS, tagHref } from "@/lib/topics";
import JsonLd from "../components/JsonLd";
import PageHeader from "../components/PageHeader";
import PostList from "../components/PostList";
import SeriesCard from "../components/SeriesCard";

export const metadata: Metadata = buildPageMetadata({
  title: "Writing",
  description:
    "Long-form technical writing on production AI: retrieval-augmented generation, LLM evaluation, agents, fine-tuning, and multimodal systems.",
  path: "/blog",
});

export default async function BlogIndex() {
  const posts = await getAllPosts();
  const series = getAllSeries(posts);
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker={`Writing · ${posts.length} posts`}
        title="Writing"
        description="Notes on shipping production AI."
      />

      {series.length > 0 ? (
        <section aria-labelledby="series-heading" className="mb-12">
          <div className="mb-4 flex items-baseline justify-between gap-4">
            <h2 id="series-heading" className="kicker">
              Series
            </h2>
            <Link
              href="/series"
              className="text-sm font-medium text-accent underline-offset-4 hover:underline"
            >
              All series &rarr;
            </Link>
          </div>
          <ul className="grid gap-6 md:grid-cols-2">
            {series.map((s) => (
              <li key={s.slug}>
                <SeriesCard series={s} variant="compact" headingLevel={3} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="topics-heading" className="mb-12">
        <div className="mb-4 flex items-baseline justify-between gap-4">
          <h2 id="topics-heading" className="kicker">
            Browse by topic
          </h2>
          <Link
            href="/blog/tags"
            className="text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            All topics &rarr;
          </Link>
        </div>
        <ul className="flex flex-wrap gap-2">
          {TOPIC_HUBS.map((hub) => (
            <li key={hub.tag}>
              <Link
                href={tagHref(hub.tag)}
                className="rounded border border-border px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:text-accent"
              >
                {hub.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="latest-heading">
        <h2 id="latest-heading" className="kicker mb-4">
          Latest
        </h2>
        <PostList posts={posts} groupByYear headingLevel={3} />
      </section>

      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/blog" },
        ])}
      />
    </main>
  );
}
