import Link from "next/link";
import { formatPostDate, type PostMeta } from "@/lib/posts";
import { groupPostsByYear } from "@/lib/post-relations";
import { tagHref } from "@/lib/topics";

type HeadingLevel = 2 | 3 | 4 | 5 | 6;

type PostListProps = {
  posts: PostMeta[];
  /** `compact` omits the description. */
  variant?: "full" | "compact";
  /** Groups rows under mono year labels, which take `headingLevel`. */
  groupByYear?: boolean;
  headingLevel?: HeadingLevel;
  showTags?: boolean;
};

function demote(level: HeadingLevel): HeadingLevel {
  return Math.min(level + 1, 6) as HeadingLevel;
}

function PostRow({
  post,
  variant,
  level,
  showTags,
}: {
  post: PostMeta;
  variant: "full" | "compact";
  level: HeadingLevel;
  showTags: boolean;
}) {
  const Heading = `h${level}` as const;
  return (
    <article className="border-b border-border py-6 first:pt-0 last:border-b-0">
      <p className="font-mono text-[0.8125rem] text-subtle">
        <time dateTime={post.date}>{formatPostDate(post.date)}</time>
        {" · "}
        {post.readingTime} min read
      </p>
      <Heading className="mt-2 text-xl font-semibold tracking-tight">
        <Link
          href={`/blog/${post.slug}`}
          className="transition-colors hover:text-accent"
        >
          {post.title}
        </Link>
      </Heading>
      {variant === "full" ? (
        <p className="mt-2 text-muted">{post.description}</p>
      ) : null}
      {showTags && post.tags.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2">
          {post.tags.map((tag) => (
            <li key={tag}>
              <Link
                href={tagHref(tag)}
                className="rounded border border-border px-2 py-0.5 font-mono text-xs text-muted transition-colors hover:text-accent"
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </article>
  );
}

/** The single editorial post list: hairline rows, no shadows, accent on hover. */
export default function PostList({
  posts,
  variant = "full",
  groupByYear = false,
  headingLevel = 2,
  showTags = true,
}: PostListProps) {
  if (!groupByYear) {
    return (
      <div>
        {posts.map((post) => (
          <PostRow
            key={post.slug}
            post={post}
            variant={variant}
            level={headingLevel}
            showTags={showTags}
          />
        ))}
      </div>
    );
  }

  const YearHeading = `h${headingLevel}` as const;
  return (
    <div className="space-y-10">
      {groupPostsByYear(posts).map(({ year, posts: yearPosts }) => (
        <section key={year}>
          <YearHeading className="mb-4 font-mono text-sm text-muted">
            {year}
          </YearHeading>
          {yearPosts.map((post) => (
            <PostRow
              key={post.slug}
              post={post}
              variant={variant}
              level={demote(headingLevel)}
              showTags={showTags}
            />
          ))}
        </section>
      ))}
    </div>
  );
}
