import type { Metadata } from "next";
import Link from "next/link";
import { getAllPosts } from "@/lib/posts";
import { buildPageMetadata } from "@/lib/seo";
import { breadcrumbSchema } from "@/lib/json-ld";
import { getTagSummaries, tagHref } from "@/lib/topics";
import JsonLd from "../../components/JsonLd";
import PageHeader from "../../components/PageHeader";

export const metadata: Metadata = buildPageMetadata({
  title: "Topics",
  description:
    "Browse writing by topic: curated hubs for RAG, agentic workflows, agents, evaluation, and Gemini, plus every tag.",
  path: "/blog/tags",
});

export default async function TagsPage() {
  const summaries = getTagSummaries(await getAllPosts());
  const hubs = summaries.filter((s) => s.hub);

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="Writing"
        title="Topics"
        description="Curated hubs for the main threads of this site, followed by every tag."
      />

      <section aria-labelledby="hubs-heading" className="mb-14">
        <h2 id="hubs-heading" className="kicker mb-6">
          Topic hubs
        </h2>
        <ul className="grid gap-6 sm:grid-cols-2">
          {hubs.map(({ tag, count, hub }) => (
            <li key={tag} className="rounded-lg border border-border p-5">
              <h3 className="text-lg font-semibold tracking-tight">
                <Link href={tagHref(tag)} className="transition-colors hover:text-accent">
                  {hub!.title}
                </Link>
              </h3>
              <p className="mt-2 line-clamp-3 text-sm text-muted">{hub!.intro}</p>
              <p className="mt-3 font-mono text-xs text-subtle">
                {count} {count === 1 ? "post" : "posts"}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="all-tags-heading">
        <h2 id="all-tags-heading" className="kicker mb-6">
          All tags
        </h2>
        <ul className="flex flex-wrap gap-3">
          {summaries.map(({ tag, count }) => (
            <li key={tag}>
              <Link
                href={tagHref(tag)}
                className="inline-block rounded border border-border px-3 py-1.5 font-mono text-sm text-muted transition-colors hover:text-accent"
              >
                #{tag} <span className="ml-1 text-subtle">({count})</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Writing", path: "/blog" },
          { name: "Topics", path: "/blog/tags" },
        ])}
      />
    </main>
  );
}
