/**
 * Schema.org JSON-LD builders. Entities cross-reference each other through
 * stable `@id`s so the Person, WebSite, and articles form one graph. Builders
 * take their data as parameters (defaulting to `profile` and `siteConfig`) so
 * tests can pass fixtures, and every URL is absolute.
 */
import { profile as defaultProfile, type Profile } from "@/lib/profile";
import type { PostMeta } from "@/lib/posts";
import { truncateMeta } from "@/lib/seo";
import { getSeriesByName, seriesHref } from "@/lib/series";
import {
  absoluteUrl,
  sameAs,
  siteConfig as defaultSite,
} from "@/lib/site";

type SiteConfig = typeof defaultSite;
type JsonObject = Record<string, unknown>;

const CONTEXT = "https://schema.org";

export const PERSON_ID = `${absoluteUrl("/")}/#person`;
export const WEBSITE_ID = `${absoluteUrl("/")}/#website`;

const HEADLINE_MAX = 110;

/** Serializes for an inline script tag; `<` is escaped so content cannot close the tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

function personRef(): JsonObject {
  return { "@id": PERSON_ID };
}

/** The Person entity without `@context`, for embedding in other schemas. */
function personEntity(p: Profile, site: SiteConfig): JsonObject {
  const employer =
    p.experience.find((entry) => entry.current) ?? p.experience[0];
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: site.name,
    url: absoluteUrl("/"),
    image: absoluteUrl(site.avatar),
    jobTitle: site.jobTitle,
    ...(employer
      ? {
          worksFor: { "@type": "Organization", name: employer.organization },
        }
      : {}),
    alumniOf: p.education.map((entry) => ({
      "@type":
        entry.type === "university" ? "CollegeOrUniversity" : "EducationalOrganization",
      name: entry.institution,
    })),
    award: p.honors.map((honor) => honor.title),
    knowsAbout: p.knowsAbout,
    sameAs: [...sameAs],
    email: `mailto:${site.email}`,
  };
}

export function personSchema(
  p: Profile = defaultProfile,
  site: SiteConfig = defaultSite,
): JsonObject {
  return { "@context": CONTEXT, ...personEntity(p, site) };
}

export function webSiteSchema(site: SiteConfig = defaultSite): JsonObject {
  return {
    "@context": CONTEXT,
    "@type": "WebSite",
    "@id": WEBSITE_ID,
    url: absoluteUrl("/"),
    name: site.name,
    description: site.description,
    inLanguage: site.language,
    publisher: personRef(),
    author: personRef(),
  };
}

export function profilePageSchema(
  p: Profile = defaultProfile,
  site: SiteConfig = defaultSite,
): JsonObject {
  return {
    "@context": CONTEXT,
    "@type": "ProfilePage",
    url: absoluteUrl("/about"),
    name: `About ${site.name}`,
    inLanguage: site.language,
    mainEntity: personEntity(p, site),
  };
}

export function blogPostingSchema(
  post: PostMeta,
  site: SiteConfig = defaultSite,
): JsonObject {
  const url = absoluteUrl(`/blog/${post.slug}`);
  return {
    "@context": CONTEXT,
    "@type": "BlogPosting",
    "@id": `${url}#article`,
    url,
    mainEntityOfPage: url,
    headline: truncateMeta(post.title, HEADLINE_MAX),
    description: post.description,
    keywords: post.tags.join(", "),
    wordCount: post.wordCount,
    timeRequired: `PT${post.readingTime}M`,
    inLanguage: site.language,
    datePublished: post.date,
    dateModified: post.updated ?? post.date,
    author: {
      "@type": "Person",
      "@id": PERSON_ID,
      name: site.name,
      url: absoluteUrl("/"),
    },
    publisher: personRef(),
    image: `${url}/opengraph-image`,
    isPartOf: post.series
      ? seriesRef(post.series)
      : { "@id": WEBSITE_ID },
  };
}

/** CreativeWorkSeries reference; `url` is present once the series has a pillar page. */
function seriesRef(name: string): JsonObject {
  const definition = getSeriesByName(name);
  return {
    "@type": "CreativeWorkSeries",
    name,
    ...(definition ? { url: absoluteUrl(seriesHref(definition.slug)) } : {}),
  };
}

/** A listing page whose `mainEntity` is an ordered ItemList of absolute URLs. */
export function collectionPageSchema(input: {
  name: string;
  description: string;
  path: string;
  items: { name: string; path: string }[];
}): JsonObject {
  return {
    "@context": CONTEXT,
    "@type": "CollectionPage",
    url: absoluteUrl(input.path),
    name: input.name,
    description: input.description,
    inLanguage: defaultSite.language,
    isPartOf: { "@id": WEBSITE_ID },
    author: personRef(),
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: input.items.length,
      itemListElement: input.items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

export function breadcrumbSchema(
  items: { name: string; path: string }[],
): JsonObject {
  return {
    "@context": CONTEXT,
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
