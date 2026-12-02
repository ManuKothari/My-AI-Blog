import Link from "next/link";
import { tagHref } from "@/lib/topics";

/** Row of `#tag` chips linking to each tag page; renders nothing for an empty list. */
export default function TagList({
  tags,
  className = "",
}: {
  tags: string[];
  /** Spacing utilities for the surrounding context, e.g. `mt-3`. */
  className?: string;
}) {
  if (tags.length === 0) return null;
  return (
    <ul className={`${className} flex flex-wrap gap-2`.trim()}>
      {tags.map((tag) => (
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
  );
}
