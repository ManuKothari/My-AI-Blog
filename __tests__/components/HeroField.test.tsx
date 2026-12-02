import { act, cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("next-themes", () => ({
  useTheme: () => ({ resolvedTheme: "light" }),
}));

import HeroField from "@/app/components/HeroField";

type Listener = (event: { matches: boolean }) => void;

const harness = vi.hoisted(() => ({
  frames: new Map<number, FrameRequestCallback>(),
  nextId: 1,
}));

let drawImage: ReturnType<typeof vi.fn>;
let mediaMatches: Record<string, boolean>;
let mediaListeners: Record<string, Listener[]>;
let intersectionCallback: IntersectionObserverCallback | null;
let hasContext: boolean;

function flushFrames(time: number) {
  const pending = [...harness.frames.entries()];
  harness.frames.clear();
  for (const [, callback] of pending) callback(time);
}

function setVisibility(state: "visible" | "hidden") {
  Object.defineProperty(document, "visibilityState", {
    configurable: true,
    get: () => state,
  });
  document.dispatchEvent(new Event("visibilitychange"));
}

function fireIntersection(isIntersecting: boolean) {
  intersectionCallback?.(
    [{ isIntersecting } as IntersectionObserverEntry],
    {} as IntersectionObserver,
  );
}

beforeEach(() => {
  harness.frames.clear();
  harness.nextId = 1;
  drawImage = vi.fn();
  hasContext = true;
  mediaMatches = {};
  mediaListeners = {};
  intersectionCallback = null;

  const context = {
    clearRect: vi.fn(),
    drawImage,
    fillText: vi.fn(),
    setTransform: vi.fn(),
    fillStyle: "",
    font: "",
    textAlign: "",
    textBaseline: "",
    globalAlpha: 1,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(
    (() => (hasContext ? context : null)) as never,
  );

  vi.stubGlobal("requestAnimationFrame", (callback: FrameRequestCallback) => {
    const id = harness.nextId++;
    harness.frames.set(id, callback);
    return id;
  });
  vi.stubGlobal("cancelAnimationFrame", (id: number) => {
    harness.frames.delete(id);
  });
  vi.stubGlobal("requestIdleCallback", (callback: () => void) => {
    callback();
    return 1;
  });
  vi.stubGlobal("cancelIdleCallback", () => {});

  vi.stubGlobal(
    "matchMedia",
    (query: string) => ({
      get matches() {
        return mediaMatches[query] ?? false;
      },
      media: query,
      addEventListener: (_: string, listener: Listener) => {
        (mediaListeners[query] ??= []).push(listener);
      },
      removeEventListener: (_: string, listener: Listener) => {
        mediaListeners[query] = (mediaListeners[query] ?? []).filter((l) => l !== listener);
      },
    }),
  );

  vi.stubGlobal(
    "ResizeObserver",
    class {
      constructor(private callback: ResizeObserverCallback) {}
      observe() {
        this.callback(
          [{ contentRect: { width: 640, height: 320 } } as ResizeObserverEntry],
          this as unknown as ResizeObserver,
        );
      }
      disconnect() {}
    },
  );
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(callback: IntersectionObserverCallback) {
        intersectionCallback = callback;
      }
      observe() {
        fireIntersection(true);
      }
      disconnect() {}
    },
  );
  setVisibility("visible");
});

afterEach(() => {
  // Unmount while the stubs are still installed; cleanup needs cancelIdleCallback.
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe("HeroField", () => {
  it("reduced motion draws a single frame without scheduling animation frames", () => {
    mediaMatches["(prefers-reduced-motion: reduce)"] = true;
    render(<HeroField />);

    expect(drawImage).toHaveBeenCalled();
    expect(harness.frames.size).toBe(0);
  });

  it("animate mode schedules frames and cancels them on unmount", () => {
    const { unmount } = render(<HeroField />);
    expect(harness.frames.size).toBe(1);

    const before = drawImage.mock.calls.length;
    flushFrames(1000);
    expect(drawImage.mock.calls.length).toBeGreaterThan(before);
    expect(harness.frames.size).toBe(1);

    unmount();
    expect(harness.frames.size).toBe(0);
  });

  it("a missing 2D context renders nothing without throwing", () => {
    hasContext = false;

    expect(() => render(<HeroField />)).not.toThrow();
    expect(drawImage).not.toHaveBeenCalled();
    expect(harness.frames.size).toBe(0);
  });

  it("leaving the viewport cancels the loop and re-entering resumes it", () => {
    render(<HeroField />);
    expect(harness.frames.size).toBe(1);

    act(() => fireIntersection(false));
    expect(harness.frames.size).toBe(0);

    act(() => fireIntersection(true));
    expect(harness.frames.size).toBe(1);
  });

  it("a hidden tab cancels the loop and a visible tab resumes it", () => {
    render(<HeroField />);

    act(() => setVisibility("hidden"));
    expect(harness.frames.size).toBe(0);

    act(() => setVisibility("visible"));
    expect(harness.frames.size).toBe(1);
  });

  it("switching to reduced motion draws one more frame and then stops", () => {
    render(<HeroField />);
    flushFrames(1000);

    const before = drawImage.mock.calls.length;
    act(() => {
      mediaMatches["(prefers-reduced-motion: reduce)"] = true;
      for (const listener of mediaListeners["(prefers-reduced-motion: reduce)"] ?? []) {
        listener({ matches: true });
      }
    });
    const afterSwitch = drawImage.mock.calls.length;

    expect(afterSwitch).toBeGreaterThan(before);
    expect(harness.frames.size).toBe(0);

    flushFrames(5000);
    expect(drawImage.mock.calls.length).toBe(afterSwitch);
    expect(harness.frames.size).toBe(0);
  });
});
