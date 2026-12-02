import { describe, expect, it } from "vitest";
import {
  buildCommands,
  isTypingTarget,
  moveSelection,
  rankCommands,
  shortcutLabel,
  type Command,
  type SearchIndexEntry,
} from "@/lib/command-palette";
import { TOPIC_HUBS, tagHref } from "@/lib/topics";

const posts: SearchIndexEntry[] = [
  {
    slug: "evaluating-rag-gemini-judge",
    title: "Evaluating RAG with a Gemini Judge",
    description: "Scoring retrieval quality at scale.",
    tags: ["RAG", "Evaluation"],
    date: "2026-05-20",
  },
  {
    slug: "agentic-rag-google-adk",
    title: "Agentic RAG with Google ADK",
    description: "Tool-using retrieval loops.",
    tags: ["Agents", "Google ADK"],
    date: "2026-03-01",
  },
  {
    slug: "fine-tuning-notes",
    title: "Fine-tuning Notes",
    description: "A résumé of what worked with adapters.",
    tags: ["Fine-tuning"],
    date: "2026-01-10",
  },
];

function titles(commands: Command[]): string[] {
  return commands.map((c) => c.title);
}

describe("buildCommands", () => {
  it("maps posts to article commands with tag keywords", () => {
    const commands = buildCommands({ posts });
    const article = commands.find((c) => c.id === "post:agentic-rag-google-adk");

    expect(article).toMatchObject({
      group: "Articles",
      title: "Agentic RAG with Google ADK",
      subtitle: "Tool-using retrieval loops.",
      keywords: ["Agents", "Google ADK"],
      href: "/blog/agentic-rag-google-adk",
      date: "2026-03-01",
    });
    expect(commands.filter((c) => c.group === "Articles")).toHaveLength(3);
  });

  it("offers the series index, both series, and every topic hub as navigation", () => {
    const nav = buildCommands({ posts: [] }).filter((c) => c.group === "Navigation");
    const hrefs = nav.map((c) => c.href);
    expect(hrefs).toContain("/series");
    expect(hrefs).toContain("/series/agentic-workflows");
    expect(hrefs).toContain("/series/production-rag");
    for (const hub of TOPIC_HUBS) expect(hrefs).toContain(tagHref(hub.tag));
    expect(new Set(nav.map((c) => c.id)).size).toBe(nav.length);
  });

  it("finds a series by name", () => {
    const ranked = rankCommands("production rag", buildCommands({ posts: [] }));
    expect(ranked[0].href).toBe("/series/production-rag");
  });

  it("includes navigation and the theme and copy-link actions", () => {
    const commands = buildCommands({ posts: [] });

    expect(commands.find((c) => c.title === "Home")?.href).toBe("/");
    expect(commands.some((c) => c.href === "/blog")).toBe(true);
    expect(commands.some((c) => c.action === "toggle-theme")).toBe(true);
    expect(commands.some((c) => c.action === "copy-link")).toBe(true);
  });
});

