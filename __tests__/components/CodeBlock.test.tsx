import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import CodeBlock, { extractCodeText } from "@/app/components/CodeBlock";

let writeText: ReturnType<typeof vi.fn>;

function renderBlock() {
  return render(
    <CodeBlock data-language="python">
      <code data-language="python">
        <span data-line="">{"def add(a, b):"}</span>
        <span data-line="">{"    return a + b"}</span>
        <span data-line="">{""}</span>
      </code>
    </CodeBlock>,
  );
}

async function clickCopy() {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name: "Copy code" }));
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  writeText = vi.fn(() => Promise.resolve());
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText },
  });
});

afterEach(() => {
  vi.useRealTimers();
});

describe("CodeBlock", () => {
  it("copy writes the exact multi-line code from data-line spans", async () => {
    renderBlock();
    await clickCopy();

    expect(writeText).toHaveBeenCalledWith("def add(a, b):\n    return a + b");
    expect(screen.getByText("python")).toBeTruthy();
  });

  it("copy shows Copied and resets after two seconds", async () => {
    renderBlock();
    await clickCopy();
    expect(screen.getByRole("button", { name: "Copy code" }).textContent).toBe("Copied");

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(screen.getByRole("button", { name: "Copy code" }).textContent).toBe("Copy");
  });

  it("a rejected clipboard write shows the failure state", async () => {
    writeText.mockImplementation(() => Promise.reject(new Error("denied")));
    renderBlock();
    await clickCopy();

    expect(screen.getByRole("button", { name: "Copy code" }).textContent).toBe("Copy failed");
  });
});

describe("extractCodeText", () => {
  it("falls back to textContent without line markers", () => {
    const pre = document.createElement("pre");
    pre.innerHTML = "<code>one\ntwo\n</code>";

    expect(extractCodeText(pre)).toBe("one\ntwo");
  });
});
