import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { formatPostDate, getAllPosts } from "@/lib/posts";
import { buildCollectionMetadata } from "@/lib/seo";
import { breadcrumbSchema, collectionPageSchema } from "@/lib/json-ld";
import {
  SERIES_DEFINITIONS,
  getAllSeries,
  getSeries,
  seriesHref,
  seriesPageTitle,
} from "@/lib/series";
import { getTopicHub, tagHref } from "@/lib/topics";
import Breadcrumb from "../../components/Breadcrumb";
import JsonLd from "../../components/JsonLd";
import PageHeader from "../../components/PageHeader";
import { formatTotalMinutes } from "../../components/SeriesCard";

type SeriesParams = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return SERIES_DEFINITIONS.map(({ slug }) => ({ slug }));
}

async function loadSeries(params: SeriesParams["params"]) {
  const { slug } = await params;
  const posts = await getAllPosts();
  return { series: getSeries(slug, posts), all: getAllSeries(posts) };
}

export async function generateMetadata({ params }: SeriesParams): Promise<Metadata> {
  const { series } = await loadSeries(params);
  if (!series) return {};
  return buildCollectionMetadata({
    title: seriesPageTitle(series),
    description: series.description,
    path: seriesHref(series.slug),
  });
}

const sectionHeading = "kicker mb-3";

export default async function SeriesPage({ params }: SeriesParams) {
  const { series, all } = await loadSeries(params);
  if (!series) notFound();

  const hub = getTopicHub(series.topicTag);
  const others = all.filter((s) => s.slug !== series.slug);
  const first = series.posts[0];
  const path = seriesHref(series.slug);
  const trail = [
    { name: "Home", path: "/" },
    { name: "Series", path: "/series" },
    { name: series.name, path },
  ];

  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <Breadcrumb items={trail} />
      <div className="mt-6">
        <PageHeader
          kicker={`${series.kicker} · ${series.posts.length} parts`}
          title={series.title}
          description={series.intro}
        >
          <Link
            href={`/blog/${first.slug}`}
            data-cta="start"
            className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-accent-contrast transition-opacity hover:opacity-90"
          >
            Start with part 1 &rarr;
          </Link>
          <span className="self-center font-mono text-sm text-subtle">
            {formatTotalMinutes(series.totalReadingTime)} total
            {" · "}Last updated{" "}
            <time dateTime={series.lastUpdated}>{formatPostDate(series.lastUpdated)}</time>
          </span>
        </PageHeader>
      </div>

      <div className="grid gap-10 md:grid-cols-2">
        <section aria-labelledby="audience-heading">
          <h2 id="audience-heading" className={sectionHeading}>
            Who it&rsquo;s for
          </h2>
          <p className="text-muted">{series.audience}</p>
          <h2 id="prerequisites-heading" className={`${sectionHeading} mt-8`}>
            Prerequisites
          </h2>
          <p className="text-muted">{series.prerequisites}</p>
        </section>
        <section aria-labelledby="outcomes-heading">
          <h2 id="outcomes-heading" className={sectionHeading}>
            What you&rsquo;ll be able to do
          </h2>
          <ul className="list-disc space-y-2 pl-5 text-muted marker:text-subtle">
            {series.outcomes.map((outcome) => (
              <li key={outcome}>{outcome}</li>
            ))}
          </ul>
        </section>
      </div>

      <section aria-labelledby="path-heading" className="mt-14">
        <h2 id="path-heading" className="mb-6 text-2xl font-semibold tracking-tight">
          Reading path
        </h2>
        <ol
          aria-label="Reading path"
          className="divide-y divide-border border-y border-border"
        >
          {series.posts.map((post, index) => (
            <li key={post.slug} className="grid gap-x-6 py-6 sm:grid-cols-[3.5rem_minmax(0,1fr)]">
              <span className="font-mono text-sm text-subtle">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div>
                <p className="font-mono text-[0.8125rem] text-subtle">
                  <time dateTime={post.date}>{formatPostDate(post.date)}</time>
                  {" · "}
                  {post.readingTime} min read
                </p>
                <h3 className="mt-1 text-lg font-semibold tracking-tight">
                  <Link
                    href={`/blog/${post.slug}`}
                    className="transition-colors hover:text-accent"
                  >
                    {post.title}
                  </Link>
                </h3>
                <p className="mt-2 text-muted">{post.description}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="more-heading" className="mt-14">
        <h2 id="more-heading" className={sectionHeading}>
          Keep exploring
        </h2>
        <ul className="space-y-2 text-sm">
          {hub ? (
            <li>
              <Link
                href={tagHref(hub.tag)}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                All writing on {hub.title}
              </Link>
            </li>
          ) : null}
          {others.map((other) => (
            <li key={other.slug}>
              <Link
                href={seriesHref(other.slug)}
                className="font-medium text-accent underline-offset-4 hover:underline"
              >
                Companion series: {other.title}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <JsonLd
        data={[
          collectionPageSchema({
            name: series.title,
            description: series.description,
            path,
            items: series.posts.map((p) => ({ name: p.title, path: `/blog/${p.slug}` })),
          }),
          breadcrumbSchema(trail),
        ]}
      />
    </main>
  );
}
