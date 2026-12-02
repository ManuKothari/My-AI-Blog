import type { PostMeta } from "@/lib/posts";

export type TopicHub = {
  tag: string;
  title: string;
  kicker: string;
  intro: string;
  /** Post slugs, in suggested reading order. */
  startHere: readonly string[];
};

/** Curated hubs layered over the matching `/blog/tags/<tag>` pages. */
export const TOPIC_HUBS = [
  {
    tag: "rag",
    title: "Retrieval-Augmented Generation",
    kicker: "Topic hub",
    intro:
      "How to ground model output in retrieved evidence, from a multimodal image-search pipeline to hybrid retrieval, re-ranking, and agentic loops that decide what to retrieve. The four posts form the Production RAG series and read best in order.",
    startHere: [
      "multimodal-rag-gemini",
      "advanced-rag-patterns-production",
      "agentic-rag-google-adk",
      "evaluating-rag-gemini-judge",
    ],
  },
  {
    tag: "agentic-workflows",
    title: "Agentic Workflows",
    kicker: "Topic hub",
    intro:
      "How to build agentic workflows that survive production: the loop and its harness, context engineering, multi-agent orchestration, trajectory evaluation, guardrails, and shipping. The six posts form the Agentic Workflows in Practice series and read best in order.",
    startHere: [
      "anatomy-of-an-agentic-workflow",
      "context-engineering-for-long-running-agents",
      "orchestrating-multi-agent-workflows",
      "evaluating-agent-trajectories",
      "guardrails-and-safe-autonomy-for-agents",
      "shipping-agentic-workflows-to-production",
    ],
  },
  {
    tag: "agents",
    title: "Agentic AI",
    kicker: "Topic hub",
    intro:
      "Multi-step systems that reason about which tools to call. One post compares Google ADK, LangGraph, CrewAI, and the Vercel AI SDK; another builds a retrieval agent with tool-based orchestration.",
    startHere: ["agentic-ai-stack-frameworks", "agentic-rag-google-adk"],
  },
  {
    tag: "evaluation",
    title: "LLM and RAG Evaluation",
    kicker: "Topic hub",
    intro:
      "Measuring whether a RAG system is faithful, relevant, and precise, using Gemini 2.5 Pro as an automated judge and the RAGAS methodology. The companion rag-eval package carries the same approach into code.",
    startHere: ["evaluating-rag-gemini-judge"],
  },
  {
    tag: "gemini",
    title: "Building with Gemini",
    kicker: "Topic hub",
    intro:
      "Practical builds on Gemini 2.5: multimodal embeddings for semantic photo retrieval, an agent on Google ADK, and an LLM-as-judge evaluation harness.",
    startHere: [
      "multimodal-rag-gemini",
      "agentic-rag-google-adk",
      "evaluating-rag-gemini-judge",
    ],
  },
] as const satisfies readonly TopicHub[];

/** The codebase's single tag normalizer: trimmed lowercase, spaces retained. */
export function normalizeTag(tag: string): string {
  return tag.trim().toLowerCase();
}

/** Tag page URL; byte-identical to the links published before hubs existed. */
export function tagHref(tag: string): string {
  return `/blog/tags/${encodeURIComponent(normalizeTag(tag))}`;
}

export function getTopicHub(tag: string): TopicHub | undefined {
  const key = normalizeTag(tag);
  return TOPIC_HUBS.find((hub) => hub.tag === key);
}

/** Thin tags (one post, no curated hub) stay out of the index and sitemap. */
export function isIndexableTag(tag: string, postCount: number): boolean {
  return postCount >= 2 || getTopicHub(tag) !== undefined;
}

/** Per-tag post counts (case-insensitive), most used first, with any hub attached. */
export function getTagSummaries(
  posts: PostMeta[],
): { tag: string; count: number; hub?: TopicHub }[] {
  const counts = new Map<string, number>();
  for (const post of posts) {
    for (const tag of new Set(post.tags.map(normalizeTag))) {
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([tag, count]) => ({ tag, count, hub: getTopicHub(tag) }))
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}
