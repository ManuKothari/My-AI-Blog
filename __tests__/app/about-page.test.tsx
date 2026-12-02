import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import AboutPage, { metadata } from "@/app/about/page";
import { siteConfig } from "@/lib/site";

const PARITY = [
  "4.0/4.0",
  "9.96/10.0",
  "University Gold Medalist",
  "IFF",
  "6,000 employees",
  "16,000 students",
  "App.Ly Hackathon by SAP Labs",
  "Oct 2021",
  "Jun 2019",
  "Jul 2016",
  "0.67 to 0.82",
  "13%",
  "1.7% to 0.2%",
  "38-point",
  "Gies College of Business",
  "rag-eval",
  "Apple Intelligence",
];

describe("about page", () => {
  it("is canonical with matching Open Graph URL", () => {
    expect(metadata.alternates?.canonical).toBe("/about");
    expect(metadata.openGraph?.url).toBe("/about");
  });

  it("keeps every fact from the original page", async () => {
    const { container } = render(await AboutPage());
    const text = container.textContent ?? "";
    for (const needle of PARITY) expect(text, needle).toContain(needle);
  });

  it("uses the clean avatar and emits ProfilePage JSON-LD", async () => {
    const { container } = render(await AboutPage());
    const img = container.querySelector("img");
    expect(decodeURIComponent(img?.getAttribute("src") ?? "")).toContain(
      siteConfig.avatar,
    );
    const ld = container.querySelector('script[type="application/ld+json"]');
    expect(ld?.textContent).toContain("ProfilePage");
  });

  it("lists the four newest posts as selected writing", async () => {
    const { container } = render(await AboutPage());
    const section = container.querySelector('section[aria-labelledby="writing"]');
    expect(section?.querySelectorAll("li").length).toBe(4);
  });
});
