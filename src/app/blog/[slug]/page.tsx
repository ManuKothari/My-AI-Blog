import "katex/dist/katex.min.css";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import {
  formatPostDate,
  getAllPosts,
  getAllPostSlugs,
  getPostHeadings,
  getPostMeta,
  type PostMeta,
} from "@/lib/posts";
import { getRelatedPosts, getSeriesNavigation } from "@/lib/post-relations";
import { blogPostingSchema, breadcrumbSchema } from "@/lib/json-ld";
import { buildArticleMetadata } from "@/lib/seo";
import { postTrail } from "@/lib/series";
import AuthorCard from "@/app/components/AuthorCard";
import Breadcrumb from "@/app/components/Breadcrumb";
import JsonLd from "@/app/components/JsonLd";
import PostList from "@/app/components/PostList";
import ReadingProgress from "@/app/components/ReadingProgress";
import SeriesNav from "@/app/components/SeriesNav";
import TableOfContents from "@/app/components/TableOfContents";
import TagList from "@/app/components/TagList";

export const dynamicParams = false;

export async function generateStaticParams() {
  const slugs = await getAllPostSlugs();
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meta = await getPostMeta(slug);
  return meta ? buildArticleMetadata(meta) : {};
}

function PostHeader({ meta }: { meta: PostMeta }) {
  return (
    <header className="mt-6 mb-10 border-b border-border pb-8">
      <p className="kicker">{meta.series ?? meta.tags[0]}</p>
      <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        {meta.title}
      </h1>
      <p className="mt-4 text-lg text-muted">{meta.description}</p>
      <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.8125rem] text-subtle">
        <time dateTime={meta.date}>{formatPostDate(meta.date)}</time>
        {meta.updated ? (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Updated <time dateTime={meta.updated}>{formatPostDate(meta.updated)}</time>
            </span>
          </>
        ) : null}
        <span aria-hidden="true">·</span>
        <span>{meta.readingTime} min read</span>
      </p>
      <TagList tags={meta.tags} className="mt-4" />
    </header>
  );
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const meta = await getPostMeta(slug);
  if (!meta) notFound();

  const headings = await getPostHeadings(slug);
  const allPosts = await getAllPosts();
  const seriesNav = getSeriesNavigation(meta, allPosts);
  const related = getRelatedPosts(meta, allPosts);
  const trail = postTrail(meta);

  const { default: Post } = await import(`@/../content/posts/${slug}.mdx`);

  return (
    <>
      <ReadingProgress />
      <main className="mx-auto max-w-5xl px-6 py-12 xl:grid xl:grid-cols-[minmax(0,1fr)_14rem] xl:gap-16">
        <div className="min-w-0">
          <Breadcrumb items={trail} />
          <PostHeader meta={meta} />
          {seriesNav ? <SeriesNav navigation={seriesNav} variant="banner" /> : null}
          <TableOfContents headings={headings} variant="inline" />
          <article className="prose max-w-[68ch]">
            <Post />
          </article>
          {seriesNav ? <SeriesNav navigation={seriesNav} variant="footer" /> : null}
          <AuthorCard />
          {related.length > 0 ? (
            <section aria-labelledby="related-heading" className="mt-12">
              <h2
                id="related-heading"
                className="mb-4 text-2xl font-semibold tracking-tight"
              >
                Related reading
              </h2>
              <PostList posts={related} variant="compact" showTags={false} headingLevel={3} />
            </section>
          ) : null}
        </div>
        <aside className="hidden xl:block">
          <TableOfContents headings={headings} variant="rail" />
        </aside>
        <JsonLd
          data={[blogPostingSchema(meta), breadcrumbSchema(trail)]}
        />
      </main>
    </>
  );
}
