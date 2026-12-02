import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Breadcrumb from "@/app/components/Breadcrumb";
import { postTrail } from "@/lib/series";
import { makePost } from "../fixtures/post";

describe("Breadcrumb", () => {
  it("links every ancestor and marks the current page without a link", () => {
    const post = makePost({
      slug: "p1",
      title: "Part One",
      series: "Production RAG",
      seriesOrder: 1,
    });
    render(<Breadcrumb items={postTrail(post)} />);
    const nav = screen.getByRole("navigation", { name: "Breadcrumb" });
    const links = [...nav.querySelectorAll("a")].map((a) => [
      a.textContent,
      a.getAttribute("href"),
    ]);
    expect(links).toEqual([
      ["Home", "/"],
      ["Series", "/series"],
      ["Production RAG", "/series/production-rag"],
    ]);
    expect(screen.getByText("Part One").getAttribute("aria-current")).toBe("page");
  });

  it("shortens a long current title", () => {
    render(
      <Breadcrumb
        items={[
          { name: "Home", path: "/" },
          { name: "word ".repeat(30), path: "/blog/x" },
        ]}
      />,
    );
    const current = document.querySelector('[aria-current="page"]')!;
    expect(current.textContent!.length).toBeLessThanOrEqual(40);
  });
});
