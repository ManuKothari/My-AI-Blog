import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PostHeader from "@/app/components/PostHeader";
import { makePost } from "../fixtures/post";

const base = makePost({
  slug: "p",
  title: "A post",
  description: "About a post.",
  date: "2026-03-01",
  tags: ["rag"],
  readingTime: 6,
});

describe("PostHeader", () => {
  it("renders a single H1 with the title and the published date", () => {
    render(<PostHeader meta={base} />);
    expect(screen.getAllByRole("heading", { level: 1 })).toHaveLength(1);
    expect(screen.getByText("March 1, 2026").getAttribute("datetime")).toBe("2026-03-01");
    expect(screen.queryByText(/Updated/)).toBeNull();
  });

  it("shows Updated with the revision date when it differs from the publish date", () => {
    render(<PostHeader meta={{ ...base, updated: "2026-12-02" }} />);
    const updated = screen.getByText(/Updated/);
    expect(updated.textContent).toBe("Updated December 2, 2026");
    expect(updated.querySelector("time")?.getAttribute("datetime")).toBe("2026-12-02");
  });

  it("hides Updated when the revision date equals the publish date", () => {
    render(<PostHeader meta={{ ...base, updated: "2026-03-01" }} />);
    expect(screen.queryByText(/Updated/)).toBeNull();
  });

  it("labels the kicker with the series when present", () => {
    render(<PostHeader meta={{ ...base, series: "Production RAG", seriesOrder: 2 }} />);
    expect(screen.getByText("Production RAG")).toBeTruthy();
  });
});
