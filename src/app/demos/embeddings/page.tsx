import JsonLd from "../../components/JsonLd";
import PageHeader from "../../components/PageHeader";
import EmbeddingVisualizer from "./EmbeddingVisualizer";
import { breadcrumbSchema } from "@/lib/json-ld";
import { buildPageMetadata } from "@/lib/seo";

export const metadata = buildPageMetadata({
  title: "Embedding Space Visualizer",
  description:
    "Explore how blog articles relate to each other in semantic embedding space using Gemini embeddings and PCA projection.",
  path: "/demos/embeddings",
});

export default function EmbeddingsPage() {
  return (
    <main className="mx-auto max-w-5xl px-6 py-12">
      <PageHeader
        kicker="Live Demo"
        title="Embedding Space Visualizer"
        description="See how blog articles cluster in semantic space. Each point represents an article, projected from high-dimensional Gemini embeddings down to 2D via PCA. Articles about similar topics appear closer together."
      />
      <EmbeddingVisualizer />
      <div className="mt-8 border-t border-border pt-6 text-sm text-muted">
        <h2 className="mb-2 font-semibold text-foreground">How it works</h2>
        <ul className="list-inside list-disc space-y-1.5">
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
      <JsonLd
        data={breadcrumbSchema([
          { name: "Home", path: "/" },
          { name: "Demos", path: "/demos" },
          { name: "Embedding Space Visualizer", path: "/demos/embeddings" },
        ])}
      />
    </main>
  );
}
