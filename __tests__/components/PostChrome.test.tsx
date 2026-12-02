import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import TableOfContents from "@/app/components/TableOfContents";
import ReadingProgress from "@/app/components/ReadingProgress";

const headings = [
  { id: "intro", text: "Intro", level: 2 },
  { id: "detail", text: "Detail", level: 3 },
];

describe("TableOfContents", () => {
  beforeEach(() => {
    vi.stubGlobal(
      "IntersectionObserver",
      class {
        observe() {}
        disconnect() {}
      },
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it("renders the rail variant as a nav that is hidden below xl", () => {
    render(<TableOfContents headings={headings} variant="rail" />);
    const nav = screen.getByRole("navigation", { name: "Table of contents" });
    expect(nav.className).toContain("hidden");
    expect(nav.className).toContain("xl:block");
  });

  it("renders the inline variant as a details block hidden at xl", () => {
    const { container } = render(
      <TableOfContents headings={headings} variant="inline" />,
    );
    const details = container.querySelector("details");
    expect(details?.className).toContain("xl:hidden");
    expect(screen.getByText("On this page").tagName).toBe("SUMMARY");
  });

  it("links every heading by id", () => {
    render(<TableOfContents headings={headings} variant="inline" />);
    expect(screen.getByRole("link", { name: "Detail" }).getAttribute("href")).toBe(
      "#detail",
    );
  });

  it("renders nothing without headings", () => {
    const { container } = render(<TableOfContents headings={[]} />);
    expect(container.firstChild).toBeNull();
  });
});

describe("ReadingProgress", () => {
  it("starts empty and scales from the left edge under the header", () => {
    render(<ReadingProgress />);
    const bar = screen.getByRole("progressbar", { name: "Reading progress" });
    expect(bar.getAttribute("aria-valuenow")).toBe("0");
    expect(bar.style.transform).toBe("scaleX(0)");
    expect(bar.className).toContain("top-16");
    expect(bar.className).toContain("z-30");
    expect(bar.className).toContain("origin-left");
  });
});
