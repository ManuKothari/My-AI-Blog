import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import BlogIndex from "@/app/blog/page";
import { TOPIC_HUBS, tagHref } from "@/lib/topics";

describe("blog index", () => {
  it("renders one H1 with a Series row of two featured cards above the Latest list", async () => {
    const { container } = render(await BlogIndex());
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    const series = screen.getByRole("region", { name: "Series" });
    const hrefs = [...series.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/series/agentic-workflows");
    expect(hrefs).toContain("/series/production-rag");
    const latest = screen.getByRole("region", { name: "Latest" });
    expect(
      series.compareDocumentPosition(latest) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(container.querySelectorAll("article").length).toBeGreaterThanOrEqual(12);
  });

  it("offers a Browse by topic chip per topic hub", async () => {
    render(await BlogIndex());
    const topics = screen.getByRole("region", { name: "Browse by topic" });
    const hrefs = within(topics)
      .getAllByRole("link")
      .map((a) => a.getAttribute("href"));
    for (const hub of TOPIC_HUBS) expect(hrefs).toContain(tagHref(hub.tag));
  });

  it("labels series posts in the Latest list with series and part number", async () => {
    render(await BlogIndex());
    const latest = screen.getByRole("region", { name: "Latest" });
    expect(within(latest).getAllByText(/Agentic Workflows in Practice · Part \d/).length).toBe(6);
    expect(within(latest).getAllByText(/Production RAG · Part \d/).length).toBe(4);
  });
});
