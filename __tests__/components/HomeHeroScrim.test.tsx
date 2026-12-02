import { readFileSync } from "node:fs";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/dynamic", () => ({ default: () => () => <canvas data-testid="field" /> }));

import HomeHero from "@/app/components/HomeHero";

const css = readFileSync("src/app/globals.css", "utf8");

describe("HomeHero text scrim", () => {
  it("renders an aria-hidden, non-interactive scrim", () => {
    const { container } = render(<HomeHero />);
    const scrim = container.querySelector(".hero-scrim");
    expect(scrim).not.toBeNull();
    expect(scrim?.getAttribute("aria-hidden")).toBe("true");
    expect(css).toMatch(/\.hero-scrim\s*\{[^}]*pointer-events:\s*none/);
  });

  it("sits after the backdrop and before the text, inside the content layer", () => {
    const { container } = render(<HomeHero />);
    const scrim = container.querySelector(".hero-scrim") as HTMLElement;
    const content = scrim.parentElement as HTMLElement;
    expect(content.contains(container.querySelector("h1"))).toBe(true);
    expect(content.firstElementChild).toBe(scrim);
    const section = content.parentElement as HTMLElement;
    expect(section.firstElementChild?.contains(container.querySelector("[data-testid=field]"))).toBe(true);
    expect(section.children[1]).toBe(content);
  });

  it("keeps the H1 server-rendered (no client boundary in HomeHero)", () => {
    const source = readFileSync("src/app/components/HomeHero.tsx", "utf8");
    expect(source).not.toMatch(/use client/);
    expect(source).toMatch(/<h1/);
  });

  it("exposes tunable tokens and feathers with a mask, using semantic colors", () => {
    expect(css).toMatch(/--hero-scrim-opacity:\s*[\d.]+/);
    expect(css).toMatch(/--hero-scrim-feather:/);
    const rule = css.match(/\.hero-scrim\s*\{[^}]*\}/)?.[0] ?? "";
    expect(rule).toMatch(/mask-image/);
    expect(rule).toContain("var(--background)");
    expect(rule).not.toMatch(/#[0-9a-f]{3,6}|zinc|rgb/i);
  });
});
