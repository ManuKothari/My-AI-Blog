import { describe, expect, it } from "vitest";
import { estimateReadingTime } from "@/lib/posts";

describe("estimateReadingTime", () => {
  it.each([
    [0, 1],
    [1, 1],
    [200, 1],
    [201, 2],
    [1000, 5],
  ])(
    "rounds up at 200 words per minute with a one-minute floor (%i words -> %i min)",
    (words, minutes) => {
      expect(estimateReadingTime(words)).toBe(minutes);
    },
  );
});
