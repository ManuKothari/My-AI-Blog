import { describe, expect, it, vi } from "vitest";
import {
  estimateReadingTime,
  extractHeadings,
  formatPostDate,
  loadPostMeta,
  parsePost,
} from "@/lib/posts";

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

const fm = (lines: string[], body = "Body text here.") =>
  `---\n${lines.join("\n")}\n---\n\n${body}\n`;

const VALID = [
  'title: "A Title"',
  'description: "A description."',
  'date: "2026-05-20"',
  'tags: ["RAG"]',
];

describe("parsePost", () => {
  it("prefers the filename slug over a frontmatter slug", () => {
    const post = parsePost("real-slug", fm([...VALID, 'slug: "other"']));
    expect(post.slug).toBe("real-slug");
  });


  it("reads optional updated, series, and seriesOrder", () => {
    const post = parsePost(
      "a-post",
      fm([
        ...VALID,
        "updated: 2026-06-01",
        'series: "Production RAG"',
        "seriesOrder: 2",
      ]),
    );
    expect(post.updated).toBe("2026-06-01");
    expect(post.series).toBe("Production RAG");
    expect(post.seriesOrder).toBe(2);
  });

  it("normalizes an unquoted YAML date to its UTC calendar date", () => {
    const post = parsePost(
      "a-post",
      fm([...VALID.slice(0, 2), "date: 2026-05-20", VALID[3]]),
    );
    expect(post.date).toBe("2026-05-20");
  });

  it.each([
    ["missing title", ['description: "D"', 'date: "2026-05-20"'], "title"],
    [
      "empty description",
      ['title: "T"', 'description: ""', 'date: "2026-05-20"'],
      "description",
    ],
    [
      "unparseable date",
      ['title: "T"', 'description: "D"', 'date: "soon"'],
      "date",
    ],
    [
      "impossible date",
      ['title: "T"', 'description: "D"', 'date: "2026-02-31"'],
      "date",
    ],
    ["updated 2026-13-45", [...VALID, 'updated: "2026-13-45"'], "updated"],
    ["updated May 2026", [...VALID, 'updated: "May 2026"'], "updated"],
    ["seriesOrder 0", [...VALID, "seriesOrder: 0"], "seriesOrder"],
    ["seriesOrder -1", [...VALID, "seriesOrder: -1"], "seriesOrder"],
    ["seriesOrder 1.5", [...VALID, "seriesOrder: 1.5"], "seriesOrder"],
    ['seriesOrder "2"', [...VALID, 'seriesOrder: "2"'], "seriesOrder"],
    [
      "missing tags",
      ['title: "T"', 'description: "D"', 'date: "2026-05-20"'],
      "tags",
    ],
    ["tags as a string", [...VALID.slice(0, 3), 'tags: "RAG"'], "tags"],
    ["tags with a number", [...VALID.slice(0, 3), 'tags: ["RAG", 3]'], "tags"],
    ["tags with an empty entry", [...VALID.slice(0, 3), 'tags: ["RAG", ""]'], "tags"],
  ])("rejects invalid frontmatter: %s", (_label, lines, field) => {
    expect(() => parsePost("bad-post", fm(lines))).toThrowError(
      new RegExp(`bad-post.*${field}|${field}.*bad-post`),
    );
  });

  it("word count excludes fenced code blocks", () => {
    const body = "one two three\n\n```ts\nconst a = 1; more words here\n```\n";
    expect(parsePost("a-post", fm(VALID, body)).wordCount).toBe(3);
  });

  it("counts prose between a code-string `---` and a later table separator", () => {
    const body = [
      "intro words",
      "",
      "```py",
      'sep = "---"',
      "```",
      "",
      "kept prose one two three four five",
      "",
      "| a | b |",
      "|---|---|",
      "| c | d |",
    ].join("\n");
    // intro words (2) + kept prose... (7) + table cells a b c d (4)
    expect(parsePost("a-post", fm(VALID, body)).wordCount).toBe(13);
  });
});

describe("formatPostDate", () => {
  it("renders the calendar date in UTC", () => {
    expect(formatPostDate("2026-05-20")).toBe("May 20, 2026");
    expect(formatPostDate("2026-01-01")).toBe("January 1, 2026");
  });
});

describe("loadPostMeta", () => {
  const source = async () => fm(VALID);

  it.each(["../secrets", "Bad Slug"])(
    "returns null for invalid slug %j without reading",
    async (slug) => {
      const read = vi.fn(source);
      expect(await loadPostMeta(slug, read)).toBeNull();
      expect(read).not.toHaveBeenCalled();
    },
  );

  it("returns null when the file is missing", async () => {
    const read = async () => {
      throw Object.assign(new Error("missing"), { code: "ENOENT" });
    };
    expect(await loadPostMeta("gone", read)).toBeNull();
  });

  it("propagates other read errors", async () => {
    const read = async () => {
      throw Object.assign(new Error("denied"), { code: "EACCES" });
    };
    await expect(loadPostMeta("locked", read)).rejects.toThrow("denied");
  });

  it("rejects bad frontmatter, naming the slug and the field", async () => {
    const read = async () => fm(['description: "D"', 'date: "2026-05-20"']);
    await expect(loadPostMeta("broken-post", read)).rejects.toThrow(
      /broken-post.*title|title.*broken-post/,
    );
  });

  it("returns parsed metadata for a valid post", async () => {
    expect((await loadPostMeta("ok-post", source))?.slug).toBe("ok-post");
  });
});
