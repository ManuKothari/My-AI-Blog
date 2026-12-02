import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import MultimodalDemo from "@/app/demos/multimodal/MultimodalDemo";
import { ANALYZE_MAX_IMAGE_BYTES } from "@/lib/request-body";

function imageFile(size: number) {
  const file = new File(["x"], "pic.png", { type: "image/png" });
  Object.defineProperty(file, "size", { value: size });
  return file;
}

function selectImage(file: File) {
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  fireEvent.change(input, { target: { files: [file] } });
}

afterEach(() => vi.unstubAllGlobals());

describe("MultimodalDemo upload limit", () => {
  it("rejects a file over the server-derived raw limit before reading it", () => {
    render(<MultimodalDemo />);
    selectImage(imageFile(ANALYZE_MAX_IMAGE_BYTES + 1));

    expect(screen.getByText("Image must be under 3 MB.")).toBeTruthy();
    expect(document.querySelector("img")).toBeNull();
  });

  it("accepts a file exactly at the limit", async () => {
    render(<MultimodalDemo />);
    selectImage(imageFile(ANALYZE_MAX_IMAGE_BYTES));

    await waitFor(() => expect(document.querySelector("img")).not.toBeNull());
  });

  it("shows the size message when the server answers 413", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.resolve(new Response("too large", { status: 413 }))),
    );
    render(<MultimodalDemo />);
    selectImage(imageFile(10));
    fireEvent.click(await screen.findByRole("button", { name: /analyze/i }));

    expect(await screen.findByText("Image must be under 3 MB.")).toBeTruthy();
  });
});
