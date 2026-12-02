// @vitest-environment node
import { describe, expect, it } from "vitest";
import {
  ANALYZE_MAX_BODY_BYTES,
  ANALYZE_MAX_IMAGE_BYTES,
  ANALYZE_MAX_PROMPT_CHARS,
  readJsonBody,
} from "@/lib/request-body";

describe("ANALYZE_MAX_IMAGE_BYTES", () => {
  const envelope = (rawBytes: number, prompt = "", mime = "image/jpeg") =>
    JSON.stringify({
      image: `data:${mime};base64,${Buffer.alloc(rawBytes).toString("base64")}`,
      prompt,
    });

  it("is a raw size whose base64 request body still fits the server cap", () => {
    const body = Buffer.byteLength(envelope(ANALYZE_MAX_IMAGE_BYTES));
    expect(body).toBeLessThanOrEqual(ANALYZE_MAX_BODY_BYTES);
  });

  it("leaves room for the longest prompt in its most expensive JSON encoding", () => {
    // Control characters escape to six bytes each (\u0001), the worst case per UTF-16 unit.
    const worstPrompt = "\u0001".repeat(ANALYZE_MAX_PROMPT_CHARS);
    const longMime = `image/${"x".repeat(100)}`;

    const body = Buffer.byteLength(envelope(ANALYZE_MAX_IMAGE_BYTES, worstPrompt, longMime));

    expect(body).toBeLessThanOrEqual(ANALYZE_MAX_BODY_BYTES);
  });

  it("is far enough below the cap that the base64 overhead is accounted for", () => {
    expect(ANALYZE_MAX_IMAGE_BYTES).toBeLessThan(ANALYZE_MAX_BODY_BYTES * 0.76);
    const body = Buffer.byteLength(envelope(ANALYZE_MAX_IMAGE_BYTES + 12 * 1024));
    expect(body).toBeGreaterThan(ANALYZE_MAX_BODY_BYTES);
  });
});

const LIMIT = 100;
/** Bytes added around the payload by `{"a":""}`. */
const JSON_OVERHEAD = 8;

function postRequest(body: BodyInit, headers: Record<string, string> = {}) {
  return new Request("http://localhost/api/test", {
    method: "POST",
    body,
    headers,
    duplex: "half",
  } as RequestInit);
}

describe("readJsonBody", () => {
  it("rejects an oversized Content-Length without reading the body", async () => {
    let pulls = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        pulls += 1;
        controller.enqueue(new Uint8Array(1));
      },
    });
    const request = postRequest(stream, {
      "content-length": String(LIMIT + 1),
    });
    // Streams prime their queue on construction; only later pulls mean reading.
    await new Promise((resolve) => setTimeout(resolve, 0));
    const pullsBeforeRead = pulls;

    const result = await readJsonBody(request, LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(413);
      expect(await result.response.text()).toBe("Request body too large");
    }
    expect(pulls).toBe(pullsBeforeRead);
  });

  it("rejects a streamed body that passes the limit without Content-Length", async () => {
    const chunk = new TextEncoder().encode("x".repeat(60));
    let chunksSent = 0;
    const stream = new ReadableStream<Uint8Array>({
      pull(controller) {
        chunksSent += 1;
        controller.enqueue(chunk);
        if (chunksSent >= 50) controller.close();
      },
    });

    const result = await readJsonBody(postRequest(stream), LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.response.status).toBe(413);
    expect(chunksSent).toBeLessThan(50);
  });

  it("accepts a body exactly at the limit", async () => {
    const text = JSON.stringify({ a: "x".repeat(LIMIT - JSON_OVERHEAD) });
    expect(new TextEncoder().encode(text).length).toBe(LIMIT);

    const result = await readJsonBody(postRequest(text), LIMIT);

    expect(result).toEqual({ ok: true, data: { a: "x".repeat(LIMIT - JSON_OVERHEAD) } });
  });

  it("answers malformed JSON with 400", async () => {
    const result = await readJsonBody(postRequest("{not json"), LIMIT);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.response.status).toBe(400);
      expect(await result.response.text()).toBe("Invalid JSON body");
    }
  });
});
