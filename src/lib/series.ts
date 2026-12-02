/**
 * The two pillar series. Definitions are editorial copy; membership and order
 * always derive from post frontmatter (`series` + `seriesOrder`), so adding a
 * part never touches this file. A post naming a series without a definition
 * throws here, which fails the build instead of shipping an orphaned series.
 */
import type { PostMeta } from "@/lib/posts";

export type SeriesDefinition = {
  slug: string;
  /** Must equal the `series` frontmatter string on member posts. */
  name: string;
  /** H1 of the pillar page. */
  title: string;
  kicker: string;
  /** Meta description, 140-160 characters. */
  description: string;
  intro: string;
  audience: string;
  prerequisites: string;
  outcomes: readonly string[];
  /** Topic hub tag (see `TOPIC_HUBS`) this series links to. */
  topicTag: string;
};

export type Series = SeriesDefinition & {
  /** Parts in `seriesOrder`. */
  posts: PostMeta[];
  totalReadingTime: number;
  /** Newest `updated ?? date` across parts (ISO date). */
  lastUpdated: string;
};

export const SERIES_DEFINITIONS = [
  {
    slug: "agentic-workflows",
    name: "Agentic Workflows in Practice",
    title: "Agentic Workflows in Practice",
    kicker: "Series",
    description:
      "Six parts on building agentic workflows for production: the agent loop, context budgets, multi-agent patterns, trajectory evals, guardrails, and launch review.",
    intro:
      "A six-part path from a naive agent loop to a launch-reviewed production system. It starts with a bounded, resumable harness, then covers context budgets, multi-agent orchestration patterns, trajectory evaluation, guardrails, and the operational checks that decide whether a workflow ships. Each part isolates one failure mode, shows the fix in code, and states its cost.",
    audience:
      "Engineers who have a working agent demo and need it to survive real traffic, real tool access, and real budgets.",
    prerequisites:
      "Comfort with TypeScript or similar, and a basic understanding of tool-calling LLM APIs. No prior agent framework is required.",
    outcomes: [
      "Build an agent loop with step, token, and time bounds that can resume after a failure.",
      "Budget context deliberately, using tool-output clearing and compaction instead of hoping the window is large enough.",
      "Choose between orchestration patterns by their cost and failure behavior, not by fashion.",
      "Score agent runs on state, process, and consistency, then gate a launch with a fail-closed policy layer and a rollback plan.",
    ],
    topicTag: "agentic-workflows",
  },
  {
    slug: "production-rag",
    name: "Production RAG",
    title: "Production RAG",
    kicker: "Series",
    description:
      "Four parts on production RAG: a multimodal pipeline, advanced patterns matched to failures, an agentic retrieval loop, and LLM-judge evaluation you can trust.",
    intro:
      "A four-part path through retrieval-augmented generation as it behaves outside a demo. It builds a multimodal retrieval pipeline, matches advanced patterns to the failures they fix, turns retrieval into an agent with an explicit stop rule, and closes with evaluation using an LLM judge calibrated against human labels.",
    audience:
      "Engineers and data scientists who have a basic RAG prototype and need to make it measurable, debuggable, and cheaper to operate.",
    prerequisites:
      "Python, basic familiarity with embeddings and vector search, and an API key for the model provider used in the examples.",
    outcomes: [
      "Build an ingest, embed, index, query, and rerank pipeline for semantic image search.",
      "Pick hybrid search, reranking, grading, or corrective loops by the failure each one fixes and what it costs.",
      "Wrap retrieval in an agent that limits its own searches and knows when a fixed pipeline is the better choice.",
      "Measure faithfulness, relevance, and context precision with a judge you have calibrated against human labels.",
    ],
    topicTag: "rag",
  },
] as const satisfies readonly SeriesDefinition[];

export function seriesHref(slug: string): string {
  return `/series/${slug}`;
}

/** Unique, keyword-first `<title>` stem for a series pillar page. */
export function seriesPageTitle(series: Series): string {
  return `${series.name}: ${series.posts.length}-part series`;
}

export type TrailItem = { name: string; path: string };

/** Breadcrumb for a post: through its series pillar when it has one, else Writing. */
export function postTrail(post: PostMeta): TrailItem[] {
  const series = post.series ? getSeriesByName(post.series) : undefined;
  const self = { name: post.title, path: `/blog/${post.slug}` };
  const home = { name: "Home", path: "/" };
  return series
    ? [
        home,
        { name: "Series", path: "/series" },
        { name: series.name, path: seriesHref(series.slug) },
        self,
      ]
    : [home, { name: "Writing", path: "/blog" }, self];
}

export function getSeriesByName(name: string): SeriesDefinition | undefined {
  return SERIES_DEFINITIONS.find((s) => s.name === name);
}

const bySeriesOrder = (a: PostMeta, b: PostMeta) =>
  (a.seriesOrder ?? Number.POSITIVE_INFINITY) -
  (b.seriesOrder ?? Number.POSITIVE_INFINITY);

/** Throws unless parts are numbered 1..n and dates never decrease with order. */
function assertWellFormed(name: string, parts: PostMeta[]): void {
  parts.forEach((part, index) => {
    if (part.seriesOrder !== index + 1) {
      throw new Error(
        `Series "${name}": seriesOrder must be contiguous from 1; "${part.slug}" is ${part.seriesOrder ?? "unset"} at position ${index + 1}`,
      );
    }
    const previous = parts[index - 1];
    if (previous && part.date < previous.date) {
      throw new Error(
        `Series "${name}": date of "${part.slug}" (${part.date}) precedes part ${index} "${previous.slug}" (${previous.date})`,
      );
    }
  });
}

/**
 * Definitions that have posts, in definition order, with derived metadata.
 * Throws for a post whose `series` has no definition.
 */
export function getAllSeries(posts: PostMeta[]): Series[] {
  const known = new Set<string>(SERIES_DEFINITIONS.map((s) => s.name));
  for (const post of posts) {
    if (post.series && !known.has(post.series)) {
      throw new Error(
        `Post "${post.slug}" belongs to series "${post.series}", which has no definition in src/lib/series.ts`,
      );
    }
  }
  return SERIES_DEFINITIONS.flatMap((definition) => {
    const parts = posts
      .filter((p) => p.series === definition.name)
      .sort(bySeriesOrder);
    if (parts.length === 0) return [];
    assertWellFormed(definition.name, parts);
    return [
      {
        ...definition,
        posts: parts,
        totalReadingTime: parts.reduce((sum, p) => sum + p.readingTime, 0),
        lastUpdated: parts.map((p) => p.updated ?? p.date).sort().at(-1)!,
      },
    ];
  });
}

export function getSeries(slug: string, posts: PostMeta[]): Series | undefined {
  return getAllSeries(posts).find((s) => s.slug === slug);
}

export function seriesPosts(slug: string, posts: PostMeta[]): PostMeta[] {
  return getSeries(slug, posts)?.posts ?? [];
}
