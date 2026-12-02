// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { Profile } from "@/lib/profile";
import { makePost } from "../fixtures/post";
import {
  PERSON_ID,
  WEBSITE_ID,
  blogPostingSchema,
  breadcrumbSchema,
  collectionPageSchema,
  personSchema,
  profilePageSchema,
  serializeJsonLd,
  webSiteSchema,
} from "@/lib/json-ld";

const profileFixture: Profile = {
  headline: "Engineer",
  summary: "Summary",
  shortBio: "Bio",
  focusAreas: [],
  experience: [
    {
      organization: "Acme Corp",
      location: "Nowhere",
      current: true,
      roles: [{ title: "Engineer", start: "2020" }],
      highlights: [],
    },
    {
      organization: "Old Co",
      location: "Elsewhere",
      roles: [{ title: "Intern", start: "2018", end: "2019" }],
      highlights: [],
    },
  ],
  education: [
    {
      institution: "Tech U",
      degree: "M.S.",
      type: "university",
    },
  ],
  honors: [{ year: "2018", title: "Big Prize" }],
  projects: [],
  talks: [],
  speakingTopics: "",
  knowsAbout: ["RAG", "Evaluation"],
  now: { updated: "2026-01-01", sections: [] },
};

const post = makePost({
  slug: "my-post",
  title: "My Post",
  description: "A post about things.",
  date: "2026-05-20",
  tags: ["rag", "evaluation"],
  readingTime: 7,
  wordCount: 1400,
});

describe("serializeJsonLd", () => {
  it("escapes closing script tags and round-trips", () => {
    const data = { name: "</script><script>alert(1)</script>" };
    const out = serializeJsonLd(data);
    expect(out).not.toContain("<");
    expect(JSON.parse(out)).toEqual(data);
  });
});

describe("personSchema", () => {
  it("exposes sameAs, alumniOf, and award from profile data", () => {
    const person = personSchema(profileFixture);
    expect(person["@type"]).toBe("Person");
    expect(person["@id"]).toBe(PERSON_ID);
    expect(person.sameAs).toEqual([
      "https://github.com/ManuKothari",
      "https://www.linkedin.com/in/manukothari",
    ]);
    expect(person.alumniOf).toEqual([
      { "@type": "CollegeOrUniversity", name: "Tech U" },
    ]);
    expect(person.award).toEqual(["Big Prize"]);
    expect(person.knowsAbout).toEqual(["RAG", "Evaluation"]);
    expect(person.worksFor).toEqual({
      "@type": "Organization",
      name: "Acme Corp",
    });
  });

  it("uses an absolute avatar URL", () => {
    expect(personSchema(profileFixture).image).toMatch(
      /^https:\/\/manukothari\.com\//,
    );
  });
});

describe("webSiteSchema", () => {
  it("references the person by id", () => {
    const site = webSiteSchema();
    expect(site["@id"]).toBe(WEBSITE_ID);
    expect(site.publisher).toEqual({ "@id": PERSON_ID });
    expect(site.author).toEqual({ "@id": PERSON_ID });
  });
});

describe("profilePageSchema", () => {
  it("embeds the person as mainEntity without a nested context", () => {
    const page = profilePageSchema(profileFixture);
    expect(page["@type"]).toBe("ProfilePage");
    expect(page.url).toBe("https://manukothari.com/about");
    const entity = page.mainEntity as Record<string, unknown>;
    expect(entity["@type"]).toBe("Person");
    expect(entity).not.toHaveProperty("@context");
  });
});

describe("blogPostingSchema", () => {
  it("falls back dateModified to datePublished", () => {
    const article = blogPostingSchema(post);
    expect(article.datePublished).toBe("2026-05-20");
    expect(article.dateModified).toBe("2026-05-20");
    expect(
      blogPostingSchema({ ...post, updated: "2026-06-01" }).dateModified,
    ).toBe("2026-06-01");
  });

  it("marks series membership with CreativeWorkSeries pointing at the series page", () => {
    const inSeries = blogPostingSchema({ ...post, series: "Production RAG" });
    expect(inSeries.isPartOf).toEqual({
      "@type": "CreativeWorkSeries",
      name: "Production RAG",
      url: "https://manukothari.com/series/production-rag",
    });
    expect(blogPostingSchema(post).isPartOf).toEqual({ "@id": WEBSITE_ID });
  });

  it("omits the series url when the series has no pillar page", () => {
    const undefinedSeries = blogPostingSchema({ ...post, series: "Unlisted" });
    expect(undefinedSeries.isPartOf).toEqual({
      "@type": "CreativeWorkSeries",
      name: "Unlisted",
    });
  });

  it("uses absolute URLs throughout", () => {
    const article = blogPostingSchema(post);
    const url = "https://manukothari.com/blog/my-post";
    expect(article.url).toBe(url);
    expect(article["@id"]).toBe(`${url}#article`);
    expect(article.mainEntityOfPage).toBe(url);
    expect(article.image).toBe(`${url}/opengraph-image`);
    expect(article.timeRequired).toBe("PT7M");
    expect(article.publisher).toEqual({ "@id": PERSON_ID });
  });

  it("caps the headline at 110 characters", () => {
    const long = blogPostingSchema({ ...post, title: "word ".repeat(40) });
    expect((long.headline as string).length).toBeLessThanOrEqual(110);
  });
});

describe("collectionPageSchema", () => {
  const page = collectionPageSchema({
    name: "Production RAG",
    description: "Four parts.",
    path: "/series/production-rag",
    items: [
      { name: "Part one", path: "/blog/one" },
      { name: "Part two", path: "/blog/two" },
    ],
  });

  it("is a CollectionPage with an absolute url, linked to the site", () => {
    expect(page["@type"]).toBe("CollectionPage");
    expect(page.url).toBe("https://manukothari.com/series/production-rag");
    expect(page.isPartOf).toEqual({ "@id": WEBSITE_ID });
  });

  it("lists parts as ordered ListItems with absolute urls", () => {
    const list = page.mainEntity as Record<string, unknown>;
    expect(list["@type"]).toBe("ItemList");
    expect(list.numberOfItems).toBe(2);
    expect(list.itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Part one", url: "https://manukothari.com/blog/one" },
      { "@type": "ListItem", position: 2, name: "Part two", url: "https://manukothari.com/blog/two" },
    ]);
  });
});

describe("breadcrumbSchema", () => {
  it("numbers positions from one with absolute items", () => {
    const crumbs = breadcrumbSchema([
      { name: "Home", path: "/" },
      { name: "Writing", path: "/blog" },
    ]);
    expect(crumbs.itemListElement).toEqual([
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://manukothari.com",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Writing",
        item: "https://manukothari.com/blog",
      },
    ]);
  });
});
