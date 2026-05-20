import type { Metadata } from "next";
import EmbeddingVisualizer from "./EmbeddingVisualizer";

export const metadata: Metadata = {
  title: "Embedding Space Visualizer",
  description:
    "Explore how blog articles relate to each other in semantic embedding space using Gemini embeddings and PCA projection.",
  alternates: { canonical: "/demos/embeddings" },
};

export default function EmbeddingsPage() {
  return (
    <main className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-10 border-b pb-8">
        <span className="text-sm font-medium text-blue-600 dark:text-blue-400 uppercase tracking-wide">
          Live Demo
        </span>
        <h1 className="text-4xl font-bold mt-2">Embedding Space Visualizer</h1>
        <p className="text-zinc-600 dark:text-zinc-400 mt-3 text-lg">
          See how blog articles cluster in semantic space. Each point represents
          an article, projected from high-dimensional Gemini embeddings down to
          2D via PCA. Articles about similar topics appear closer together.
        </p>
      </header>
      <EmbeddingVisualizer />
      <div className="border-t pt-6 mt-8 text-sm text-zinc-500">
        <h3 className="font-semibold text-zinc-700 dark:text-zinc-300 mb-2">
          How it works
        </h3>
        <ul className="space-y-1.5 list-disc list-inside">
          <li>
            Each article&apos;s title, description, and tags are embedded using
            Gemini&apos;s embedding model
          </li>
          <li>
            High-dimensional vectors are projected to 2D using Principal
            Component Analysis (PCA)
          </li>
          <li>
            Cosine similarity between articles is preserved — nearby points
            share semantic meaning
          </li>
          <li>
            As more articles are published, clusters will emerge by topic (RAG,
            LLMs, MLOps, etc.)
          </li>
        </ul>
      </div>
    </main>
  );
}
