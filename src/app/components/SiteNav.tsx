"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { siteConfig } from "@/lib/site";

const MENU_ID = "site-menu";

/** True for an exact match or a nested path under `href`; "/" matches only itself. */
export function isActivePath(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(href + "/");
}

function navLinkClass(active: boolean): string {
  return [
    "text-sm transition-colors hover:text-foreground",
    active ? "text-accent" : "text-muted",
  ].join(" ");
}

export default function SiteNav() {
  const pathname = usePathname();
  // The menu records the path it was opened on, so any navigation closes it
  // without an effect.
  const [openedAt, setOpenedAt] = useState<string | null>(null);
  const open = openedAt === pathname;

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenedAt(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-6 sm:flex">
        {siteConfig.nav.map((item) => {
          const active = isActivePath(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={navLinkClass(active)}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        aria-label="Menu"
        aria-expanded={open}
        aria-controls={MENU_ID}
        onClick={() => setOpenedAt(open ? null : pathname)}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:text-foreground sm:hidden"
      >
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-5 w-5" aria-hidden="true">
          {open ? (
            <path d="M5 5l10 10M15 5L5 15" strokeLinecap="round" />
          ) : (
            <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
          )}
        </svg>
      </button>

      {open ? (
        <nav
          id={MENU_ID}
          aria-label="Mobile"
          className="absolute inset-x-0 top-16 z-40 border-b border-border bg-background px-6 py-4 sm:hidden"
        >
          <ul className="flex flex-col gap-3">
            {[...siteConfig.nav, ...siteConfig.secondaryNav].map((item) => {
              const active = isActivePath(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={active ? "page" : undefined}
                    onClick={() => setOpenedAt(null)}
                    className={navLinkClass(active) + " block py-1 text-base"}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
            <li>
              <a
                href={siteConfig.rss}
                onClick={() => setOpenedAt(null)}
                className={navLinkClass(false) + " block py-1 text-base"}
              >
                RSS
              </a>
            </li>
          </ul>
        </nav>
      ) : null}
    </>
  );
}
