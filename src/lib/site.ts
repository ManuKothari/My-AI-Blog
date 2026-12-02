/**
 * Single source of site identity. The canonical origin is a constant rather
 * than an environment variable: the domain is fixed, and an env-driven origin
 * is what leaked `localhost` into canonicals and feeds.
 */
export const siteConfig = {
  name: "Manu Kothari",
  url: "https://manukothari.com",
  domain: "manukothari.com",
  title: "Manu Kothari — ML Engineer & RAG Specialist",
  tagline:
    "Notes on shipping production AI: RAG, multimodal models, and LLM systems.",
  description:
    "Manu Kothari writes about shipping production AI: retrieval-augmented generation, LLM evaluation, agents, fine-tuning, and multimodal systems.",
  locale: "en_US",
  language: "en",
  jobTitle: "Senior Machine Learning Engineer",
  email: "manukothari@gmail.com",
  avatar: "/images/manu-kothari-512.jpg",
  contentUpdated: "2026-12-01",
  rss: "/rss.xml",
  socials: {
    github: "https://github.com/ManuKothari",
    linkedin: "https://www.linkedin.com/in/manukothari",
  },
  nav: [
    { href: "/blog", label: "Writing" },
    { href: "/series", label: "Series" },
    { href: "/projects", label: "Projects" },
    { href: "/now", label: "Now" },
    { href: "/about", label: "About" },
  ],
  secondaryNav: [
    { href: "/blog/tags", label: "Topics" },
    { href: "/demos", label: "Demos" },
  ],
} as const;

export const sameAs: readonly string[] = [
  siteConfig.socials.github,
  siteConfig.socials.linkedin,
];

/** Resolves a path against the canonical origin; "/" yields the bare origin. */
export function absoluteUrl(path: string = "/"): string {
  if (path === "/" || path === "") return siteConfig.url;
  return new URL(path, `${siteConfig.url}/`).toString();
}
