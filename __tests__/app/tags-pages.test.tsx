import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getAllPosts } from "@/lib/posts";
import TagsPage, { metadata as tagsMetadata } from "@/app/blog/tags/page";
import TagPage, { generateMetadata, generateStaticParams } from "@/app/blog/tags/[tag]/page";

const params = (tag: string) => ({ params: Promise.resolve({ tag }) });

describe("topics index page", () => {
  it("is titled Topics and canonical", () => {
    expect(tagsMetadata.title).toBe("Topics");
    expect(tagsMetadata.alternates?.canonical).toBe("/blog/tags");
    expect(tagsMetadata.openGraph?.url).toBe("/blog/tags");
  });

  it("lists hubs first, then tag chips with counts", async () => {
    render(await TagsPage());
    expect(screen.getByRole("heading", { level: 1, name: "Topics" })).toBeTruthy();
    expect(
      screen.getByRole("link", { name: /Retrieval-Augmented Generation/ }).getAttribute("href"),
    ).toBe("/blog/tags/rag");
    expect(screen.getByRole("link", { name: /#google adk/ }).getAttribute("href")).toBe(
      "/blog/tags/google%20adk",
    );
  });
});

describe("tag page", () => {
  it("lists the agentic workflows hub on the topics index", async () => {
    render(await TagsPage());
    expect(
      screen.getByRole("link", { name: "Agentic Workflows" }).getAttribute("href"),
    ).toBe("/blog/tags/agentic-workflows");
  });

  it("still emits every legacy lowercase tag", async () => {
    const tags = (await generateStaticParams()).map((p) => p.tag);
    const expected = new Set(
      (await getAllPosts()).flatMap((p) => p.tags.map((t) => t.trim().toLowerCase())),
    );
    expect(tags.length).toBe(expected.size);
    expect(tags).toContain("google adk");
    expect(tags.every((t) => t === t.toLowerCase())).toBe(true);
  });

  it("hub tags are indexable and use the hub title", async () => {
    const meta = await generateMetadata(params("rag"));
    expect(meta.title).toBe("Retrieval-Augmented Generation");
    expect(meta.robots).toBeUndefined();
    expect(meta.alternates?.canonical).toBe("/blog/tags/rag");
  });

  it("thin tags are noindex, follow with the encoded canonical", async () => {
    const meta = await generateMetadata(params("vertex%20ai"));
    expect(meta.title).toBe("#vertex ai");
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates?.canonical).toBe("/blog/tags/vertex%20ai");
  });

  it("multi-post tags without a hub stay indexable", async () => {
    expect((await generateMetadata(params("google%20adk"))).robots).toBeUndefined();
  });

  it("renders a hub with a Start here list", async () => {
    render(await TagPage(params("rag")));
    expect(
      screen.getByRole("heading", { level: 1, name: "Retrieval-Augmented Generation" }),
    ).toBeTruthy();
    expect(screen.getByText("Start here")).toBeTruthy();
  });

  it("renders a plain tag as a hash heading", async () => {
    render(await TagPage(params("mcp")));
    expect(screen.getByRole("heading", { level: 1, name: "#mcp" })).toBeTruthy();
  });
});
