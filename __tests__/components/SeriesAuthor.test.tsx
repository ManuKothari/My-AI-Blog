import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AuthorCard from "@/app/components/AuthorCard";
import SeriesNav from "@/app/components/SeriesNav";
import { getSeriesNavigation } from "@/lib/post-relations";
import { siteConfig } from "@/lib/site";
import { makePost } from "../fixtures/post";

const part = (n: number) =>
  makePost({
    slug: `part-${n}`,
    title: `Part title ${n}`,
    description: "d",
    date: `2026-0${n}-01`,
    tags: ["rag"],
    series: "Production RAG",
    seriesOrder: n,
    readingTime: 5,
    wordCount: 1000,
  });
const parts = [part(1), part(2), part(3)];

describe("SeriesNav", () => {
  it("banner shows the position and marks the current part", () => {
    const navigation = getSeriesNavigation(parts[1], parts)!;
    render(<SeriesNav navigation={navigation} variant="banner" />);
    expect(screen.getByText(/Part 2 of 3 · Production RAG/)).toBeTruthy();
    const current = screen.getByText("Part title 2");
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(screen.getByRole("link", { name: "Part title 3" })).toBeTruthy();
  });

  it("banner links its heading to the series page", () => {
    const navigation = getSeriesNavigation(parts[1], parts)!;
    render(<SeriesNav navigation={navigation} variant="banner" />);
    expect(
      screen.getByRole("link", { name: /all parts of production rag/i }).getAttribute("href"),
    ).toBe("/series/production-rag");
  });

  it("banner omits the series link for a series without a pillar page", () => {
    const unlisted = parts.map((p) => ({ ...p, series: "Unlisted" }));
    const navigation = getSeriesNavigation(unlisted[1], unlisted)!;
    render(<SeriesNav navigation={navigation} variant="banner" />);
    expect(screen.queryByRole("link", { name: /all parts of/i })).toBeNull();
  });

  it("footer links previous and next parts", () => {
    const navigation = getSeriesNavigation(parts[1], parts)!;
    render(<SeriesNav navigation={navigation} variant="footer" />);
    expect(screen.getByRole("link", { name: /Part title 1/ }).getAttribute("href")).toBe(
      "/blog/part-1",
    );
    expect(screen.getByRole("link", { name: /Part title 3/ }).getAttribute("href")).toBe(
      "/blog/part-3",
    );
  });

  it("footer of the first part has no previous link", () => {
    const navigation = getSeriesNavigation(parts[0], parts)!;
    render(<SeriesNav navigation={navigation} variant="footer" />);
    expect(screen.queryByText(/Previous part/)).toBeNull();
    expect(screen.getByText(/Next part/)).toBeTruthy();
  });
});

describe("AuthorCard", () => {
  it("shows the name, job title, and profile links", () => {
    render(<AuthorCard />);
    expect(screen.getByText(siteConfig.name)).toBeTruthy();
    expect(screen.getByText(siteConfig.jobTitle)).toBeTruthy();
    expect(screen.getByRole("link", { name: "About" }).getAttribute("href")).toBe("/about");
    expect(screen.getByRole("link", { name: "GitHub" }).getAttribute("href")).toBe(
      siteConfig.socials.github,
    );
    expect(screen.getByRole("img").getAttribute("alt")).toContain(siteConfig.name);
  });
});
