import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import SeriesIndex, { metadata as indexMetadata } from "@/app/series/page";
import SeriesPage, {
  dynamicParams,
  generateMetadata,
  generateStaticParams,
} from "@/app/series/[slug]/page";
import { getAllPosts } from "@/lib/posts";
import { seriesPosts } from "@/lib/series";

const params = (slug: string) => ({ params: Promise.resolve({ slug }) });

function jsonLd(container: HTMLElement): Record<string, unknown>[] {
  return [...container.querySelectorAll('script[type="application/ld+json"]')].map(
    (s) => JSON.parse(s.textContent ?? ""),
  );
}

describe("series index page", () => {
  it("has canonical metadata and a unique title", () => {
    expect(indexMetadata.alternates?.canonical).toBe("/series");
    expect(indexMetadata.title).toBe("Series: Agentic Workflows and Production RAG");
  });

  it("renders one H1 and a card per series with a first-part call to action", async () => {
    const { container } = render(await SeriesIndex());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const posts = await getAllPosts();
    for (const slug of ["agentic-workflows", "production-rag"]) {
      const first = seriesPosts(slug, posts)[0];
      const cta = container.querySelector(`a[href="/blog/${first.slug}"]`);
      expect(cta?.textContent).toMatch(/start with part 1/i);
      expect(container.querySelector(`a[href="/series/${slug}"]`)).not.toBeNull();
    }
    expect(container.textContent).toMatch(/6 parts/);
    expect(container.textContent).toMatch(/4 parts/);
    expect(container.textContent).toMatch(/Last updated/);
  });

  it("emits CollectionPage with an ItemList of both series and a breadcrumb", async () => {
    const { container } = render(await SeriesIndex());
    const blocks = jsonLd(container);
    const collection = blocks.find((b) => b["@type"] === "CollectionPage")!;
    const items = (collection.mainEntity as { itemListElement: { url: string }[] })
      .itemListElement;
    expect(items.map((i) => i.url)).toEqual([
      "https://manukothari.com/series/agentic-workflows",
      "https://manukothari.com/series/production-rag",
    ]);
    expect(blocks.some((b) => b["@type"] === "BreadcrumbList")).toBe(true);
  });
});

describe("series pillar page", () => {
  it("statically generates exactly the defined series and rejects others", async () => {
    expect(await generateStaticParams()).toEqual([
      { slug: "agentic-workflows" },
      { slug: "production-rag" },
    ]);
    expect(dynamicParams).toBe(false);
  });

  it("builds canonical, unique, budgeted metadata", async () => {
    const meta = await generateMetadata(params("agentic-workflows"));
    expect(meta.alternates?.canonical).toBe("/series/agentic-workflows");
    expect(meta.title).toBe("Agentic Workflows in Practice: 6-part series");
    expect(String(meta.description).length).toBeGreaterThanOrEqual(140);
    const rag = await generateMetadata(params("production-rag"));
    expect(rag.title).not.toBe(meta.title);
  });

  it("renders one H1, the reading path in order, and the start CTA", async () => {
    const { container } = render(await SeriesPage(params("production-rag")));
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const posts = seriesPosts("production-rag", await getAllPosts());
    const path = screen.getByRole("list", { name: /reading path/i });
    const links = within(path).getAllByRole("link");
    expect(links.map((a) => a.getAttribute("href"))).toEqual(
      posts.map((p) => `/blog/${p.slug}`),
    );
    expect(links[0].textContent).toBe(posts[0].title);
    expect(
      container.querySelector(`a[href="/blog/${posts[0].slug}"][data-cta="start"]`)
        ?.textContent,
    ).toMatch(/start with part 1/i);
    expect(screen.getByText(/who it.s for/i)).toBeTruthy();
    expect(screen.getByText(/what you.ll be able to do/i)).toBeTruthy();
    expect(screen.getByText(/prerequisites/i)).toBeTruthy();
    expect(screen.getByText(/last updated/i)).toBeTruthy();
  });

  it("links the topic hub and the other series", async () => {
    const { container } = render(await SeriesPage(params("production-rag")));
    expect(container.querySelector('a[href="/blog/tags/rag"]')).not.toBeNull();
    expect(container.querySelector('a[href="/series/agentic-workflows"]')).not.toBeNull();
  });

  it("emits CollectionPage, ItemList positions, and a Home > Series > name breadcrumb", async () => {
    const { container } = render(await SeriesPage(params("agentic-workflows")));
    const blocks = jsonLd(container);
    const collection = blocks.find((b) => b["@type"] === "CollectionPage")!;
    const list = collection.mainEntity as {
      "@type": string;
      itemListElement: { position: number; url: string }[];
    };
    expect(list["@type"]).toBe("ItemList");
    expect(list.itemListElement.map((i) => i.position)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(list.itemListElement.every((i) => i.url.startsWith("https://manukothari.com/blog/"))).toBe(true);
    const crumbs = blocks.find((b) => b["@type"] === "BreadcrumbList")!;
    expect(
      (crumbs.itemListElement as { name: string }[]).map((i) => i.name),
    ).toEqual(["Home", "Series", "Agentic Workflows in Practice"]);
  });
});
