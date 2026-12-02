import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PostList from "@/app/components/PostList";
import { makePost } from "../fixtures/post";

describe("PostList series label", () => {
  it("shows the series name and part number for a series post", () => {
    const post = makePost({
      slug: "p2",
      title: "Part two",
      series: "Production RAG",
      seriesOrder: 2,
    });
    render(<PostList posts={[post]} />);
    expect(screen.getByText("Production RAG · Part 2")).toBeTruthy();
  });

  it("omits the label for a standalone post", () => {
    render(<PostList posts={[makePost({ slug: "solo", title: "Solo" })]} />);
    expect(screen.queryByText(/Part \d/)).toBeNull();
  });

  it("shows the series name alone when the part has no number", () => {
    const post = makePost({ slug: "u", title: "U", series: "Production RAG" });
    render(<PostList posts={[post]} />);
    expect(screen.getByText("Production RAG")).toBeTruthy();
  });
});
