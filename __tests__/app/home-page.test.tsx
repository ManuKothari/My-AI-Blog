import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({ default: () => () => <canvas /> }));

import Home from "@/app/page";

describe("home page featured series", () => {
  it("links a Start here block to part 1 and the topic hub", async () => {
    render(await Home());
    const block = screen.getByRole("region", { name: /start here/i });
    expect(block.textContent).toContain("Agentic Workflows in Practice");
    const hrefs = [...block.querySelectorAll("a")].map((a) => a.getAttribute("href"));
    expect(hrefs).toContain("/blog/anatomy-of-an-agentic-workflow");
    expect(hrefs).toContain("/blog/tags/agentic-workflows");
  });

  it("keeps the featured block out of the hero", async () => {
    const { container } = render(await Home());
    const hero = container.querySelector("section");
    expect(hero?.textContent ?? "").not.toMatch(/start here/i);
  });
});
