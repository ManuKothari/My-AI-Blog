import { fireEvent, render, screen } from "@testing-library/react";
import type { ComponentType } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { siteConfig } from "@/lib/site";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  setTheme: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light", setTheme: mocks.setTheme }),
}));

const INDEX = [
  {
    slug: "evaluating-rag-gemini-judge",
    title: "Evaluating RAG with a Gemini Judge",
    description: "Scoring retrieval quality.",
    tags: ["rag"],
    date: "2026-05-20",
  },
];

let CommandPalette: ComponentType;
const fetchMock = vi.fn();

function okIndex() {
  return Promise.resolve({ ok: true, json: () => Promise.resolve(INDEX) });
}

function openWithShortcut() {
  fireEvent.keyDown(window, { key: "k", metaKey: true });
}

beforeEach(async () => {
  vi.resetModules();
  mocks.push.mockReset();
  mocks.setTheme.mockReset();
  fetchMock.mockReset();
  fetchMock.mockImplementation(okIndex);
  vi.stubGlobal("fetch", fetchMock);
  CommandPalette = (await import("@/app/components/CommandPalette")).default;
});

describe("CommandPalette", () => {
  it("Cmd+K opens the dialog and focuses the input", () => {
    render(<CommandPalette />);
    openWithShortcut();

    const dialog = screen.getByRole("dialog", { name: "Command palette" });
    expect(dialog.hasAttribute("open")).toBe(true);
    expect(document.activeElement).toBe(screen.getByRole("combobox"));
  });

  it("typing a post title and pressing Enter navigates to the post", async () => {
    render(<CommandPalette />);
    openWithShortcut();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "gemini judge" } });
    await screen.findByRole("option", { name: /Evaluating RAG/ });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mocks.push).toHaveBeenCalledWith("/blog/evaluating-rag-gemini-judge");
  });

  it("Escape closes the dialog", () => {
    render(<CommandPalette />);
    openWithShortcut();
    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });

    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("slash typed inside an input does not open the palette", () => {
    render(
      <>
        <CommandPalette />
        <input aria-label="elsewhere" />
      </>,
    );
    fireEvent.keyDown(screen.getByLabelText("elsewhere"), { key: "/" });
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.keyDown(document.body, { key: "/" });
    expect(screen.getByRole("dialog")).toBeTruthy();
  });

  it("a failed index fetch still lists Navigation and Actions and shows Article search unavailable", async () => {
    fetchMock.mockImplementation(() => Promise.reject(new Error("offline")));
    render(<CommandPalette />);
    openWithShortcut();

    await screen.findByText("Article search unavailable");
    expect(screen.getByRole("option", { name: /Writing/ })).toBeTruthy();
    expect(screen.getByRole("option", { name: /GitHub/ })).toBeTruthy();
  });

  it("reopening after a failed fetch retries and then lists articles", async () => {
    fetchMock.mockImplementationOnce(() => Promise.reject(new Error("offline")));
    render(<CommandPalette />);
    openWithShortcut();
    await screen.findByText("Article search unavailable");

    fireEvent.keyDown(screen.getByRole("combobox"), { key: "Escape" });
    openWithShortcut();

    await screen.findByRole("option", { name: /Evaluating RAG/ });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(screen.queryByText("Article search unavailable")).toBeNull();
  });

  it("a rejected clipboard write shows the copy failure status", async () => {
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: vi.fn(() => Promise.reject(new Error("denied"))) },
    });
    render(<CommandPalette />);
    openWithShortcut();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "copy link" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect((await screen.findByRole("status")).textContent).toBe(
      "Couldn't copy link",
    );
  });

  it("a successful clipboard write shows the Link copied status", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<CommandPalette />);
    openWithShortcut();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "copy link" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect((await screen.findByRole("status")).textContent).toBe("Link copied");
    expect(writeText).toHaveBeenCalledWith(location.href);
  });

  it("Toggle theme flips the resolved theme and closes the dialog", () => {
    render(<CommandPalette />);
    openWithShortcut();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "toggle theme" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(mocks.setTheme).toHaveBeenCalledWith("dark");
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("an external command opens a noopener tab and does not push a route", () => {
    const open = vi.spyOn(window, "open").mockImplementation(() => null);
    render(<CommandPalette />);
    openWithShortcut();
    const input = screen.getByRole("combobox");

    fireEvent.change(input, { target: { value: "github" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(open).toHaveBeenCalledWith(
      siteConfig.socials.github,
      "_blank",
      "noopener",
    );
    expect(mocks.push).not.toHaveBeenCalled();
    expect(screen.queryByRole("dialog")).toBeNull();
    open.mockRestore();
  });
});
