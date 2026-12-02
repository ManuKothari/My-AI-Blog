import { google } from "@ai-sdk/google";
import { embedMany } from "ai";
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL_ID,
  EMBEDDING_TASK_TYPE,
  EMBEDDING_UNAVAILABLE_MESSAGE,
} from "@/lib/embedding-model";
import { getAllPosts } from "@/lib/posts";

type EmbeddingPoint = {
  slug: string;
  title: string;
  tags: string[];
  x: number;
  y: number;
};

function pca2D(vectors: number[][]): { x: number; y: number }[] {
  if (vectors.length === 0) return [];
  if (vectors.length === 1) return [{ x: 0, y: 0 }];

  const dim = vectors[0].length;
  const mean = new Array(dim).fill(0);
  for (const v of vectors) {
    for (let i = 0; i < dim; i++) mean[i] += v[i];
  }
  for (let i = 0; i < dim; i++) mean[i] /= vectors.length;

  const centered = vectors.map((v) => v.map((val, i) => val - mean[i]));

  // Power iteration for top 2 principal components
  function powerIteration(data: number[][]): number[] {
    let pc = data[0].map(() => Math.random() - 0.5);
    for (let iter = 0; iter < 100; iter++) {
      const scores = data.map((row) =>
        row.reduce((s, v, i) => s + v * pc[i], 0),
      );
      const newPc = new Array(dim).fill(0);
      for (let i = 0; i < data.length; i++) {
        for (let j = 0; j < dim; j++) {
          newPc[j] += scores[i] * data[i][j];
        }
      }
      const norm = Math.sqrt(newPc.reduce((s, v) => s + v * v, 0));
      pc = newPc.map((v) => v / (norm || 1));
    }
    return pc;
  }

  const pc1 = powerIteration(centered);
  // Deflate
  const scores1 = centered.map((row) =>
    row.reduce((s, v, i) => s + v * pc1[i], 0),
  );
  const deflated = centered.map((row, ri) =>
    row.map((v, i) => v - scores1[ri] * pc1[i]),
  );
  const pc2 = powerIteration(deflated);

  const projections = centered.map((row) => ({
    x: row.reduce((s, v, i) => s + v * pc1[i], 0),
    y: row.reduce((s, v, i) => s + v * pc2[i], 0),
  }));

  // Normalize to [-1, 1]
  const xs = projections.map((p) => p.x);
  const ys = projections.map((p) => p.y);
  const xRange = Math.max(...xs) - Math.min(...xs) || 1;
  const yRange = Math.max(...ys) - Math.min(...ys) || 1;
  const xMin = Math.min(...xs);
  const yMin = Math.min(...ys);

  return projections.map((p) => ({
    x: ((p.x - xMin) / xRange) * 2 - 1,
    y: ((p.y - yMin) / yRange) * 2 - 1,
  }));
}

export async function GET() {
  try {
    const posts = await getAllPosts();

    const { embeddings } = await embedMany({
      model: google.embedding(EMBEDDING_MODEL_ID),
      values: posts.map(
        (post) =>
          `${post.title}. ${post.description}. Tags: ${post.tags.join(", ")}`,
      ),
      providerOptions: {
        google: {
          outputDimensionality: EMBEDDING_DIMENSIONS,
          taskType: EMBEDDING_TASK_TYPE,
        },
      },
    });

    const projected = pca2D(embeddings);

    const points: EmbeddingPoint[] = posts.map((post, i) => ({
      slug: post.slug,
      title: post.title,
      tags: post.tags,
      x: projected[i].x,
      y: projected[i].y,
    }));

    return Response.json(points, {
      headers: { "Cache-Control": "public, max-age=3600, s-maxage=3600" },
    });
  } catch (err) {
    // Log server-side only; provider text can echo request details.
    console.error(
      "Embeddings route failed:",
      err instanceof Error ? err.name : "unknown error",
    );
    return Response.json(
      { error: EMBEDDING_UNAVAILABLE_MESSAGE, code: "embedding_unavailable" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}
