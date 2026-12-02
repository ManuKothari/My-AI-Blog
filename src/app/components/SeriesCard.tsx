import Link from "next/link";
import { formatPostDate } from "@/lib/posts";
import { seriesHref, type Series } from "@/lib/series";

type HeadingLevel = 2 | 3;

/** Minutes as "45 min" or "1 h 45 min". */
export function formatTotalMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const rest = minutes % 60;
  return rest === 0 ? `${Math.floor(minutes / 60)} h` : `${Math.floor(minutes / 60)} h ${rest} min`;
}

/**
 * Series summary card. `full` carries the intro and a first-part call to
 * action (series index); `compact` is the quieter featured row on `/blog`.
 */
export default function SeriesCard({
  series,
  variant = "full",
  headingLevel = 2,
}: {
  series: Series;
  variant?: "full" | "compact";
  headingLevel?: HeadingLevel;
}) {
  const Heading = `h${headingLevel}` as const;
  const first = series.posts[0];
  const stats = [
    `${series.posts.length} parts`,
    `${formatTotalMinutes(series.totalReadingTime)} total`,
  ];
  return (
    <article className="flex h-full flex-col rounded-lg border border-border p-6">
      <p className="kicker">{series.kicker}</p>
      <Heading className="mt-2 text-xl font-semibold tracking-tight">
        <Link
          href={seriesHref(series.slug)}
          className="transition-colors hover:text-accent"
        >
          {series.title}
        </Link>
      </Heading>
      <p className="mt-3 text-muted">
        {variant === "full" ? series.intro : series.description}
      </p>
      <p className="mt-4 flex flex-wrap gap-x-2 font-mono text-[0.8125rem] text-subtle">
        <span>{stats.join(" · ")}</span>
        {variant === "full" ? (
          <>
            <span aria-hidden="true">·</span>
            <span>
              Last updated{" "}
              <time dateTime={series.lastUpdated}>
                {formatPostDate(series.lastUpdated)}
              </time>
            </span>
          </>
        ) : null}
      </p>
      <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5">
        {variant === "full" ? (
          <Link
            href={`/blog/${first.slug}`}
            className="text-sm font-medium text-accent underline-offset-4 hover:underline"
          >
            Start with part 1 &rarr;
          </Link>
        ) : null}
        <Link
          href={seriesHref(series.slug)}
          className={
            variant === "full"
              ? "text-sm text-muted underline-offset-4 transition-colors hover:text-accent hover:underline"
              : "text-sm font-medium text-accent underline-offset-4 hover:underline"
          }
        >
          {variant === "full" ? "See the reading path" : "View the series"} &rarr;
        </Link>
      </div>
    </article>
  );
}
