import "katex/dist/katex.min.css";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { Metadata } from "next";
import { getAllPostSlugs, getPostMeta, getPostHeadings } from "@/lib/posts";
import TableOfContents from "@/app/components/TableOfContents";
import ReadingProgress from "@/app/components/ReadingProgress";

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
  if (!meta) return {};
  return {
    title: meta.title,
    description: meta.description,
    openGraph: {
      title: meta.title,
      description: meta.description,
      type: "article",
      publishedTime: meta.date,
      url: `/blog/${slug}`,
    },
    twitter: {
      card: "summary_large_image",
      title: meta.title,
      description: meta.description,
    },
    alternates: { canonical: `/blog/${slug}` },
  };
}

export default async function PostPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) notFound();
  const meta = await getPostMeta(slug);
  if (!meta) notFound();

  const headings = await getPostHeadings(slug);

  const { default: Post } = await import(
    `@/../content/posts/${slug}.mdx`
  );

  return (
    <>
      <ReadingProgress />
      <div className="max-w-7xl mx-auto px-6 py-12 flex gap-12">
        <main className="max-w-5xl flex-1 min-w-0">
          <Link
            href="/blog"
            className="text-sm text-blue-600 dark:text-blue-400"
          >
            &larr; All articles
          </Link>
          <header className="mt-6 mb-10 border-b pb-8">
            <h1 className="text-4xl font-bold leading-tight">{meta.title}</h1>
            <div className="flex items-center gap-3 mt-4 text-sm text-zinc-500">
              <time dateTime={meta.date}>
                {new Date(meta.date).toLocaleDateString("en-US", {
                  year: "numeric",
                  month: "long",
                  day: "numeric",
                })}
              </time>
              <span>&middot;</span>
              <span>{meta.readingTime} min read</span>
              {meta.tags?.length ? (
                <>
                  <span>&middot;</span>
                  <div className="flex gap-1.5">
                    {meta.tags.map((t) => (
                      <Link
                        key={t}
                        href={`/blog/tags/${t.toLowerCase()}`}
                        className="text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        #{t}
                      </Link>
                    ))}
                  </div>
                </>
              ) : null}
            </div>
          </header>
          <article className="prose prose-zinc dark:prose-invert max-w-none">
            <Post />
          </article>
        </main>
        <aside className="w-56 shrink-0">
          <TableOfContents headings={headings} />
        </aside>
      </div>
    </>
  );
}
