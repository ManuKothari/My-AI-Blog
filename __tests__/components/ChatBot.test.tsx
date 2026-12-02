import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("@/app/components/ChatPanel", () => ({
  default: ({ open }: { open: boolean }) => (
    <div role="dialog" aria-label="stub panel" hidden={!open} />
  ),
}));

import ChatBot from "@/app/components/ChatBot";

describe("ChatBot launcher", () => {
  it("does not mount the panel until first opened", () => {
    render(<ChatBot />);
    expect(screen.queryByRole("dialog", { hidden: true })).toBeNull();
  });

  it("opens the panel lazily and reflects state in aria-expanded", async () => {
    render(<ChatBot />);
    const launcher = screen.getByRole("button", { name: "Ask Manu's AI" });
    expect(launcher.getAttribute("aria-expanded")).toBe("false");

    fireEvent.click(launcher);

    expect(await screen.findByRole("dialog", { name: "stub panel" })).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Close chat" }).getAttribute("aria-expanded"),
    ).toBe("true");
  });

  it("keeps the panel mounted but hidden after closing, preserving the conversation", async () => {
    render(<ChatBot />);
    fireEvent.click(screen.getByRole("button", { name: "Ask Manu's AI" }));
    await screen.findByRole("dialog", { name: "stub panel" });

    fireEvent.click(screen.getByRole("button", { name: "Close chat" }));

    expect(screen.queryByRole("dialog")).toBeNull();
    const panel = document.querySelector('[aria-label="stub panel"]');
    expect(panel).not.toBeNull();
    expect((panel as HTMLElement).hidden).toBe(true);
  });
});
