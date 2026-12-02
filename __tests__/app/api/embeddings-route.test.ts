// @vitest-environment node
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  embedMany: vi.fn(),
  embedding: vi.fn(),
  getAllPosts: vi.fn(),
}));

vi.mock("ai", async (importOriginal) => ({
  ...(await importOriginal<typeof import("ai")>()),
  embedMany: mocks.embedMany,
}));
vi.mock("@ai-sdk/google", () => ({ google: { embedding: mocks.embedding } }));
vi.mock("@/lib/posts", () => ({ getAllPosts: mocks.getAllPosts }));

import { GET } from "@/app/api/embeddings/route";
import {
  EMBEDDING_DIMENSIONS,
  EMBEDDING_MODEL_ID,
  EMBEDDING_TASK_TYPE,
} from "@/lib/embedding-model";

const posts = [
  { slug: "a", title: "A", description: "da", tags: ["rag"] },
  { slug: "b", title: "B", description: "db", tags: ["gemini"] },
  { slug: "c", title: "C", description: "dc", tags: ["tutorial"] },
];

beforeEach(() => {
  vi.restoreAllMocks();
  mocks.embedMany.mockReset();
  mocks.embedding.mockReset().mockReturnValue("stub-model");
  mocks.getAllPosts.mockReset().mockResolvedValue(posts);
  mocks.embedMany.mockResolvedValue({
    embeddings: [
      [1, 0, 0, 0],
      [0, 1, 0, 0],
      [0, 0, 1, 1],
    ],
  });
});

describe("embedding model constants", () => {
  it("targets the GA model, not the retired experimental one", () => {
    expect(EMBEDDING_MODEL_ID).toBe("gemini-embedding-001");
    expect(EMBEDDING_MODEL_ID).not.toContain("exp");
  });
});

describe("GET /api/embeddings", () => {
  it("builds the model from the constant and passes the intended options", async () => {
    const response = await GET();

    expect(response.status).toBe(200);
    expect(mocks.embedding).toHaveBeenCalledWith(EMBEDDING_MODEL_ID);
    const args = mocks.embedMany.mock.calls[0][0];
    expect(args.model).toBe("stub-model");
    expect(args.values).toHaveLength(posts.length);
    expect(args.providerOptions).toEqual({
      google: {
        outputDimensionality: EMBEDDING_DIMENSIONS,
        taskType: EMBEDDING_TASK_TYPE,
      },
    });
  });

  it("returns a 2D point per post with the CDN cache header intact", async () => {
    const response = await GET();
    const points = await response.json();

    expect(points).toHaveLength(posts.length);
    for (const p of points) {
      expect(Object.keys(p).sort()).toEqual(["slug", "tags", "title", "x", "y"]);
    }
    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=3600, s-maxage=3600",
    );
  });

  it("maps an upstream failure to a 502 without leaking provider text or secrets", async () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.embedMany.mockRejectedValue(
      new Error(
        "models/gemini-embedding-exp-03-07 is not found. key=AIzaSECRET123",
      ),
    );

    const response = await GET();
    const body = await response.json();

    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
    expect(body.code).toBe("embedding_unavailable");
    expect(JSON.stringify(body)).not.toMatch(/AIzaSECRET|exp-03-07|stack/);
    expect(spy).toHaveBeenCalled();
  });

  it("maps a failure to read posts to the same sanitized 502", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mocks.getAllPosts.mockRejectedValue(new Error("ENOENT /secret/path"));

    const response = await GET();

    expect(response.status).toBe(502);
    expect(JSON.stringify(await response.json())).not.toContain("/secret/path");
  });
});
