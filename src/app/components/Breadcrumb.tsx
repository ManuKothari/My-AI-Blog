import Link from "next/link";
import { truncateMeta } from "@/lib/seo";
import type { TrailItem } from "@/lib/series";

/**
 * Visible breadcrumb. The last item is the current page: plain text with
 * `aria-current`, shortened so long titles do not wrap the trail.
 */
export default function Breadcrumb({ items }: { items: TrailItem[] }) {
  const last = items.length - 1;
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-x-2 font-mono text-xs text-subtle">
        {items.map((item, index) => (
          <li key={item.path} className="flex items-center gap-x-2">
            {index === last ? (
              <span aria-current="page" className="text-muted">
                {truncateMeta(item.name, 40)}
              </span>
            ) : (
              <>
                <Link href={item.path} className="transition-colors hover:text-accent">
                  {item.name}
                </Link>
                <span aria-hidden="true">/</span>
              </>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
