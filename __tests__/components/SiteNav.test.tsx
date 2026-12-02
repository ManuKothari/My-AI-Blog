import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const navigation = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({
  usePathname: () => navigation.pathname,
}));

import SiteNav, { isActivePath } from "@/app/components/SiteNav";

describe("isActivePath", () => {
  it.each([
    ["/blog", "/blog", true],
    ["/blog/some-post", "/blog", true],
    ["/blog/tags/rag", "/blog", true],
    ["/blogging", "/blog", false],
    ["/", "/blog", false],
    ["/", "/", true],
    ["/about", "/", false],
    ["/blog", "/about", false],
  ])("pathname %s against href %s is %s", (pathname, href, expected) => {
    expect(isActivePath(pathname, href)).toBe(expected);
  });
});

describe("SiteNav menu", () => {
  beforeEach(() => {
    navigation.pathname = "/";
  });

  it("menu button toggles aria-expanded", () => {
    render(<SiteNav />);
    const button = screen.getByRole("button", { name: /menu/i });
    expect(button.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const controlled = document.getElementById(
      button.getAttribute("aria-controls") ?? "",
    );
    expect(controlled).not.toBeNull();

    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("Escape closes the open menu", () => {
    render(<SiteNav />);
    const button = screen.getByRole("button", { name: /menu/i });
    fireEvent.click(button);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("activating a link closes the menu", () => {
    render(<SiteNav />);
    const button = screen.getByRole("button", { name: /menu/i });
    fireEvent.click(button);

    const menu = document.getElementById(
      button.getAttribute("aria-controls") ?? "",
    ) as HTMLElement;
    fireEvent.click(within(menu).getByRole("link", { name: "Projects" }));
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("a route change closes the open menu", () => {
    const { rerender } = render(<SiteNav />);
    const button = screen.getByRole("button", { name: /menu/i });
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");

    navigation.pathname = "/about";
    rerender(<SiteNav />);
    expect(button.getAttribute("aria-expanded")).toBe("false");
  });

  it("lists Series between Writing and Projects and marks it on series pages", () => {
    navigation.pathname = "/series/production-rag";
    render(<SiteNav />);
    const desktop = screen.getByRole("navigation", { name: "Primary" });
    const labels = within(desktop).getAllByRole("link").map((a) => a.textContent);
    expect(labels.slice(0, 3)).toEqual(["Writing", "Series", "Projects"]);
    expect(
      within(desktop).getByRole("link", { name: "Series" }).getAttribute("aria-current"),
    ).toBe("page");
  });

  it("marks the current section with aria-current", () => {
    navigation.pathname = "/blog/some-post";
    render(<SiteNav />);
    const desktop = screen.getByRole("navigation", { name: "Primary" });
    expect(
      within(desktop).getByRole("link", { name: "Writing" }).getAttribute("aria-current"),
    ).toBe("page");
    expect(
      within(desktop).getByRole("link", { name: "About" }).getAttribute("aria-current"),
    ).toBeNull();
  });
});
