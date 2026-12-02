import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import ErrorPage from "@/app/error";
import NotFound from "@/app/not-found";

describe("not-found page", () => {
  it("shows the terminal block and navigation links", () => {
    render(<NotFound />);
    expect(screen.getByText(/cd: no such file or directory/)).toBeTruthy();
    expect(screen.getByRole("link", { name: /Writing/ }).getAttribute("href")).toBe("/blog");
    expect(screen.getByRole("link", { name: /Topics/ }).getAttribute("href")).toBe("/blog/tags");
    expect(screen.getByRole("link", { name: /Projects/ }).getAttribute("href")).toBe("/projects");
    expect(screen.getByText(/Press/)).toBeTruthy();
  });
});

describe("error page", () => {
  it("retries through unstable_retry", () => {
    const retry = vi.fn();
    render(<ErrorPage error={new Error("boom")} unstable_retry={retry} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("shows the digest only when present", () => {
    const withDigest = Object.assign(new Error("boom"), { digest: "abc123" });
    const { unmount } = render(<ErrorPage error={withDigest} unstable_retry={() => {}} />);
    expect(screen.getByText(/abc123/)).toBeTruthy();
    unmount();
    render(<ErrorPage error={new Error("boom")} unstable_retry={() => {}} />);
    expect(screen.queryByText(/digest/i)).toBeNull();
  });
});
