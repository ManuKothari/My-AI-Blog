/**
 * Single place to edit About, Now, and Projects content. The About page, the
 * `/now` and `/projects` routes, and the JSON-LD builders all render from this
 * module, so visible content and structured data cannot drift apart.
 */

export type ExperienceEntry = {
  organization: string;
  location: string;
  roles: { title: string; start: string; end?: string }[];
  highlights: string[];
  current?: boolean;
};

export type EducationEntry = {
  institution: string;
  degree: string;
  detail?: string;
  type: "university" | "business-school";
};

export type Honor = { year: string; title: string };

export type Project = {
  slug: string;
  name: string;
  kind: "open-source" | "demo" | "industry";
  /** Short mono kicker shown on demo cards. */
  label?: string;
  summary: string;
  highlights: string[];
  stack: string[];
  href: string;
  external: boolean;
};

export type Talk = {
  title: string;
  event: string;
  date: string;
  href?: string;
};

export type NowSection = { heading: string; items: string[] };

export type Profile = {
  headline: string;
  summary: string;
  shortBio: string;
  focusAreas: { name: string; description: string }[];
  experience: ExperienceEntry[];
  education: EducationEntry[];
  honors: Honor[];
  projects: Project[];
  talks: Talk[];
  speakingTopics: string;
  knowsAbout: string[];
  now: { updated: string; sections: NowSection[] };
};

