import Image from "next/image";
import Link from "next/link";
import { profile } from "@/lib/profile";
import { siteConfig } from "@/lib/site";

const link = "underline decoration-border underline-offset-4 transition-colors hover:text-accent";

/** End-of-post byline built from the shared profile and site config. */
export default function AuthorCard() {
  return (
    <aside
      aria-label="About the author"
      className="mt-12 flex gap-4 rounded-lg border border-border p-5"
    >
      <Image
        src={siteConfig.avatar}
        alt={`Portrait of ${siteConfig.name}`}
        width={64}
        height={64}
        className="h-16 w-16 shrink-0 rounded-full object-cover"
      />
      <div>
        <p className="font-semibold">{siteConfig.name}</p>
        <p className="font-mono text-xs text-subtle">{siteConfig.jobTitle}</p>
        <p className="mt-2 text-sm text-muted">{profile.shortBio}</p>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted">
          <Link href="/about" className={link}>
            About
          </Link>
          <a href={siteConfig.socials.github} rel="me noopener" className={link}>
            GitHub
          </a>
          <a href={siteConfig.socials.linkedin} rel="me noopener" className={link}>
            LinkedIn
          </a>
        </p>
      </div>
    </aside>
  );
}
