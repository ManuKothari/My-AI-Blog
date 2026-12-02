import Link from "next/link";
import type { ReactNode } from "react";
import { getAllPosts } from "@/lib/posts";
import { getAllSeries, seriesHref } from "@/lib/series";
import { getTagSummaries, isIndexableTag, tagHref } from "@/lib/topics";
import { profile } from "@/lib/profile";
import { personSchema, webSiteSchema } from "@/lib/json-ld";
import FollowCta from "./components/FollowCta";
import HomeHero from "./components/HomeHero";
import JsonLd from "./components/JsonLd";
import PostList from "./components/PostList";

const LATEST_COUNT = 5;
const PROJECT_COUNT = 3;
/** Series promoted as the home page's "Start here" entry point. */
const FEATURED_SERIES = "agentic-workflows";

const moreLink =
  "text-sm font-medium text-accent underline-offset-4 hover:underline";

/** Numbered mono section label over an H2, shared by every home section. */
function Section({
  number,
  title,
  action,
  children,
}: {
  number: string;
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="py-12">
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-semibold tracking-tight">
          <span className="mr-3 font-mono text-sm text-subtle">{number}</span>
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default async function Home() {
  const posts = await getAllPosts();
  const series = getAllSeries(posts);
  const summaries = getTagSummaries(posts).filter((t) =>
    isIndexableTag(t.tag, t.count),
  );
  const topics = [
    ...summaries.filter((t) => t.hub),
    ...summaries.filter((t) => !t.hub),
  ];
  const projects = profile.projects.slice(0, PROJECT_COUNT);
  const featured = series.find((s) => s.slug === FEATURED_SERIES);
  const companion = series.find((s) => s.slug !== FEATURED_SERIES);

  return (
    <>
      <HomeHero />
      <main className="mx-auto max-w-5xl px-6">
        <Section
          number="01"
          title="Writing"
          action={
            <Link href="/blog" className={moreLink}>
              All writing &rarr;
            </Link>
          }
        >
          {featured ? (
            <section
              aria-labelledby="start-here-heading"
              className="mb-8 rounded-lg border border-border p-5"
            >
              <p id="start-here-heading" className="kicker mb-2">
                Start here
              </p>
              <h3 className="font-semibold tracking-tight">
                <Link
                  href={seriesHref(featured.slug)}
                  className="transition-colors hover:text-accent"
                >
                  {featured.name}
                </Link>
              </h3>
              <p className="mt-2 text-sm text-muted">{featured.description}</p>
              <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2">
                <Link
                  href={`/blog/${featured.posts[0].slug}`}
                  className={moreLink}
                >
                  Start with part 1 &rarr;
                </Link>
                <Link href={tagHref(featured.topicTag)} className={moreLink}>
                  Explore the topic &rarr;
                </Link>
              </div>
              {companion ? (
                <p className="mt-3 text-sm text-subtle">
                  Also:{" "}
                  <Link
                    href={seriesHref(companion.slug)}
                    className="underline-offset-4 transition-colors hover:text-accent hover:underline"
                  >
                    {companion.name} series
                  </Link>
                </p>
              ) : null}
            </section>
          ) : null}
          <PostList posts={posts.slice(0, LATEST_COUNT)} variant="compact" showTags={false} headingLevel={3} />
        </Section>

        {series.length > 0 ? (
          <Section
            number="02"
            title="Series"
            action={
              <Link href="/series" className={moreLink}>
                All series &rarr;
              </Link>
            }
          >
            <div className="space-y-8">
              {series.map((s) => (
                <div key={s.name}>
                  <h3 className="font-medium">
                    <Link
                      href={seriesHref(s.slug)}
                      className="transition-colors hover:text-accent"
                    >
                      {s.name}
                    </Link>
                  </h3>
                  <ol className="mt-3 list-inside list-decimal space-y-1.5 text-muted marker:font-mono marker:text-subtle">
                    {s.posts.map((part) => (
                      <li key={part.slug}>
                        <Link
                          href={`/blog/${part.slug}`}
                          className="transition-colors hover:text-accent"
                        >
                          {part.title}
                        </Link>
                      </li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          </Section>
        ) : null}

        <Section
          number="03"
          title="Topics"
          action={
            <Link href="/blog/tags" className={moreLink}>
              All topics &rarr;
            </Link>
          }
        >
          <ul className="flex flex-wrap gap-2">
            {topics.map(({ tag, count }) => (
              <li key={tag}>
                <Link
                  href={tagHref(tag)}
                  className="rounded border border-border px-2.5 py-1 font-mono text-xs text-muted transition-colors hover:text-accent"
                >
                  #{tag} <span className="text-subtle">{count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          number="04"
          title="Projects"
          action={
            <Link href="/projects" className={moreLink}>
              All projects &rarr;
            </Link>
          }
        >
          <ul className="grid gap-4 sm:grid-cols-3">
            {projects.map((project) => (
              <li
                key={project.slug}
                className="rounded-lg border border-border p-5"
              >
                <h3 className="font-semibold tracking-tight">
                  {project.external ? (
                    <a
                      href={project.href}
                      className="transition-colors hover:text-accent"
                    >
                      {project.name}
                    </a>
                  ) : (
                    <Link
                      href={project.href}
                      className="transition-colors hover:text-accent"
                    >
                      {project.name}
                    </Link>
                  )}
                </h3>
                <p className="mt-2 text-sm text-muted">{project.summary}</p>
              </li>
            ))}
          </ul>
        </Section>

        <FollowCta />
      </main>
      <JsonLd data={[webSiteSchema(), personSchema()]} />
    </>
  );
}
