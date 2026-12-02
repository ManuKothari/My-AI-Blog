import { describe, expect, it } from "vitest";
import { estimateReadingTime, extractHeadings } from "@/lib/posts";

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

describe("extractHeadings", () => {
  it("matches rehype-slug ids for em dash and plus headings", () => {
    const ids = extractHeadings(
      [
        "## Pattern 2: RAPTOR — Recursive Abstractive Retrieval",
        "## Pattern 3: Self-RAG — Adaptive Retrieval with Self-Reflection",
        "## Training with Hugging Face + PEFT",
      ].join("\n"),
    ).map((h) => h.id);
    expect(ids).toEqual([
      "pattern-2-raptor--recursive-abstractive-retrieval",
      "pattern-3-self-rag--adaptive-retrieval-with-self-reflection",
      "training-with-hugging-face--peft",
    ]);
  });

  it("suffixes duplicate headings like github-slugger", () => {
    const ids = extractHeadings("## Setup\n\n### Setup\n\n## Setup").map(
      (h) => h.id,
    );
    expect(ids).toEqual(["setup", "setup-1", "setup-2"]);
  });

  it("ignores heading-like lines inside fenced code", () => {
    const md = [
      "## Real",
      "```bash",
      "## not a heading",
      "```",
      "~~~",
      "### also not",
      "~~~",
      "### After",
    ].join("\n");
    expect(extractHeadings(md).map((h) => h.text)).toEqual(["Real", "After"]);
  });

  it("strips inline code, emphasis, and link syntax", () => {
    const [heading] = extractHeadings(
      "## Using `useChat` with *style* and [the docs](https://example.com)",
    );
    expect(heading.text).toBe("Using useChat with style and the docs");
    expect(heading.id).toBe("using-usechat-with-style-and-the-docs");
  });

  it("records only levels two and three", () => {
    const levels = extractHeadings("# One\n## Two\n### Three\n#### Four").map(
      (h) => h.level,
    );
    expect(levels).toEqual([2, 3]);
  });
});
