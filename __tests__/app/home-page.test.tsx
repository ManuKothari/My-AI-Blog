import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({ default: () => () => <canvas /> }));

import Home from "@/app/page";

describe("home page featured series", () => {
  it("links a Start here block to the series page, part 1, and the topic hub", async () => {
    render(await Home());
    const block = screen.getByRole("region", { name: /start here/i });
    expect(block.textContent).toContain("Agentic Workflows in Practice");
    const hrefs = [...block.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/series/agentic-workflows");
    expect(hrefs).toContain("/blog/anatomy-of-an-agentic-workflow");
    expect(hrefs).toContain("/blog/tags/agentic-workflows");
  });

  it("adds a quiet second link to the Production RAG series", async () => {
    render(await Home());
    const block = screen.getByRole("region", { name: /start here/i });
    const link = within(block).getByRole("link", { name: /production rag/i });
    expect(link.getAttribute("href")).toBe("/series/production-rag");
  });

  it("links each series heading in the Series section to its pillar page", async () => {
    render(await Home());
    const heading = screen.getByRole("heading", { level: 3, name: "Production RAG" });
    expect(heading.querySelector("a")?.getAttribute("href")).toBe("/series/production-rag");
  });

  it("keeps the featured block out of the hero", async () => {
    const { container } = render(await Home());
    const hero = container.querySelector("section");
    expect(hero?.textContent ?? "").not.toMatch(/start here/i);
  });
});
