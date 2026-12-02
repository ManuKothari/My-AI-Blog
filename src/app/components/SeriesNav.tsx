import Link from "next/link";
import type { SeriesNavigation } from "@/lib/post-relations";
import { getSeriesByName, seriesHref } from "@/lib/series";

const partLink = "block rounded-lg border border-border p-4 transition-colors hover:text-accent";

/**
 * Series navigation. `banner` sits under the post header with a collapsible
 * list of every part; `footer` links the previous and next part after the body.
 */
export default function SeriesNav({
  navigation,
  variant,
}: {
  navigation: SeriesNavigation;
  variant: "banner" | "footer";
}) {
  const { name, parts, index, prev, next } = navigation;
  const definition = getSeriesByName(name);

  if (variant === "banner") {
    return (
      <details className="mb-8 rounded-lg border border-border p-4">
        <summary className="cursor-pointer font-mono text-sm text-muted">
          Part {index + 1} of {parts.length} · {name}
        </summary>
        {definition ? (
          <p className="mt-3 text-sm">
            <Link
              href={seriesHref(definition.slug)}
              className="font-medium text-accent underline-offset-4 hover:underline"
            >
              All parts of {name}
            </Link>
          </p>
        ) : null}
        <ol className="mt-3 list-inside list-decimal space-y-1.5 text-sm marker:font-mono marker:text-subtle">
          {parts.map((part) => (
            <li key={part.slug}>
              {part.slug === parts[index].slug ? (
                <span aria-current="page" className="font-medium text-accent">
                  {part.title}
                </span>
              ) : (
                <Link
                  href={`/blog/${part.slug}`}
                  className="text-muted transition-colors hover:text-accent"
                >
                  {part.title}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </details>
    );
  }

  if (!prev && !next) return null;
  return (
    <nav
      aria-label={`${name} navigation`}
      className="mt-12 grid gap-4 sm:grid-cols-2"
    >
      {prev ? (
        <Link href={`/blog/${prev.slug}`} rel="prev" className={partLink}>
          <span className="font-mono text-xs text-subtle">&larr; Previous part</span>
          <span className="mt-1 block font-medium">{prev.title}</span>
        </Link>
      ) : (
        <span />
      )}
      {next ? (
        <Link
          href={`/blog/${next.slug}`}
          rel="next"
          className={`${partLink} sm:text-right`}
        >
          <span className="font-mono text-xs text-subtle">Next part &rarr;</span>
          <span className="mt-1 block font-medium">{next.title}</span>
        </Link>
      ) : null}
    </nav>
  );
}
