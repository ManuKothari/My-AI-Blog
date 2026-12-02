import { formatPostDate, type PostMeta } from "@/lib/posts";
import TagList from "./TagList";

/** Post title block. "Updated" appears only when the revision date differs from publication. */
export default function PostHeader({ meta }: { meta: PostMeta }) {
  const revised = meta.updated !== undefined && meta.updated !== meta.date;
  return (
    <header className="mt-6 mb-10 border-b border-border pb-8">
      <p className="kicker">{meta.series ?? meta.tags[0]}</p>
      <h1 className="mt-3 text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
        {meta.title}
      </h1>
      <p className="mt-4 text-lg text-muted">{meta.description}</p>
      <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[0.8125rem] text-subtle">
        <time dateTime={meta.date}>{formatPostDate(meta.date)}</time>
        {revised ? (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Updated <time dateTime={meta.updated}>{formatPostDate(meta.updated!)}</time>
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
