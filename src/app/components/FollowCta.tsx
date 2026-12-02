import { siteConfig } from "@/lib/site";

const secondary =
  "text-muted underline decoration-border underline-offset-4 transition-colors hover:text-foreground";

/** Static follow links; no form, no data collection. */
export default function FollowCta() {
  return (
    <section aria-labelledby="follow-heading" className="border-t border-border py-12">
      <h2 id="follow-heading" className="text-2xl font-semibold tracking-tight">
        Follow along
      </h2>
      <p className="mt-2 max-w-prose text-muted">
        New posts land in the RSS feed first. No newsletter, no tracking.
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
        <a
          href={siteConfig.rss}
          className="rounded-lg bg-accent px-4 py-2 font-medium text-accent-contrast transition-opacity hover:opacity-90"
        >
          Subscribe via RSS
        </a>
        <a href={siteConfig.socials.linkedin} className={secondary} rel="me noopener">
          LinkedIn
        </a>
        <a href={siteConfig.socials.github} className={secondary} rel="me noopener">
          GitHub
        </a>
      </div>
    </section>
  );
}