export const profile: Profile = {
  headline: "Senior Machine Learning Engineer at Apple",
  summary:
    "Senior Machine Learning Engineer at Apple, where I work on Apple Intelligence — building retrieval-augmented generation pipelines that run on-device to power personal context in ranking and retrieval. I am now driving agentic workflows.",
  shortBio:
    "Senior ML Engineer at Apple working on Apple Intelligence: on-device RAG, LLM evaluation, and production AI systems. Georgia Tech CS (ML).",
  focusAreas: [
    {
      name: "Retrieval-Augmented Generation",
      description:
        "Production RAG pipelines including on-device retrieval, agentic multi-step retrieval, hybrid search, and evaluation frameworks",
    },
    {
      name: "Large Language Models",
      description:
        "Fine-tuning, prompt engineering, structured output, LLM-as-judge evaluation, and deployment at scale",
    },
    {
      name: "Multimodal AI",
      description:
        "Systems that reason across text, images, and video using shared embedding spaces and vision-language models",
    },
    {
      name: "Search & Ranking",
      description:
        "Improved search precision by 4% on high-traffic queries (top 15%) serving millions of global users across international locales",
    },
  ],
  experience: [
    {
      organization: "Apple Inc.",
      location: "Cupertino, CA",
      current: true,
      roles: [
        {
          title: "Senior Machine Learning Engineer",
          start: "Oct 2021",
          end: "Present",
        },
        {
          title: "Machine Learning Engineer",
          start: "Jun 2019",
          end: "Oct 2021",
        },
      ],
      highlights: [
        "Apple Intelligence: RAG pipeline for personal intelligence using on-device models to enhance ranking and retrieval",
        "Improved search precision by 4% for high-traffic queries, improving accuracy for millions of global users across international locales",
      ],
    },
    {
      organization: "Myntra (Walmart-Flipkart Group)",
      location: "Bangalore, India",
      roles: [
        {
          title: "Associate Data Scientist",
          start: "Jul 2016",
          end: "Jul 2018",
        },
      ],
      highlights: [
        "Engineered SABRE (Smart AI-driven Returns) — improved ROC AUC from 0.67 to 0.82, reduced false positives by 13%, won “Effective Tech Implementation of the Year” at IFF '18",
        "Drove on-hold cases from 1.7% to 0.2%, resulting in a 38-point increase in return NPS",
      ],
    },
  ],
  education: [
    {
      institution: "Georgia Institute of Technology",
      degree: "M.S. Computer Science (Machine Learning specialization)",
      detail: "GPA 4.0/4.0",
      type: "university",
    },
    {
      institution: "University of Illinois Urbana-Champaign",
      degree: "MBA, Gies College of Business",
      type: "business-school",
    },
    {
      institution: "PES Institute of Technology",
      degree: "B.E. Computer Science & Engineering",
      detail: "University Gold Medalist, GPA 9.96/10.0",
      type: "university",
    },
  ],
  honors: [
    {
      year: "2018",
      title: "Winner, Innovation Challenge at Myntra (out of 6,000 employees)",
    },
    {
      year: "2017",
      title: "Runner Up, SyneHack — All India AI Hackathon by Synechron",
    },
    {
      year: "2016",
      title: "Finalist (South Asia), IET Present Around the World",
    },
    {
      year: "2016",
      title: "Best Student of the Graduating Class, Hamsa-Karthik Alumni Award",
    },
    { year: "2015", title: "SAP Star Merit Scholarship Award, Rank 1" },
    {
      year: "2014",
      title: "Runner Up, IET India Scholarship Award (among 16,000 students)",
    },
    { year: "2014", title: "Winner, App.Ly Hackathon by SAP Labs" },
  ],
  projects: [
    {
      slug: "rag-eval",
      name: "rag-eval",
      kind: "open-source",
      summary:
        "Python framework for evaluating RAG pipelines using LLM-as-judge (faithfulness, relevance, context precision, recall)",
      highlights: [
        "LLM-as-judge metrics: faithfulness, answer relevance, context precision, and context recall",
        "Agentic trajectory evaluation: retrieval efficiency, query diversity, convergence, and unnecessary retrievals",
        "Per-call cost tracking: tokens, latency, and estimated USD cost for every judge call",
        "Apache-2.0 licensed",
      ],
      stack: ["Python", "Gemini"],
      href: "https://github.com/ManuKothari/rag-eval",
      external: true,
    },
    {
      slug: "multimodal-analysis",
      name: "Multimodal AI Analysis",
      kind: "demo",
      label: "Vision + Streaming",
      summary:
        "Upload an image and watch Gemini 2.5 Flash analyze it in real time with streaming output.",
      highlights: [],
      stack: ["Gemini 2.5 Flash", "Vercel AI SDK", "Next.js"],
      href: "/demos/multimodal",
      external: false,
    },
    {
      slug: "embedding-visualizer",
      name: "Embedding Space Visualizer",
      kind: "demo",
      label: "Embeddings + PCA",
      summary:
        "Explore how blog articles relate to each other in semantic embedding space using Gemini embeddings and PCA projection.",
      highlights: [],
      stack: ["Gemini Embeddings", "PCA", "Next.js"],
      href: "/demos/embeddings",
      external: false,
    },
    {
      slug: "sabre",
      name: "SABRE (Smart AI-driven Returns)",
      kind: "industry",
      label: "Myntra",
      summary:
        "Returns-prediction system built at Myntra (Walmart-Flipkart Group) that won “Effective Tech Implementation of the Year” at IFF '18.",
      highlights: [
        "Improved ROC AUC from 0.67 to 0.82",
        "Reduced false positives by 13%",
        "Drove on-hold cases from 1.7% to 0.2%, a 38-point increase in return NPS",
      ],
      stack: [],
      href: "/about",
      external: false,
    },
  ],
  talks: [],
  speakingTopics:
    "I write about ML systems at the intersection of research and production. Topics I cover: RAG architecture, agentic AI patterns and workflows, LLM evaluation, multimodal embeddings, and the Google AI ecosystem (Gemini, ADK, Vertex AI).",
  knowsAbout: [
    "Retrieval-Augmented Generation",
    "Large Language Models",
    "LLM evaluation",
    "Agentic AI",
    "Agentic workflows",
    "Multimodal AI",
    "Search and ranking",
    "Google Gemini",
  ],
  now: {
    updated: "2026-12-02",
    sections: [
      {
        heading: "Writing",
        items: [
          "Agentic Workflows in Practice, a six-part series on the loop, context, orchestration, evaluation, guardrails, and shipping to production.",
          "Production RAG, a four-part series on multimodal retrieval, advanced retrieval patterns, agentic RAG, and evaluation.",
        ],
      },
      {
        heading: "Building",
        items: [
          "rag-eval: extending agentic trajectory evaluation, with an A/B comparison of pipelines planned.",
          "Rebuilding this site as an editorial, mono-accented notebook.",
        ],
      },
      {
        heading: "Exploring",
        items: [
          "Driving agentic workflows, and agent frameworks with their production trade-offs.",
        ],
      },
    ],
  },
};
