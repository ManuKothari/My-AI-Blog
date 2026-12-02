"use client";

import { useEffect, useState } from "react";

type TocItem = {
  id: string;
  text: string;
  level: number;
};

type Variant = "rail" | "inline";

/**
 * Table of contents with scroll-spy. The `rail` variant is the sticky desktop
 * sidebar and shows only at `xl`; the `inline` variant is a collapsible block
 * above the article and hides at `xl`, where the rail takes over.
 */
export default function TableOfContents({
  headings,
  variant = "rail",
}: {
  headings: TocItem[];
  variant?: Variant;
}) {
  const [activeId, setActiveId] = useState<string>("");

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-80px 0px -75% 0px", threshold: 0 },
    );

    for (const h of headings) {
      const el = document.getElementById(h.id);
      if (el) observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  if (headings.length === 0) return null;

  const list = (
    <ul className="space-y-1.5 border-l border-border text-sm">
      {headings.map((h) => {
        const active = activeId === h.id;
        return (
          <li key={h.id}>
            <a
              href={`#${h.id}`}
              aria-current={active ? "location" : undefined}
              className={`block py-0.5 transition-colors ${
                h.level === 3 ? "pl-6" : "pl-3"
              } ${
                active
                  ? "-ml-px border-l-2 border-accent text-accent"
                  : "text-muted hover:text-foreground"
              }`}
            >
              {h.text}
            </a>
          </li>
        );
      })}
    </ul>
  );

  if (variant === "inline") {
    return (
      <details className="mb-8 rounded-lg border border-border p-4 xl:hidden">
        <summary className="cursor-pointer text-sm font-semibold">
          On this page
        </summary>
        <nav aria-label="Table of contents" className="mt-3">
          {list}
        </nav>
      </details>
    );
  }

  return (
    <nav aria-label="Table of contents" className="hidden xl:block">
      <div className="sticky top-24">
        <p className="mb-3 text-sm font-semibold">On this page</p>
        {list}
      </div>
    </nav>
  );
}
