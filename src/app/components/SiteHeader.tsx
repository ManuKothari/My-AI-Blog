import Link from "next/link";
import type { ReactNode } from "react";
import SiteNav from "./SiteNav";
import ThemeToggle from "./ThemeToggle";

/**
 * Sticky translucent header. `search` is an optional slot for the command
 * palette trigger; the root layout fills it with `CommandPalette`.
 */
export default function SiteHeader({ search }: { search?: ReactNode }) {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-6">
        <Link href="/" className="font-mono text-base font-medium" aria-label="manukothari home">
          <span className="text-accent" aria-hidden="true">
            &rsaquo;
          </span>{" "}
          manukothari
        </Link>
        <div className="flex items-center gap-4">
          <SiteNav />
          {search}
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
