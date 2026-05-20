import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Interactive Demos",
  description:
    "Live AI demos showcasing multimodal analysis, embedding visualization, and RAG systems built with Gemini and the Vercel AI SDK.",
  alternates: { canonical: "/demos" },
};

const demos = [
  {
    title: "Multimodal AI Analysis",
    description:
      "Upload an image and watch Gemini 2.5 Flash analyze it in real time with streaming output.",
    href: "/demos/multimodal",
    tag: "Vision + Streaming",
  },
  {
    title: "Embedding Space Visualizer",
    description:
      "Explore how blog articles relate to each other in semantic embedding space using Gemini embeddings and PCA projection.",
    href: "/demos/embeddings",
    tag: "Embeddings + PCA",
  },
];

export default function DemosPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-12 border-b pb-8">
        <Link
          href="/"
          className="text-sm text-blue-600 dark:text-blue-400"
        >
          &larr; Home
        </Link>
        <h1 className="text-4xl font-bold mt-4">Interactive Demos</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mt-2">
          Live AI demonstrations built with Gemini, the Vercel AI SDK, and
          Next.js. Each demo is open source and explained in the accompanying
          blog articles.
        </p>
      </header>

      <div className="grid gap-6 md:grid-cols-2">
        {demos.map((demo) => (
          <Link
            key={demo.href}
            href={demo.href}
            className="border rounded-xl p-6 hover:shadow-md transition-shadow group"
          >
            <span className="text-xs font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">
              {demo.tag}
            </span>
            <h2 className="text-xl font-bold mt-2 mb-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
              {demo.title}
            </h2>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              {demo.description}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-12 border-t pt-8">
        <h2 className="text-xl font-bold mb-4">Built with</h2>
        <div className="flex flex-wrap gap-3 text-sm">
          {[
            "Next.js 16",
            "Vercel AI SDK",
            "Gemini 2.5 Flash",
            "Gemini Embeddings",
            "React 19",
            "Tailwind CSS 4",
          ].map((tech) => (
            <span
              key={tech}
              className="px-3 py-1.5 rounded-full border border-zinc-200 dark:border-zinc-700 text-zinc-600 dark:text-zinc-400"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>
    </main>
  );
}
