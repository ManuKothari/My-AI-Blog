import Link from "next/link";
import { profile } from "@/lib/profile";
import { siteConfig } from "@/lib/site";

const iconClass =
  "flex h-9 w-9 items-center justify-center rounded-lg border border-border text-muted transition-colors hover:text-foreground";

const feeds = [
  { href: siteConfig.rss, label: "RSS" },
  { href: "/llms.txt", label: "llms.txt" },
  { href: "/sitemap.xml", label: "Sitemap" },
];

const linkClass = "text-muted transition-colors hover:text-foreground";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-border bg-surface">
      <div className="mx-auto w-full max-w-5xl px-6 py-12">
        <div className="grid gap-10 sm:grid-cols-[minmax(0,1fr)_auto_auto]">
          <div className="max-w-sm">
            <p className="font-mono text-base font-medium">
              <span className="text-accent" aria-hidden="true">
                &rsaquo;
              </span>{" "}
              manukothari
            </p>
            <p className="mt-3 text-sm text-muted">{profile.shortBio}</p>
            <div className="mt-4 flex gap-2">
              <a
                href={siteConfig.socials.github}
                aria-label="GitHub"
                className={iconClass}
                rel="me noopener"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M12 .5a11.5 11.5 0 0 0-3.64 22.41c.58.1.79-.25.79-.56v-2c-3.2.7-3.88-1.37-3.88-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.15.08 1.76 1.19 1.76 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.77 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 12 .5Z" />
                </svg>
              </a>
              <a
                href={siteConfig.socials.linkedin}
                aria-label="LinkedIn"
                className={iconClass}
                rel="me noopener"
              >
                <svg viewBox="0 0 24 24" fill="currentColor" className="h-4 w-4" aria-hidden="true">
                  <path d="M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.34V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28ZM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13ZM7.12 20.45H3.56V9h3.56v11.45ZM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0Z" />
                </svg>
              </a>
              <a href={`mailto:${siteConfig.email}`} aria-label="Email" className={iconClass}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" className="h-4 w-4" aria-hidden="true">
                  <rect x="3" y="5" width="18" height="14" rx="2" />
                  <path d="m3 7 9 6 9-6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </a>
              <a href={siteConfig.rss} aria-label="RSS feed" className={iconClass}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="h-4 w-4" aria-hidden="true">
                  <path d="M5 5a14 14 0 0 1 14 14M5 11a8 8 0 0 1 8 8" strokeLinecap="round" />
                  <circle cx="6" cy="18" r="1.4" fill="currentColor" stroke="none" />
                </svg>
              </a>
            </div>
          </div>

          <nav aria-label="Site">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Site</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {[...siteConfig.nav, ...siteConfig.secondaryNav].map((item) => (
                <li key={item.href}>
                  <Link href={item.href} className={linkClass}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Feeds">
            <h2 className="font-mono text-xs uppercase tracking-[0.16em] text-muted">Feeds</h2>
            <ul className="mt-3 space-y-2 text-sm">
              {feeds.map((item) => (
                <li key={item.href}>
                  <a href={item.href} className={linkClass}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <p className="mt-10 border-t border-border pt-6 font-mono text-[0.8125rem] text-subtle">
          &copy; {new Date().getFullYear()} {siteConfig.name} &middot; Set in
          Geist &amp; Geist Mono &middot; Built with Next.js 16 and MDX &middot;
          Hosted on Vercel &middot; Cookieless analytics &middot; Press &#8984;K
        </p>
      </div>
    </footer>
  );
}