describe("rankCommands", () => {
  const commands = buildCommands({ posts });

  it("returns navigation, actions, and newest articles for an empty query", () => {
    const ranked = rankCommands("   ", commands);
    const groups = ranked.map((c) => c.group);
    const lastNavigation = groups.lastIndexOf("Navigation");
    const firstAction = groups.indexOf("Actions");

    expect(groups.indexOf("Navigation")).toBe(0);
    expect(lastNavigation).toBeLessThan(firstAction);
    expect(groups.indexOf("Articles")).toBeGreaterThan(groups.lastIndexOf("Actions"));
    expect(titles(ranked.filter((c) => c.group === "Articles"))).toEqual([
      "Evaluating RAG with a Gemini Judge",
      "Agentic RAG with Google ADK",
      "Fine-tuning Notes",
    ]);
  });

  it("limits the empty-query article list to the five newest", () => {
    const many: SearchIndexEntry[] = Array.from({ length: 8 }, (_, i) => ({
      slug: `post-${i}`,
      title: `Post ${i}`,
      description: "d",
      tags: [],
      date: `2026-01-0${i + 1}`,
    }));
    const ranked = rankCommands("", buildCommands({ posts: many }));
    const articles = ranked.filter((c) => c.group === "Articles");

    expect(articles).toHaveLength(5);
    expect(articles[0].title).toBe("Post 7");
  });

  it.each([
    ["title prefix beats title substring", "agentic rag", "Agentic RAG with Google ADK"],
    ["word start beats mid-word substring", "judge", "Evaluating RAG with a Gemini Judge"],
  ])("ranks title prefix above substring and keyword matches: %s", (_label, query, first) => {
    expect(rankCommands(query, commands)[0].title).toBe(first);
  });

  it("ranks title prefix above substring and keyword matches", () => {
    const set: Command[] = [
      { id: "kw", group: "Articles", title: "Zeta", keywords: ["alpha"] },
      { id: "sub", group: "Articles", title: "Beta alpha", subtitle: "x" },
      { id: "mid", group: "Articles", title: "Zalphaz" },
      { id: "sd", group: "Articles", title: "Omega", subtitle: "about alpha" },
      { id: "pre", group: "Articles", title: "Alpha one" },
    ];

    expect(rankCommands("alpha", set).map((c) => c.id)).toEqual([
      "pre",
      "sub",
      "mid",
      "kw",
      "sd",
    ]);
  });

  it("requires every term to match", () => {
    expect(titles(rankCommands("rag judge", commands))).toEqual([
      "Evaluating RAG with a Gemini Judge",
    ]);
    expect(rankCommands("rag zebra", commands)).toEqual([]);
  });

  it("ignores case and diacritics", () => {
    expect(titles(rankCommands("RESUME", commands))).toEqual(["Fine-tuning Notes"]);
    expect(titles(rankCommands("résumé", commands))).toEqual(["Fine-tuning Notes"]);
  });

  it("breaks ties by group then recency", () => {
    const set: Command[] = [
      { id: "a", group: "Actions", title: "Tie" },
      { id: "o", group: "Articles", title: "Tie", date: "2026-01-01" },
      { id: "n", group: "Articles", title: "Tie", date: "2026-06-01" },
      { id: "v", group: "Navigation", title: "Tie" },
    ];

    expect(rankCommands("tie", set).map((c) => c.id)).toEqual(["v", "n", "o", "a"]);
  });
});

describe("moveSelection", () => {
  it.each([
    [0, 1, 3, 1],
    [2, 1, 3, 0],
    [0, -1, 3, 2],
    [1, -1, 3, 0],
  ])("wraps in both directions (%i %i of %i -> %i)", (current, delta, length, expected) => {
    expect(moveSelection(current, delta, length)).toBe(expected);
  });

  it("returns minus one for an empty list", () => {
    expect(moveSelection(0, 1, 0)).toBe(-1);
  });
});

describe("isTypingTarget", () => {
  it("detects inputs, textareas, and contenteditable", () => {
    const input = document.createElement("input");
    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    const textarea = document.createElement("textarea");
    const select = document.createElement("select");
    const editable = document.createElement("div");
    editable.setAttribute("contenteditable", "true");
    const button = document.createElement("button");

    expect(isTypingTarget(input)).toBe(true);
    expect(isTypingTarget(textarea)).toBe(true);
    expect(isTypingTarget(select)).toBe(true);
    expect(isTypingTarget(editable)).toBe(true);
    expect(isTypingTarget(checkbox)).toBe(false);
    expect(isTypingTarget(button)).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});

describe("shortcutLabel", () => {
  it.each([
    ["MacIntel", "⌘K"],
    ["iPhone", "⌘K"],
    ["iPad", "⌘K"],
    ["Win32", "Ctrl K"],
    ["Linux x86_64", "Ctrl K"],
    ["", "Ctrl K"],
  ])("distinguishes Apple platforms (%s)", (platform, label) => {
    expect(shortcutLabel(platform)).toBe(label);
  });
});
