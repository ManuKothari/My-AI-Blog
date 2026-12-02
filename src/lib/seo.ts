/**
 * Page metadata builders.
 *
 * Next.js merges metadata objects from layouts and pages shallowly: a child
 * that sets `alternates`, `openGraph`, or `twitter` replaces the parent's whole
 * object, and `inheritFromMetadata` carries over only `title` and
 * `description`. Every builder therefore restates the nested objects it needs
 * (canonical, RSS alternate, social cards) instead of relying on the root
 * layout. Article metadata deliberately omits `images`: that lets the
 * file-based `blog/[slug]/opengraph-image` apply, and Twitter fills from it.
 */
import type { Metadata } from "next";
import type { PostMeta } from "@/lib/posts";
import { absoluteUrl, siteConfig } from "@/lib/site";

export const TITLE_SUFFIX = " — Manu Kothari";

/** Total `<title>` budget before search engines start truncating. */
const TITLE_BUDGET = 60;

/** Site-wide robots: indexable, with full snippet and image previews allowed. */
export const INDEX_ROBOTS = {
  index: true,
  follow: true,
  googleBot: {
    index: true,
    follow: true,
    "max-image-preview": "large",
    "max-snippet": -1,
    "max-video-preview": -1,
  },
} as const satisfies NonNullable<Metadata["robots"]>;

export const DEFAULT_OG_IMAGE = {
  url: "/opengraph-image",
  width: 1200,
  height: 630,
  alt: siteConfig.title,
} as const;

/**
 * Collapses whitespace and shortens text to at most `max` characters, cutting
 * at a word boundary and appending an ellipsis. A single over-long word is
 * hard-cut.
 */
export function truncateMeta(text: string, max: number = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const space = clean.lastIndexOf(" ", max - 1);
  const cut = space > 0 ? clean.slice(0, space) : clean.slice(0, max - 1);
  return `${cut.replace(/[\s,;:.\-–—!?]+$/, "")}…`;
}

/** Returns the title unchanged when the layout template fits the budget, else an absolute title. */
export function formatPostTitle(title: string): string | { absolute: string } {
  return title.length + TITLE_SUFFIX.length <= TITLE_BUDGET
    ? title
    : { absolute: title };
}

/** Social fields shared by page and article metadata. */
function baseSocial(path: string, title: string, description: string) {
  return {
    alternates: {
      canonical: path,
      types: { "application/rss+xml": siteConfig.rss },
    },
    openGraph: {
      url: path,
      title,
      description,
      siteName: siteConfig.name,
      locale: siteConfig.locale,
    },
    twitter: {
      card: "summary_large_image" as const,
      title,
      description,
    },
  };
}

export function buildPageMetadata(input: {
  title: string;
  description: string;
  path: string;
  robots?: Metadata["robots"];
}): Metadata {
  const description = truncateMeta(input.description);
  // A title that already names the brand (the home page) takes no suffix.
  const socialTitle = input.title.includes(siteConfig.name)
    ? input.title
    : `${input.title}${TITLE_SUFFIX}`;
  const social = baseSocial(input.path, socialTitle, description);
  return {
    title: input.title,
    description,
    alternates: social.alternates,
    openGraph: {
      type: "website",
      ...social.openGraph,
      images: [DEFAULT_OG_IMAGE],
    },
    twitter: { ...social.twitter, images: [DEFAULT_OG_IMAGE.url] },
    ...(input.robots === undefined ? {} : { robots: input.robots }),
  };
}

export function buildArticleMetadata(post: PostMeta): Metadata {
  const description = truncateMeta(post.description);
  const social = baseSocial(`/blog/${post.slug}`, post.title, description);
  return {
    title: formatPostTitle(post.title),
    description,
    alternates: social.alternates,
    openGraph: {
      type: "article",
      ...social.openGraph,
      publishedTime: post.date,
      modifiedTime: post.updated ?? post.date,
      authors: [absoluteUrl("/about")],
      tags: post.tags,
      section: post.series ?? post.tags[0],
    },
    twitter: social.twitter,
  };
}

/**
 * Collection pages (series pillars) carry the same social fields as articles
 * and omit `images` so the route's file-based `opengraph-image` applies.
 */
export function buildCollectionMetadata(input: {
  title: string;
  description: string;
  path: string;
}): Metadata {
  const description = truncateMeta(input.description);
  const socialTitle = `${input.title}${TITLE_SUFFIX}`;
  const social = baseSocial(input.path, socialTitle, description);
  return {
    title: formatPostTitle(input.title),
    description,
    alternates: social.alternates,
    openGraph: { type: "website", ...social.openGraph },
    twitter: social.twitter,
  };
}

/** Builds search-engine verification tags from env; undefined when none is set. */
export function buildVerification(
  env: Record<string, string | undefined>,
): Metadata["verification"] | undefined {
  const google = env.GOOGLE_SITE_VERIFICATION;
  const bing = env.BING_SITE_VERIFICATION;
  if (!google && !bing) return undefined;
  return {
    ...(google ? { google } : {}),
    ...(bing ? { other: { "msvalidate.01": bing } } : {}),
  };
}
