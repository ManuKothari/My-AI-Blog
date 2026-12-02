import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import DemosPage, { metadata as demosMetadata } from "@/app/demos/page";
import EmbeddingsPage, { metadata as embeddingsMetadata } from "@/app/demos/embeddings/page";
import MultimodalDemoPage, { metadata as multimodalMetadata } from "@/app/demos/multimodal/page";
import { profile } from "@/lib/profile";

// The client demos fetch and draw on canvas; the pages under test only frame them.
vi.mock("@/app/demos/multimodal/MultimodalDemo", () => ({ default: () => null }));
vi.mock("@/app/demos/embeddings/EmbeddingVisualizer", () => ({ default: () => null }));

const demos = profile.projects.filter((p) => p.kind === "demo");

describe("demo pages", () => {
  it.each([
    [demosMetadata, "/demos"],
    [multimodalMetadata, "/demos/multimodal"],
    [embeddingsMetadata, "/demos/embeddings"],
  ])("is canonical with a matching Open Graph URL", (metadata, path) => {
    expect(metadata.alternates?.canonical).toBe(path);
    expect(metadata.openGraph?.url).toBe(path);
  });

  it("renders one card per demo project, from profile", () => {
    render(<DemosPage />);
    expect(demos.length).toBeGreaterThan(0);
    for (const demo of demos) {
      expect(screen.getByText(demo.label!)).toBeTruthy();
      expect(screen.getByText(demo.summary)).toBeTruthy();
      expect(
        screen.getByRole("link", { name: new RegExp(demo.name) }).getAttribute("href"),
      ).toBe(demo.href);
    }
  });

  it("drops the Home back-link and emits a breadcrumb", () => {
    const { container } = render(<MultimodalDemoPage />);
    expect(screen.queryByText(/Home/)).toBeNull();
    expect(container.querySelector('script[type="application/ld+json"]')?.textContent).toContain(
      "BreadcrumbList",
    );
    render(<EmbeddingsPage />);
    expect(screen.getByRole("heading", { level: 1, name: "Embedding Space Visualizer" })).toBeTruthy();
  });
});
